import { recordCached, type TracedFetch, tracedFetch } from './tracing.ts';

export interface ForgejoRunJson {
  id: number;
  index_in_repo: number;
  workflow_id: string;
  commit_sha: string;
  status: string;
  title: string;
  started?: string | null;
  stopped?: string | null;
  html_url: string;
  prettyref?: string;
  event?: string;
}

export interface ForgejoJobJson {
  id: number;
  name: string;
  status: string;
  html_url: string;
}

export interface ForgejoCommitJson {
  sha: string;
  html_url?: string;
  commit: {
    message: string;
    author?: { name?: string; date?: string };
    committer?: { date?: string };
  };
}

export interface ForgejoRepositoryJson {
  full_name: string;
  html_url: string;
  default_branch: string;
  description?: string;
}

export interface ForgejoPullJson {
  number: number;
  title: string;
  state: string;
  html_url: string;
  merged?: boolean;
  merged_at?: string | null;
  user?: { login?: string };
  head: { sha: string; ref?: string };
  labels?: { name: string }[];
}

export interface ForgejoStatusJson {
  context: string;
  status: string;
  description?: string;
  target_url?: string;
}

export interface ForgejoQueuedJobJson {
  id: number;
  name: string;
  handle?: string;
  run_id: number;
  repo_id: number;
  runs_on?: string[] | null;
  status: string;
  html_url?: string;
}

export interface ForgejoRunnerJson {
  id: number;
  uuid: string;
  token: string;
}

const TIMEOUT_MS = 8_000;
const TTL_MS = 15_000;
const IMMUTABLE_TTL_MS = 24 * 60 * 60_000;
// run and job lists back live ci, so they go stale quickly
const LIVE_TTL_MS = 4_000;

// one query asks for the same run lists from many resolvers, and they're large
export class Forgejo {
  readonly #url: string;
  readonly #token: string;
  readonly #fetch: TracedFetch;
  readonly #publicUrl: string;
  readonly #cache = new Map<string, { at: number; ttl: number; value: Promise<unknown> }>();

  constructor(url: string, token: string, publicUrl: string, fetcher: typeof fetch = fetch) {
    this.#url = url.replace(/\/+$/, '');
    this.#token = token;
    this.#publicUrl = publicUrl.replace(/\/+$/, '');
    this.#fetch = tracedFetch('forgejo', fetcher);
  }

  get publicUrl(): string {
    return this.#publicUrl;
  }

