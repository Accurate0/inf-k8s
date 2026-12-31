import { type TracedFetch, tracedFetch } from '../tracing.ts';

export interface Ancestry {
  contains(repository: string, head: string, sha: string): Promise<boolean>;
}

const MAX_CACHED = 2000;
const TIMEOUT_MS = 5000;

export class ForgejoAncestry implements Ancestry {
  readonly #base: string;
  readonly #token: string | undefined;
  readonly #fetch: TracedFetch;
  readonly #cache = new Map<string, boolean>();

  constructor(base: string, token?: string, fetcher: typeof fetch = fetch) {
    this.#base = base.replace(/\/+$/, '');
    this.#token = token || undefined;
    this.#fetch = tracedFetch('forgejo', fetcher);
  }

  async contains(repository: string, head: string, sha: string): Promise<boolean> {
    const target = sha.toLowerCase();
    const tip = head.toLowerCase();
    if (tip.startsWith(target) || target.startsWith(tip)) {
      return true;
    }

    const key = `${repository}:${tip}:${target}`;
    const cached = this.#cache.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const response = await this.#fetch(
      `${this.#base}/api/v1/repos/${repository}/compare/${tip}...${target}`,
      {
        headers: this.#token ? { authorization: `token ${this.#token}` } : {},
        signal: AbortSignal.timeout(TIMEOUT_MS),
        template: '/api/v1/repos/{repository}/compare/{basehead}',
      },
    );
    if (response.status === 404) {
      return false;
    }
    if (!response.ok) {
      throw new Error(`forgejo compare ${repository} ${tip}...${target}: ${response.status}`);
    }

    const body = (await response.json()) as { total_commits?: number; commits?: unknown[] };
    const contained = (body.total_commits ?? body.commits?.length ?? 1) === 0;
    if (this.#cache.size >= MAX_CACHED) {
      this.#cache.delete(this.#cache.keys().next().value!);
    }
    this.#cache.set(key, contained);
    return contained;
  }
}
