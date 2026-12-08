export interface Selector {
  query?: string;
  ns?: string;
  app?: string;
  pod?: string;
  grep?: string;
}

export interface Entry {
  ts: bigint;
  labels: Record<string, string>;
  line: string;
}

type Raw = Record<string, string | undefined>;

const MISSING_MSG = 'missing _msg field';

// the packed fields of a line, without the bookkeeping ones
const UNPACKED = String.raw`"(?:_time|_stream|_msg)":"(?:[^"\\]|\\.)*",?`;

const quote = (value: string) => JSON.stringify(value);

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// lines without a message are searched by their own fields, as their raw json used to be
export function buildQuery(selector: Selector): string {
  if (selector.query !== undefined) {
    return selector.query;
  }

  const filters: string[] = [];
  if (selector.ns !== undefined) {
    filters.push(`kubernetes.pod_namespace:=${quote(selector.ns)}`);
  }
  if (selector.app !== undefined) {
    filters.push(`"kubernetes.pod_labels.app.kubernetes.io/name":=${quote(selector.app)}`);
  }
  if (selector.pod !== undefined) {
    filters.push(`kubernetes.pod_name:${quote(selector.pod)}*`);
  }
  if (!filters.length) {
    throw new Error('pass a LogsQL query or at least one of --ns, --app, --pod');
  }

  const query = filters.join(' ');
  if (selector.grep === undefined) {
    return query;
  }

  const pattern = quote(escapeRegex(selector.grep));
  return [
    query,
    'pack_json as packed',
    `replace_regexp (${quote(UNPACKED)}, "") at packed`,
    `filter (!_msg:${quote(MISSING_MSG)} _msg:~${pattern}) or (_msg:${quote(MISSING_MSG)} packed:~${pattern})`,
    'delete packed',
  ].join(' | ');
}

// a time window and ordering around any query, so --query and the flag-built ones page alike
export function windowed(query: string, limit: number, direction: 'backward' | 'forward'): string {
  return `${query} | sort by (_time${direction === 'backward' ? ' desc' : ''}) | limit ${limit}`;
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

export function rfc3339(ts: bigint): string {
  const ms = new Date(Number(ts / 1_000_000n)).toISOString();
  return `${ms.slice(0, 19)}.${String(ts % 1_000_000_000n).padStart(9, '0')}Z`;
}

function streamLabels(stream: string): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const [, key, value] of stream.matchAll(/kubernetes\.(\w+)="((?:[^"\\]|\\.)*)"/g)) {
    const name = { pod_namespace: 'namespace', pod_name: 'pod', container_name: 'container' }[key];
    if (name) {
      labels[name] = JSON.parse(`"${value}"`) as string;
    }
  }
  return labels;
}

// structured lines without a message field come back as fields, so show them as the json they were
export function message(raw: Raw): string {
  const msg = raw._msg ?? '';
  if (!msg.startsWith(MISSING_MSG)) {
    return msg;
  }

  const fields = Object.entries(raw).filter(
    ([key]) =>
      !key.startsWith('_') &&
      !key.startsWith('kubernetes.') &&
      key !== 'output_stream' &&
      key !== 'packed',
  );
  return JSON.stringify(Object.fromEntries(fields));
}

export function parse(body: string): Entry[] {
  return body
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line) as Raw)
    .map((raw) => ({
      ts: nanos(raw._time ?? ''),
      labels: streamLabels(raw._stream ?? ''),
      line: message(raw),
    }))
    .sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
}

const pad = (n: number) => String(n).padStart(2, '0');

export function stamp(ts: bigint): string {
  const at = new Date(Number(ts / 1_000_000n));
  const date = `${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  return `${date} ${pad(at.getHours())}:${pad(at.getMinutes())}:${pad(at.getSeconds())}`;
}

export function source(labels: Record<string, string>): string {
  const { namespace, pod, job } = labels;
  if (namespace !== undefined) {
    return pod === undefined ? namespace : `${namespace}/${pod}`;
  }
  return job ?? '-';
}

export const formatEntry = (entry: Entry) =>
  `${stamp(entry.ts)} ${source(entry.labels)} ${entry.line}`;

export const toJson = (entries: Entry[]) =>
  JSON.stringify(
    entries.map((e) => ({ ts: e.ts.toString(), labels: e.labels, line: e.line })),
    null,
    2,
  );
