import { alertRules, type RawRule, type RuleGroups } from './rules.ts';
import { type TracedFetch, tracedFetch } from './tracing.ts';

export interface LogSearch {
  namespace: string;
  podPattern: string;
  container?: string | null;
  contains?: string | null;
  matches?: string | null;
  sinceMinutes: number;
  limit: number;
}

export interface LogLine {
  at: string;
  pod: string;
  container: string;
  line: string;
}

interface Stream {
  stream: { pod?: string; container?: string };
  values: [string, string][];
}

const TIMEOUT_MS = 15_000;
const RULES_TTL_MS = 15_000;
const RETENTION_MINUTES = 14 * 24 * 60;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// pod names each controller gives, so pods that are gone still match and lookalike names don't
export function podPattern(kind: string, name: string): string {
  const base = escapeRegex(name);
  switch (kind) {
    case 'Deployment':
      return `${base}-[a-z0-9]{6,10}-[a-z0-9]{5}`;
    case 'StatefulSet':
      return `${base}-[0-9]+`;
    case 'CronJob':
      return `${base}-[0-9]+-[a-z0-9]{5}`;
    default:
      return `${base}-[a-z0-9]{5}`;
  }
}

export function logQuery(search: LogSearch): string {
  const selector = [
    `namespace=${JSON.stringify(search.namespace)}`,
    `pod=~${JSON.stringify(search.podPattern)}`,
  ];
  if (search.container) {
    selector.push(`container=${JSON.stringify(search.container)}`);
  }

  let query = `{${selector.join(', ')}}`;
  if (search.contains) {
    query += ` |= ${JSON.stringify(search.contains)}`;
  }
  if (search.matches) {
    query += ` |~ ${JSON.stringify(search.matches)}`;
  }
  return query;
}

export class Loki {
  readonly #url: string;
  readonly #fetch: TracedFetch;
  #rules?: { at: number; value: Promise<RawRule[]> };

  constructor(url: string, fetcher: typeof fetch = fetch) {
    this.#url = url.replace(/\/+$/, '');
    this.#fetch = tracedFetch('loki', fetcher);
  }

  // the ruler's log alerting rules, in prometheus's rules format
  alertRules(): Promise<RawRule[]> {
    if (this.#rules && Date.now() - this.#rules.at < RULES_TTL_MS) {
      return this.#rules.value;
    }

    const value = (async () => {
      const response = await this.#fetch(`${this.#url}/prometheus/api/v1/rules`, {
        template: '/prometheus/api/v1/rules',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`loki rules returned ${response.status}`);
      }

      return alertRules((await response.json()) as RuleGroups);
    })();
    this.#rules = { at: Date.now(), value };
    value.catch(() => {
      this.#rules = undefined;
    });
    return value;
  }

  async search(search: LogSearch): Promise<LogLine[]> {
    const limit = clamp(search.limit, 1, 1000);
    const end = BigInt(Date.now()) * 1_000_000n;
    const start = end - BigInt(clamp(search.sinceMinutes, 1, RETENTION_MINUTES)) * 60_000_000_000n;

    const query = new URLSearchParams({
      query: logQuery(search),
      start: String(start),
      end: String(end),
      limit: String(limit),
      direction: 'backward',
    });
    const response = await this.#fetch(`${this.#url}/loki/api/v1/query_range?${query}`, {
      template: '/loki/api/v1/query_range',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`loki query_range returned ${response.status}`);
    }

    const body = (await response.json()) as { data?: { result?: Stream[] } };
    return (body.data?.result ?? [])
      .flatMap(({ stream, values }) =>
        values.map(([ns, line]) => ({
          ns: BigInt(ns),
          pod: stream.pod ?? '',
          container: stream.container ?? '',
          line,
        })),
      )
      .sort((a, b) => (a.ns === b.ns ? 0 : a.ns > b.ns ? -1 : 1))
      .slice(0, limit)
      .map(({ ns, pod, container, line }) => ({
        at: new Date(Number(ns / 1_000_000n)).toISOString(),
        pod,
        container,
        line,
      }));
  }
}
