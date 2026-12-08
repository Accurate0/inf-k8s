export interface Alert {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  state?: string;
  activeAt?: string;
  value?: string;
}

export interface Rule {
  type?: string;
  datasourceType?: string;
  name: string;
  query: string;
  duration?: number;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  alerts?: Alert[];
  health?: string;
  lastError?: string;
}

export interface RulesResponse {
  data?: { groups?: { rules?: Rule[] }[] };
}

export type Source = 'metrics' | 'logs';

export interface Row {
  namespace: string;
  state: 'firing' | 'pending' | 'inactive';
  severity: string;
  name: string;
  source: Source;
  activeAt?: string;
  details: Record<string, string>;
  summary: string;
  query: string;
  error?: string;
}

export interface Scope {
  app?: string;
  namespace?: string;
  all?: boolean;
}

// labels every alert carries, which say nothing about which thing broke
const ROUTINE = new Set([
  'alertname',
  'severity',
  'app',
  'namespace',
  'prometheus',
  'endpoint',
  'service',
  'job',
  'instance',
  'uid',
]);

// always firing by design, to prove the alert pipeline works
const META = new Set(['Watchdog', 'InfoInhibitor']);

const RANK = { firing: 0, pending: 1, inactive: 2 } as const;

const SEVERITY: Record<string, number> = { critical: 0, warning: 1, info: 2 };

export const alertingRules = (response: RulesResponse): Rule[] =>
  (response.data?.groups ?? [])
    .flatMap((group) => group.rules ?? [])
    .filter((rule) => rule.type === undefined || rule.type === 'alerting');

const inScope = (labels: Record<string, string> | undefined, scope: Scope) =>
  !scope.app && !scope.namespace
    ? true
    : (scope.app !== undefined && labels?.app === scope.app) ||
      (scope.namespace !== undefined && labels?.namespace === scope.namespace);

// kube-state-metrics stamps its own pod and container onto alerts about objects without them
const exporter = (name: string, value: string) =>
  (name === 'container' && value === 'kube-state-metrics') ||
  (name === 'pod' && value.includes('kube-state-metrics'));

// kube-state-metrics marks the condition an alert matched, which the alert's name already says
const matched = (name: string, value: string) => name === 'condition' && value === 'true';

const details = (labels: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries(labels).filter(
      ([name, value]) => !ROUTINE.has(name) && !exporter(name, value) && !matched(name, value),
    ),
  );

// active alerts in scope, one row each; with `all`, the app's declared rules that aren't active too
export function rows(sources: { source: Source; rules: Rule[] }[], scope: Scope): Row[] {
  const found: Row[] = [];

  for (const { source, rules } of sources) {
    for (const rule of rules) {
      if (META.has(rule.name)) {
        continue;
      }

      const active = (rule.alerts ?? []).filter(
        (alert) =>
          (alert.state === 'firing' || alert.state === 'pending') && inScope(alert.labels, scope),
      );

      for (const alert of active) {
        found.push({
          namespace: alert.labels?.namespace ?? '',
          state: alert.state as Row['state'],
          severity: alert.labels?.severity ?? rule.labels?.severity ?? '',
          name: rule.name,
          source,
          activeAt: alert.activeAt,
          details: details(alert.labels),
          summary: alert.annotations?.summary ?? rule.annotations?.summary ?? '',
          query: rule.query,
        });
      }

      const declared = scope.app !== undefined && inScope(rule.labels, { app: scope.app });
      if (scope.all && declared && active.length === 0) {
        found.push({
          namespace: rule.labels?.namespace ?? '',
          state: 'inactive',
          severity: rule.labels?.severity ?? '',
          name: rule.name,
          source,
          details: {},
          summary: rule.annotations?.summary ?? '',
          query: rule.query,
          error: rule.health === 'err' ? rule.lastError || 'failed to evaluate' : undefined,
        });
      }
    }
  }

  return found.sort(
    (a, b) =>
      RANK[a.state] - RANK[b.state] ||
      (SEVERITY[a.severity] ?? 3) - (SEVERITY[b.severity] ?? 3) ||
      a.name.localeCompare(b.name) ||
      a.namespace.localeCompare(b.namespace) ||
      (b.activeAt ?? '').localeCompare(a.activeAt ?? ''),
  );
}

export function ago(at: string | undefined, now = Date.now()): string {
  const time = at ? Date.parse(at) : Number.NaN;
  if (!Number.isFinite(time) || new Date(time).getUTCFullYear() <= 1) {
    return '-';
  }

  const seconds = Math.max(0, Math.floor((now - time) / 1000));
  if (seconds < 60) {
    return `${seconds}s`;
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h${Math.floor((seconds % 3600) / 60)}m`;
  }
  return `${Math.floor(seconds / 86400)}d${Math.floor((seconds % 86400) / 3600)}h`;
}

export const formatDetails = (labels: Record<string, string>) =>
  Object.keys(labels)
    .sort()
    .map((name) => `${name}=${labels[name]}`)
    .join(' ');

// the label that names the broken thing, most specific first
const TARGETS = [
  'job_name',
  'pod',
  'deployment',
  'statefulset',
  'daemonset',
  'cronjob',
  'horizontalpodautoscaler',
  'persistentvolumeclaim',
  'node',
];

export const target = (row: Row) => {
  const name = TARGETS.find((label) => row.details[label]);
  return name ? row.details[name]! : '-';
};

export interface Table {
  header: string[];
  rows: string[][];
}

// one row per alert instance, like kubectl get; wide adds the summary and every detail label
export function table(
  found: Row[],
  options: { cluster: boolean; wide: boolean },
  now = Date.now(),
): Table {
  const header = [
    ...(options.cluster ? ['NAMESPACE'] : []),
    'ALERT',
    'SEVERITY',
    'STATE',
    'AGE',
    'TARGET',
    ...(options.wide ? ['SOURCE', 'DETAILS', 'SUMMARY'] : []),
  ];

  const rows = found.map((row) => [
    ...(options.cluster ? [row.namespace || '-'] : []),
    row.name,
    row.severity || '-',
    row.state === 'inactive' ? 'ok' : row.state,
    ago(row.activeAt, now),
    target(row),
    ...(options.wide
      ? [
          row.source,
          formatDetails(row.details) || '-',
          row.error ? `rule failed: ${row.error}` : row.summary || '-',
        ]
      : []),
  ]);

  return { header, rows };
}
