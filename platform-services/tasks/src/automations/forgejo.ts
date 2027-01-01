import { parse } from 'yaml';
import { type TracedFetch, tracedFetch } from '../tracing.ts';

export interface Ancestry {
  contains(repository: string, head: string, sha: string): Promise<boolean>;
  commits(repository: string, base: string, head: string, paths?: string[]): Promise<CommitRange>;
  rebuilds(repository: string, revision: string, app: string, sha: string): Promise<boolean>;
}

export interface RangeCommit {
  sha: string;
  title: string;
  author: string;
  date: string | null;
}

export interface CommitRange {
  commits: RangeCommit[];
  truncated: boolean;
}

export const MAX_RANGE = 250;

interface CompareCommit {
  sha?: string;
  created?: string;
  commit?: { message?: string; author?: { name?: string; date?: string } };
  author?: { login?: string; full_name?: string } | null;
}

const MAX_CACHED = 2000;
const PAGE_SIZE = 50;
const TIMEOUT_MS = 5000;

const glob = (pattern: string) =>
  new RegExp(
    `^${pattern
      .split(/(\*\*|\*)/)
      .map((part) =>
        part === '**' ? '.*' : part === '*' ? '[^/]*' : part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'),
      )
      .join('')}$`,
  );

export function triggers(patterns: string[], file: string): boolean {
  let matched = false;
  for (const pattern of patterns) {
    const excluded = pattern.startsWith('!');
    if (glob(excluded ? pattern.slice(1) : pattern).test(file)) {
      matched = !excluded;
    }
  }
  return matched;
}

export function buildPaths(workflow: string): string[] | undefined {
  const paths = (parse(workflow) as { on?: { push?: { paths?: unknown } } } | null)?.on?.push
    ?.paths;
  return Array.isArray(paths) && paths.every((path) => typeof path === 'string')
    ? paths
    : undefined;
}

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
    this.#remember(key, contained);
    return contained;
  }

  async rebuilds(repository: string, revision: string, app: string, sha: string): Promise<boolean> {
    const key = `rebuilds:${repository}:${revision}:${app}:${sha}`.toLowerCase();
    const cached = this.#cache.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const [workflow, commit] = await Promise.all([
      this.#get(
        `/api/v1/repos/${repository}/raw/.forgejo/workflows/app-${app}.yaml?ref=${revision}`,
        '/api/v1/repos/{repository}/raw/{filepath}',
      ),
      this.#get(
        `/api/v1/repos/${repository}/git/commits/${sha}?stat=false&verification=false&files=true`,
        '/api/v1/repos/{repository}/git/commits/{sha}',
      ),
    ]);
    const patterns = workflow && buildPaths(await workflow.text());
    const files = commit && ((await commit.json()) as { files?: { filename?: string }[] }).files;
    const rebuilt =
      !patterns ||
      !files?.length ||
      files.some((file) => !file.filename || triggers(patterns, file.filename));
    this.#remember(key, rebuilt);
    return rebuilt;
  }

  async #get(path: string, template: string): Promise<Response | undefined> {
    const response = await this.#fetch(`${this.#base}${path}`, {
      headers: this.#token ? { authorization: `token ${this.#token}` } : {},
      signal: AbortSignal.timeout(TIMEOUT_MS),
      template,
    });
    if (response.status === 404) {
      return undefined;
    }
    if (!response.ok) {
      throw new Error(`forgejo ${path}: ${response.status}`);
    }
    return response;
  }

  #remember(key: string, value: boolean): void {
    if (this.#cache.size >= MAX_CACHED) {
      this.#cache.delete(this.#cache.keys().next().value!);
    }
    this.#cache.set(key, value);
  }

  async commits(
    repository: string,
    base: string,
    head: string,
    paths?: string[],
  ): Promise<CommitRange> {
    const from = base.toLowerCase();
    const to = head.toLowerCase();
    if (from === to || paths?.length === 0) {
      return { commits: [], truncated: false };
    }

    const found = new Map<string, RangeCommit>();
    let truncated = false;
    for (const path of paths ?? [undefined]) {
      const listed = await this.#touching(repository, from, to, path);
      truncated ||= listed.truncated;
      for (const commit of listed.commits) {
        found.set(commit.sha, commit);
      }
    }

    const commits = [...found.values()].sort(
      (a, b) => (Date.parse(b.date ?? '') || 0) - (Date.parse(a.date ?? '') || 0),
    );
    return {
      commits: commits.slice(0, MAX_RANGE),
      truncated: truncated || commits.length > MAX_RANGE,
    };
  }

  async #touching(
    repository: string,
    from: string,
    to: string,
    path: string | undefined,
  ): Promise<CommitRange> {
    const commits: RangeCommit[] = [];
    for (let page = 1; commits.length < MAX_RANGE; page += 1) {
      const query = new URLSearchParams({
        sha: to,
        not: from,
        ...(path === undefined ? {} : { path }),
        limit: String(PAGE_SIZE),
        page: String(page),
        stat: 'false',
        verification: 'false',
        files: 'false',
      });
      const response = await this.#fetch(
        `${this.#base}/api/v1/repos/${repository}/commits?${query}`,
        {
          headers: this.#token ? { authorization: `token ${this.#token}` } : {},
          template: '/api/v1/repos/{repository}/commits',
          signal: AbortSignal.timeout(10_000),
        },
      );
      if (response.status === 404) {
        return { commits, truncated: false };
      }
      if (!response.ok) {
        throw new Error(
          `forgejo commits ${repository} ${from}..${to}${path === undefined ? '' : ` ${path}`}: ${response.status}`,
        );
      }

      const listed = ((await response.json()) as CompareCommit[]).filter(
        (commit) => typeof commit.sha === 'string',
      );
      commits.push(
        ...listed.map((commit) => ({
          sha: commit.sha!.toLowerCase(),
          title: (commit.commit?.message ?? '').split('\n')[0]!.trim(),
          author:
            commit.commit?.author?.name || commit.author?.full_name || commit.author?.login || '',
          date: commit.commit?.author?.date || commit.created || null,
        })),
      );
      if (listed.length < PAGE_SIZE || response.headers.get('x-hasmore') === 'false') {
        return { commits, truncated: false };
      }
    }
    return { commits: commits.slice(0, MAX_RANGE), truncated: true };
  }
}
