import type { EventEmitter } from 'node:events';
import { execute, type GraphQLSchema, parse } from 'graphql';
import { type Principal, type TracedFetch, tracedFetch } from 'subgraph';
import { commitOf, tagSha } from './flux.ts';

export interface AppState {
  name: string;
  ready: boolean;
  reconciling: boolean;
  suspended: boolean;
  revision: string | null;
  paths: string[];
  buildRepository: string;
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
  image?: string;
}

export interface LiveState {
  app: string;
  heads: Head[];
  revision?: string;
  paths: string[];
}

export interface DeployOptions {
  url: string;
  token: string;
  buildRepository: string;
  apps: () => Promise<AppState[]>;
  names: () => Promise<string[]>;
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
    paths
    buildRepository
    images { repository selectedTag runningTags stage }
  }
}`);

const NAMES = parse(`{ fluxApps { name } }`);

export function schemaAppNames(schema: GraphQLSchema): () => Promise<string[]> {
  const principal: Principal = {
    kind: 'external',
    subject: 'bridge-deploys',
    name: 'bridge-deploys',
    issuer: 'bridge',
    scopes: new Set(['flux:app:read']),
  };

  return async () => {
    const result = await execute({ schema, document: NAMES, contextValue: { principal } });
    if (result.errors?.length) {
      throw new Error(`app names: ${result.errors[0]!.message}`);
    }

    const apps = (result.data as { fluxApps?: { name: string }[] | null } | null)?.fluxApps ?? [];
    return apps.map((app) => app.name).sort();
  };
}

export function schemaApps(schema: GraphQLSchema): () => Promise<AppState[]> {
  const principal: Principal = {
    kind: 'external',
    subject: 'bridge-deploys',
    name: 'bridge-deploys',
    issuer: 'bridge',
    scopes: new Set(['flux:app:read', 'forgejo:run:read', 'kubernetes:workload:read']),
  };

  return async () => {
    const result = await execute({ schema, document: QUERY, contextValue: { principal } });
    const apps = ((result.data as { fluxApps?: AppState[] } | null)?.fluxApps ?? []) as AppState[];
    if (!result.errors?.length) {
      return apps;
    }

    const failed = new Set<number>();
    const reasons = new Map<string, number>();
    for (const error of result.errors) {
      const [root, index] = error.path ?? [];
      if (root !== 'fluxApps' || typeof index !== 'number') {
        throw new Error(error.message);
      }
      failed.add(index);
      const cause =
        (error.originalError?.cause as { code?: string; message?: string } | undefined) ?? {};
      const reason = `${error.path!.slice(2).join('.')}: ${error.message}${cause.code || cause.message ? ` (${cause.code ?? cause.message})` : ''}`;
      reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    }
    console.error(
      `deploys: skipped ${failed.size} apps: ${[...reasons].map(([reason, count]) => `${reason} ×${count}`).join('; ')}`,
    );
    return apps.filter((app, index) => app && !failed.has(index));
  };
}

export function liveHeads(app: AppState, clusterRepository: string): Head[] | undefined {
  if (!app.ready || app.reconciling || app.suspended) {
    return undefined;
  }
  if (app.images.some((image) => image.stage !== null && image.stage !== 'LIVE')) {
    return undefined;
  }

  const heads = new Map<string, Head>();
  const revision = commitOf(app.revision ?? undefined);
  if (revision) {
    heads.set(revision, { repository: clusterRepository, sha: revision });
  }

  for (const image of app.images.filter((entry) => entry.selectedTag)) {
    for (const tag of image.runningTags ?? []) {
      const sha = tagSha(tag);
      if (sha) {
        heads.set(`${image.repository}@${sha}`, {
          repository: app.buildRepository,
          sha,
          image: image.repository,
        });
      }
    }
  }

  const list = [...heads.values()].sort(
    (a, b) => a.sha.localeCompare(b.sha) || (a.image ?? '').localeCompare(b.image ?? ''),
  );
  return list.length ? list : undefined;
}

export function liveState(app: AppState, clusterRepository: string): LiveState | undefined {
  const heads = liveHeads(app, clusterRepository);
  if (!heads) {
    return undefined;
  }

  const revision = commitOf(app.revision ?? undefined);
  const paths = [...new Set(app.paths ?? [])].sort();
  return revision ? { app: app.name, heads, revision, paths } : { app: app.name, heads, paths };
}

export class DeployNotifier {
  readonly #options: DeployOptions;
  readonly #fetch: TracedFetch;
  readonly #sent = new Map<string, string>();
  #names: string | undefined;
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

  async #syncNames(): Promise<void> {
    const names = await this.#options.names();
    const fingerprint = JSON.stringify(names);
    if (!names.length || fingerprint === this.#names) {
      return;
    }

    const response = await this.#post({ applications: names });
    if (!response.ok) {
      console.error(`deploys: app list: tasks answered ${response.status}`);
      return;
    }
    this.#names = fingerprint;
  }

  #post(body: unknown): Promise<Response> {
    return this.#fetch(this.#options.url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.#options.token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      template: '/v1/hooks/bridge',
    });
  }

  async #run(): Promise<number> {
    try {
      await this.#syncNames();
    } catch (error) {
      console.error(`deploys: ${(error as Error).message}`);
    }

    let sent = 0;
    for (const app of await this.#options.apps()) {
      const state = liveState(app, this.#options.buildRepository);
      if (!state) {
        continue;
      }

      const fingerprint = JSON.stringify(state);
      if (this.#sent.get(app.name) === fingerprint) {
        continue;
      }

      const response = await this.#post(state);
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
