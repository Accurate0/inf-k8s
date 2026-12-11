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

// the sess.reason values the edge proxy's haproxy config sets
const EDGE_REJECTION_REASONS = [
  'rate_limit',
  'concurrency',
  'not_tls',
  'not_ssh',
  'sni_not_allowed',
] as const;

type EdgeRejectionReason = Uppercase<(typeof EDGE_REJECTION_REASONS)[number]>;

export interface EdgeRejection {
  reason: EdgeRejectionReason;
  clientIp: string;
  sni: string | null;
  frontend: string;
  count: number;
}

type Entry = Record<string, string | undefined>;

const TIMEOUT_MS = 15_000;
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

const MISSING_MSG = 'missing _msg field';

// the packed fields of a line, without the bookkeeping ones
const UNPACKED = String.raw`"(?:_time|_stream|_msg)":"(?:[^"\\]|\\.)*",?`;

// logsql regex filters match anywhere in the value, so the pod pattern is anchored. lines
// without a message are searched by their own fields, as loki searched their raw json
export function logQuery(search: LogSearch, limit: number): string {
  const filters = [
    `_time:${clamp(search.sinceMinutes, 1, RETENTION_MINUTES)}m`,
    `kubernetes.pod_namespace:=${JSON.stringify(search.namespace)}`,
    `kubernetes.pod_name:~${JSON.stringify(`^(?:${search.podPattern})$`)}`,
  ];
  if (search.container) {
    filters.push(`kubernetes.container_name:=${JSON.stringify(search.container)}`);
  }

  const patterns = [search.contains && escapeRegex(search.contains), search.matches].filter(
    (pattern): pattern is string => !!pattern,
  );
  const pipes = ['delete kubernetes.*, _stream_id, output_stream'];
  if (patterns.length) {
    pipes.push(
      'pack_json as packed',
      `replace_regexp (${JSON.stringify(UNPACKED)}, "") at packed`,
      ...patterns.map(
        (pattern) =>
          `filter (!_msg:${JSON.stringify(MISSING_MSG)} _msg:~${JSON.stringify(pattern)}) or (_msg:${JSON.stringify(MISSING_MSG)} packed:~${JSON.stringify(pattern)})`,
      ),
      'delete packed',
    );
  }
  pipes.push('sort by (_time desc)', `limit ${limit}`);

  return [filters.join(' '), ...pipes].join(' | ');
}

// haproxy logs one json object per connection; a rejected one names its reason
export function edgeRejectionQuery(hours: number, limit: number): string {
  return [
    `_time:${hours}h source:="edge-proxy"`,
    'unpack_json fields (reason, client_ip, sni, frontend)',
    `filter reason:in(${EDGE_REJECTION_REASONS.map((reason) => JSON.stringify(reason)).join(', ')})`,
    'stats by (reason, client_ip, sni, frontend) count() hits',
    'sort by (hits desc)',
    `limit ${limit}`,
  ].join(' | ');
}

// structured lines without a message field come back as fields, so show them as the json they were
export function message(entry: Entry): string {
  const msg = entry._msg ?? '';
  if (!msg.startsWith(MISSING_MSG)) {
    return msg;
  }

  const fields = Object.entries(entry).filter(
    ([key]) => !key.startsWith('_') && !key.startsWith('kubernetes.') && key !== 'output_stream',
  );
  return JSON.stringify(Object.fromEntries(fields));
}

// pod and container come from the stream, since the per-line kubernetes fields are dropped
export function streamField(stream: string, name: string): string {
  const match = new RegExp(`kubernetes\\.${name}="((?:[^"\\\\]|\\\\.)*)"`).exec(stream);
  return match ? JSON.parse(`"${match[1]}"`) : '';
}

// rfc3339 with up to nanosecond precision, as victorialogs writes _time
export function nanos(time: string): bigint {
  const match = /^(.*?)(?:\.(\d{1,9}))?Z$/.exec(time);
  const ms = match ? Date.parse(`${match[1]}Z`) : Number.NaN;
  if (!match || Number.isNaN(ms)) {
    return 0n;
  }

  return BigInt(ms) * 1_000_000n + BigInt((match[2] ?? '').padEnd(9, '0'));
}

export class Logs {
  readonly #url: string;
  readonly #fetch: TracedFetch;

  constructor(url: string, fetcher: typeof fetch = fetch) {
    this.#url = url.replace(/\/+$/, '');
    this.#fetch = tracedFetch('victorialogs', fetcher);
  }

  async search(search: LogSearch): Promise<LogLine[]> {
    const limit = clamp(search.limit, 1, 1000);

    return (await this.#entries(logQuery(search, limit)))
      .map((entry) => ({
        ns: nanos(entry._time ?? ''),
        pod: streamField(entry._stream ?? '', 'pod_name'),
        container: streamField(entry._stream ?? '', 'container_name'),
        line: message(entry),
      }))
      .sort((a, b) => (a.ns === b.ns ? 0 : a.ns > b.ns ? -1 : 1))
      .slice(0, limit)
      .map(({ ns, pod, container, line }) => ({
        at: new Date(Number(ns / 1_000_000n)).toISOString(),
        pod,
        container,
        line,
      }));
  }

  async edgeRejections(hours: number, limit: number): Promise<EdgeRejection[]> {
    return (await this.#entries(edgeRejectionQuery(hours, limit))).map((entry) => ({
      reason: (entry.reason ?? '').toUpperCase() as EdgeRejectionReason,
      clientIp: entry.client_ip ?? '',
      sni: entry.sni || null,
      frontend: entry.frontend ?? '',
      count: Number(entry.hits ?? 0),
    }));
  }

  async #entries(logsql: string): Promise<Entry[]> {
    const query = new URLSearchParams({ query: logsql });
    const response = await this.#fetch(`${this.#url}/select/logsql/query?${query}`, {
      template: '/select/logsql/query',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`victorialogs query returned ${response.status}`);
    }

    return (await response.text())
      .split('\n')
      .filter((line) => line.trim())
      .map((line) => JSON.parse(line) as Entry);
  }
}
