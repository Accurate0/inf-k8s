import { type TracedFetch, tracedFetch } from './tracing.ts';

export interface Usage {
  cpu?: number;
  memory?: number;
  memoryPeak?: number;
}

interface Sample {
  metric: { pod?: string; container?: string };
  value: [number, string];
}

const TIMEOUT_MS = 8_000;
const TTL_MS = 15_000;

const QUERIES = {
  cpu: (namespace: string) =>
    `node_namespace_pod_container:container_cpu_usage_seconds_total:sum_rate5m{namespace=${JSON.stringify(namespace)}}`,
  memory: (namespace: string) =>
    `node_namespace_pod_container:container_memory_working_set_bytes{namespace=${JSON.stringify(namespace)}}`,
  memoryPeak: (namespace: string) =>
    `max by (pod, container) (max_over_time(container_memory_working_set_bytes{namespace=${JSON.stringify(namespace)},container!=""}[24h]))`,
} as const;

// usage is fetched per namespace, so every container in a response shares one round of queries
export class Prometheus {
  readonly #url: string;
  readonly #fetch: TracedFetch;
  readonly #cache = new Map<string, { at: number; value: Promise<Map<string, Usage>> }>();

  constructor(url: string, fetcher: typeof fetch = fetch) {
    this.#url = url.replace(/\/+$/, '');
    this.#fetch = tracedFetch('prometheus', fetcher);
  }

  namespaceUsage(namespace: string): Promise<Map<string, Usage>> {
    const cached = this.#cache.get(namespace);
    if (cached && Date.now() - cached.at < TTL_MS) {
      return cached.value;
    }

    const value = this.#usage(namespace);
    this.#cache.set(namespace, { at: Date.now(), value });
    value.catch(() => this.#cache.delete(namespace));
    return value;
  }

  async #usage(namespace: string): Promise<Map<string, Usage>> {
    const keys = Object.keys(QUERIES) as (keyof typeof QUERIES)[];
    const results = await Promise.all(keys.map((key) => this.#query(QUERIES[key](namespace))));

    const usage = new Map<string, Usage>();
    keys.forEach((key, index) => {
      for (const { metric, value } of results[index]!) {
        if (!metric.pod || !metric.container) {
          continue;
        }

        const number = Number(value[1]);
        if (!Number.isFinite(number)) {
          continue;
        }

        const id = `${metric.pod}/${metric.container}`;
        usage.set(id, { ...usage.get(id), [key]: number });
      }
    });
    return usage;
  }

  async #query(query: string): Promise<Sample[]> {
    const response = await this.#fetch(
      `${this.#url}/api/v1/query?${new URLSearchParams({ query })}`,
      {
        template: '/api/v1/query',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      throw new Error(`prometheus query returned ${response.status}`);
    }

    const body = (await response.json()) as { data?: { result?: Sample[] } };
    return body.data?.result ?? [];
  }
}

export function parseQuantity(value: string | number | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value === 'number') {
    return value;
  }

  const match = /^([0-9.]+(?:e[0-9]+)?)([a-zA-Z]*)$/.exec(value.trim());
  if (!match) {
    return undefined;
  }

  const units: Record<string, number> = {
    '': 1,
    n: 1e-9,
    u: 1e-6,
    m: 1e-3,
    k: 1e3,
    M: 1e6,
    G: 1e9,
    T: 1e12,
    Ki: 2 ** 10,
    Mi: 2 ** 20,
    Gi: 2 ** 30,
    Ti: 2 ** 40,
  };
  const unit = units[match[2]!];
  return unit === undefined ? undefined : Number(match[1]) * unit;
}