  async #request(
    path: string,
    template: string,
    method = 'GET',
    body?: unknown,
  ): Promise<Response> {
    const response = await this.#fetch(`${this.#url}/api/v1${path}`, {
      method,
      template: `/api/v1${template}`,
      headers: {
        authorization: `token ${this.#token}`,
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(`forgejo ${path} returned ${response.status}`);
    }
    return response;
  }

  #cached<T>(path: string, load: () => Promise<T>, ttl = TTL_MS): Promise<T> {
    const cached = this.#cache.get(path);
    if (cached && Date.now() - cached.at < cached.ttl) {
      recordCached('forgejo');
      return cached.value as Promise<T>;
    }

    if (this.#cache.size > 500) {
      for (const [key, entry] of this.#cache) {
        if (Date.now() - entry.at >= entry.ttl) {
          this.#cache.delete(key);
        }
      }
    }

    const value = load();
    this.#cache.set(path, { at: Date.now(), ttl, value });
    value.catch(() => this.#cache.delete(path));
    return value;
  }

  #json<T>(path: string, template: string, ttl = TTL_MS): Promise<T | undefined> {
    return this.#cached(
      path,
      () =>
        this.#request(path, template).then((response) =>
          response.status === 404 ? undefined : (response.json() as Promise<T>),
        ),
      ttl,
    );
  }

  // a file at a commit never changes, so it stays cached until the cache fills
  file(repository: string, path: string, ref: string): Promise<string | undefined> {
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    const url = `/repos/${repository}/raw/${encoded}?ref=${encodeURIComponent(ref)}`;
    return this.#cached(
      url,
      () =>
        this.#request(url, '/repos/{owner}/{repo}/raw/{filepath}').then((response) =>
          response.status === 404 ? undefined : response.text(),
        ),
      /^[0-9a-f]{7,40}$/.test(ref) ? IMMUTABLE_TTL_MS : TTL_MS,
    );
  }

  commit(repository: string, sha: string): Promise<ForgejoCommitJson | undefined> {
    return this.#json(
      `/repos/${repository}/git/commits/${sha}`,
      '/repos/{owner}/{repo}/git/commits/{sha}',
    );
  }

  async commits(
    repository: string,
    branch: string,
    path: string,
    limit: number,
  ): Promise<ForgejoCommitJson[]> {
    const query = new URLSearchParams({
      sha: branch,
      path,
      limit: String(limit),
      stat: 'false',
      verification: 'false',
      files: 'false',
    });
    return (
      (await this.#json<ForgejoCommitJson[]>(
        `/repos/${repository}/commits?${query.toString()}`,
        '/repos/{owner}/{repo}/commits',
      )) ?? []
    );
  }

  repository(repository: string): Promise<ForgejoRepositoryJson | undefined> {
    return this.#json(`/repos/${repository}`, '/repos/{owner}/{repo}');
  }

  pull(repository: string, number: number): Promise<ForgejoPullJson | undefined> {
    return this.#json(
      `/repos/${repository}/pulls/${number}`,
      '/repos/{owner}/{repo}/pulls/{index}',
    );
  }

  async pullFiles(repository: string, number: number): Promise<string[]> {
    const files = await this.#json<{ filename: string }[]>(
      `/repos/${repository}/pulls/${number}/files?limit=100`,
      '/repos/{owner}/{repo}/pulls/{index}/files',
    );
    return (files ?? []).map((file) => file.filename);
  }

  async pulls(repository: string, state: string, limit: number): Promise<ForgejoPullJson[]> {
    return (
      (await this.#json<ForgejoPullJson[]>(
        `/repos/${repository}/pulls?state=${state}&sort=recentupdate&page=1&limit=${limit}`,
        '/repos/{owner}/{repo}/pulls',
      )) ?? []
    );
  }

  // the combined status keeps only the latest status per context
  async statuses(repository: string, sha: string): Promise<ForgejoStatusJson[]> {
    const combined = await this.#json<{ statuses?: ForgejoStatusJson[] | null }>(
      `/repos/${repository}/commits/${sha}/status`,
      '/repos/{owner}/{repo}/commits/{ref}/status',
      LIVE_TTL_MS,
    );
    return combined?.statuses ?? [];
  }

  async runsAt(repository: string, sha: string, limit: number): Promise<ForgejoRunJson[]> {
    const page = await this.#json<{ workflow_runs?: ForgejoRunJson[] }>(
      `/repos/${repository}/actions/runs?head_sha=${encodeURIComponent(sha)}&limit=${limit}`,
      '/repos/{owner}/{repo}/actions/runs',
      LIVE_TTL_MS,
    );
    return page?.workflow_runs ?? [];
  }

  async runs(repository: string, limit: number): Promise<ForgejoRunJson[]> {
    const page = await this.#json<{ workflow_runs?: ForgejoRunJson[] }>(
      `/repos/${repository}/actions/runs?page=1&limit=${limit}`,
      '/repos/{owner}/{repo}/actions/runs',
      LIVE_TTL_MS,
    );
    return page?.workflow_runs ?? [];
  }

  run(repository: string, id: number): Promise<ForgejoRunJson | undefined> {
    return this.#json(
      `/repos/${repository}/actions/runs/${id}`,
      '/repos/{owner}/{repo}/actions/runs/{run}',
    );
  }

  async jobs(repository: string, run: number): Promise<ForgejoJobJson[]> {
    return (
      (await this.#json<ForgejoJobJson[]>(
        `/repos/${repository}/actions/runs/${run}/jobs`,
        '/repos/{owner}/{repo}/actions/runs/{run}/jobs',
        LIVE_TTL_MS,
      )) ?? []
    );
  }

  async act(repository: string, run: number, action: 'rerun' | 'cancel'): Promise<void> {
    const response = await this.#request(
      `/repos/${repository}/actions/runs/${run}/${action}`,
      `/repos/{owner}/{repo}/actions/runs/{run}/${action}`,
      'POST',
    );
    if (!response.ok) {
      throw new Error(`forgejo ${action} of run ${run} returned ${response.status}`);
    }

    this.#forgetActions(repository);
  }

  async dispatch(repository: string, workflow: string, ref: string): Promise<number> {
    const response = await this.#request(
      `/repos/${repository}/actions/workflows/${encodeURIComponent(workflow)}/dispatches`,
      '/repos/{owner}/{repo}/actions/workflows/{workflowfilename}/dispatches',
      'POST',
      { ref, return_run_info: true },
    );
    if (!response.ok) {
      throw new Error(`forgejo dispatch of ${workflow} returned ${response.status}`);
    }

    this.#forgetActions(repository);
    return ((await response.json()) as { id: number }).id;
  }

  /** Jobs waiting for a runner whose runs-on labels are all in `labels` (every waiting job if empty). */
  async queuedJobs(labels: string[]): Promise<ForgejoQueuedJobJson[]> {
    const query = labels.length ? `?labels=${encodeURIComponent(labels.join(','))}` : '';
    const response = await this.#request(
      `/admin/actions/runners/jobs${query}`,
      '/admin/actions/runners/jobs',
    );
    if (!response.ok) {
      throw new Error(`forgejo queued jobs returned ${response.status}`);
    }
    // the endpoint returns running jobs too, and null rather than [] when there are none
    return (((await response.json()) as ForgejoQueuedJobJson[] | null) ?? []).filter(
      (job) => job.status === 'waiting',
    );
  }

  /** Registers a global ephemeral runner: Forgejo gives it one job, then deletes it. */
  async registerRunner(name: string, description: string): Promise<ForgejoRunnerJson> {
    const response = await this.#request(
      '/admin/actions/runners',
      '/admin/actions/runners',
      'POST',
      { name, description, ephemeral: true },
    );
    if (!response.ok) {
      throw new Error(`forgejo runner registration returned ${response.status}`);
    }
    return (await response.json()) as ForgejoRunnerJson;
  }

  /** Deletes a runner; one Forgejo already removed after its job is not an error. */
  async deleteRunner(id: number): Promise<void> {
    const response = await this.#request(
      `/admin/actions/runners/${id}`,
      '/admin/actions/runners/{runner_id}',
      'DELETE',
    );
    if (!response.ok && response.status !== 404) {
      throw new Error(`forgejo delete of runner ${id} returned ${response.status}`);
    }
  }

  #forgetActions(repository: string) {
    for (const key of this.#cache.keys()) {
      if (key.startsWith(`/repos/${repository}/actions/`)) {
        this.#cache.delete(key);
      }
    }
  }

  async logTail(repository: string, job: number, lines: number): Promise<string | undefined> {
    const response = await this.#request(
      `/repos/${repository}/actions/jobs/${job}/logs`,
      '/repos/{owner}/{repo}/actions/jobs/{job}/logs',
    );
    if (response.status === 404) {
      return undefined;
    }
    const all = (await response.text()).replace(/\s+$/, '').split('\n');
    return all.slice(-Math.min(Math.max(lines, 1), 500)).join('\n');
  }
}
