import type { EventEmitter } from 'node:events';
import { execute, type GraphQLSchema, parse } from 'graphql';
import type { Principal } from './auth.ts';
import { commitOf, tagSha } from './flux.ts';
import { type TracedFetch, tracedFetch } from './tracing.ts';

export interface AppState {
  name: string;
  ready: boolean;
  reconciling: boolean;
  suspended: boolean;
  revision: string | null;
  images: {
    repository: string;
    selectedTag: string | null;
    runningTags: string[] | null;
    stage: string | null;
  }[];
}

export interface Head {
  repository: string;
  sha: string;
}

export interface DeployOptions {
  url: string;
  token: string;
  buildRepository: string;
  apps: () => Promise<AppState[]>;
  changes?: EventEmitter;
  debounceMs?: number;
  intervalMs?: number;
  fetcher?: typeof fetch;
}

const QUERY = parse(`{
  fluxApps {
    name
    ready
    reconciling
    suspended
    revision
    images { repository selectedTag runningTags stage }
  }
}`);

export function schemaApps(schema: GraphQLSchema): () => Promise<AppState[]> {
  const principal: Principal = {
    kind: 'external',
    subject: 'bridge-deploys',
    issuer: 'bridge',
    scopes: new Set(['flux:app:read', 'forgejo:run:read', 'kubernetes:workload:read']),
  };

  return async () => {
    const result = await execute({ schema, document: QUERY, contextValue: { principal } });
    if (result.errors?.length) {
      throw new Error(result.errors.map((error) => error.message).join('; '));
    }
    return ((result.data as { fluxApps?: AppState[] } | null)?.fluxApps ?? []) as AppState[];
  };
}

export function liveHeads(app: AppState, buildRepository: string): Head[] | undefined {
  if (!app.ready || app.reconciling || app.suspended) {
    return undefined;
  }
  if (app.images.some((image) => image.stage !== null && image.stage !== 'LIVE')) {
    return undefined;
  }

  const heads = new Map<string, Head>();
  const revision = commitOf(app.revision ?? undefined);
  if (revision) {
    heads.set(`${buildRepository}@${revision}`, { repository: buildRepository, sha: revision });
  }

  for (const image of app.images.filter((entry) => entry.selectedTag)) {
    for (const tag of image.runningTags ?? []) {
      const sha = tagSha(tag);
      if (sha) {
        heads.set(`${buildRepository}@${sha}`, { repository: buildRepository, sha });
      }
    }
  }

  const list = [...heads.values()].sort((a, b) => a.sha.localeCompare(b.sha));
  return list.length ? list : undefined;
}

export class DeployNotifier {
  readonly #options: DeployOptions;
  readonly #fetch: TracedFetch;
  readonly #sent = new Map<string, string>();
  #timer: NodeJS.Timeout | undefined;
  #interval: NodeJS.Timeout | undefined;
  #checking: Promise<number> | undefined;
  #again = false;

  constructor(options: DeployOptions) {
    this.#options = options;
    this.#fetch = tracedFetch('tasks', options.fetcher);
  }

  start(): void {
    const debounceMs = this.#options.debounceMs ?? 5_000;
    this.#options.changes?.on('change', () => {
      clearTimeout(this.#timer);
      this.#timer = setTimeout(() => void this.#safeCheck(), debounceMs);
    });
    this.#interval = setInterval(() => void this.#safeCheck(), this.#options.intervalMs ?? 60_000);
    void this.#safeCheck();
  }

  stop(): void {
    clearTimeout(this.#timer);
    clearInterval(this.#interval);
  }

  async check(): Promise<number> {
    if (this.#checking) {
      this.#again = true;
      return this.#checking;
    }

    this.#checking = this.#run().finally(() => {
      this.#checking = undefined;
    });
    const sent = await this.#checking;
    if (this.#again) {
      this.#again = false;
      return sent + (await this.check());
    }
    return sent;
  }

  async #safeCheck(): Promise<void> {
    try {
      await this.check();
    } catch (error) {
      console.error(`deploys: ${(error as Error).message}`);
    }
  }

  async #run(): Promise<number> {
    let sent = 0;
    for (const app of await this.#options.apps()) {
      const heads = liveHeads(app, this.#options.buildRepository);
      if (!heads) {
        continue;
      }

      const fingerprint = JSON.stringify(heads);
      if (this.#sent.get(app.name) === fingerprint) {
        continue;
      }

      const response = await this.#fetch(this.#options.url, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${this.#options.token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ app: app.name, heads }),
        template: '/v1/hooks/bridge',
      });
      if (!response.ok) {
        console.error(`deploys: ${app.name} live: tasks answered ${response.status}`);
        continue;
      }

      this.#sent.set(app.name, fingerprint);
      sent += 1;
    }
    return sent;
  }
}
