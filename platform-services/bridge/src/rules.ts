export type AlertSource = 'PROMETHEUS' | 'LOKI';

export type AlertState = 'INACTIVE' | 'PENDING' | 'FIRING';

export interface AlertInstance {
  state: AlertState;
  activeAt?: string;
  value?: string;
  labels: { name: string; value: string }[];
}

export interface AlertRule {
  name: string;
  source: AlertSource;
  declared: boolean;
  state: AlertState;
  severity?: string;
  summary?: string;
  description?: string;
  query: string;
  forSeconds: number;
  healthy: boolean;
  lastError?: string;
  lastEvaluatedAt?: string;
  instances: AlertInstance[];
}

interface RawAlert {
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  state?: string;
  activeAt?: string;
  value?: string;
}

export interface RawRule {
  type?: string;
  name: string;
  query: string;
  duration?: number;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  alerts?: RawAlert[];
  health?: string;
  lastError?: string;
  lastEvaluation?: string;
  state?: string;
}

export interface RuleGroups {
  data?: { groups?: { rules?: RawRule[] }[] };
}

const STATES: Record<string, AlertState> = {
  firing: 'FIRING',
  pending: 'PENDING',
  inactive: 'INACTIVE',
};

const RANK: Record<AlertState, number> = { FIRING: 0, PENDING: 1, INACTIVE: 2 };

const state = (raw?: string): AlertState => STATES[raw ?? ''] ?? 'INACTIVE';

// prometheus reports nanosecond timestamps, and the zero time for never
const timestamp = (raw?: string) => {
  const at = raw ? new Date(raw) : undefined;
  return at && !Number.isNaN(at.getTime()) && at.getUTCFullYear() > 1
    ? at.toISOString()
    : undefined;
};

const SEVERITY: Record<string, number> = { critical: 0, warning: 1, info: 2 };

export function alertRules(body: RuleGroups): RawRule[] {
  return (body.data?.groups ?? [])
    .flatMap((group) => group.rules ?? [])
    .filter((rule) => rule.type === undefined || rule.type === 'alerting');
}

const instance = (alert: RawAlert): AlertInstance => ({
  state: state(alert.state),
  activeAt: timestamp(alert.activeAt),
  value: alert.value,
  labels: Object.entries(alert.labels ?? {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => a.name.localeCompare(b.name)),
});

const firstInstanceAnnotation = (alerts: RawAlert[], key: string) =>
  alerts.find((alert) => alert.annotations?.[key])?.annotations?.[key];

// the app's own rules, plus any platform rule firing in one of its namespaces; pending platform
// alerts are left out, since every rollout briefly trips the pod readiness rules
export function appAlerts(
  rules: { source: AlertSource; rules: RawRule[] }[],
  app: string,
  namespaces: Set<string>,
): AlertRule[] {
  const found: AlertRule[] = [];

  for (const { source, rules: list } of rules) {
    for (const rule of list) {
      const declared = rule.labels?.app === app && namespaces.has(rule.labels?.namespace ?? '');
      const alerts = (rule.alerts ?? []).filter(
        (alert) =>
          declared || (alert.state === 'firing' && namespaces.has(alert.labels?.namespace ?? '')),
      );
      if (!declared && alerts.length === 0) {
        continue;
      }

      const instances = alerts.map(instance).sort((a, b) => RANK[a.state] - RANK[b.state]);
      found.push({
        name: rule.name,
        source,
        declared,
        state: declared ? state(rule.state) : (instances[0]?.state ?? 'INACTIVE'),
        severity: rule.labels?.severity ?? alerts[0]?.labels?.severity,
        // an alert's annotations are the rule's templates filled in with its labels
        summary: firstInstanceAnnotation(alerts, 'summary') ?? rule.annotations?.summary,
        description:
          firstInstanceAnnotation(alerts, 'description') ?? rule.annotations?.description,
        query: rule.query,
        forSeconds: rule.duration ?? 0,
        healthy: (rule.health ?? 'ok') !== 'err',
        lastError: rule.lastError || undefined,
        lastEvaluatedAt: timestamp(rule.lastEvaluation),
        instances,
      });
    }
  }

  return found.sort(
    (a, b) =>
      RANK[a.state] - RANK[b.state] ||
      Number(b.declared) - Number(a.declared) ||
      (SEVERITY[a.severity ?? ''] ?? 3) - (SEVERITY[b.severity ?? ''] ?? 3) ||
      a.name.localeCompare(b.name),
  );
}
