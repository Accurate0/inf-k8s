import type { Schema } from 'jsonschema/lib/index.js';
import type { ResourceProvider } from '../../core/provider.ts';

export type AlertQuery =
  | { source: 'metrics'; expr: string }
  | { source: 'logs'; expr: string }
  | {
      source: 'traces';
      service: string;
      window: string;
      latency?: { quantile: number; threshold: string };
      errorRate?: number;
    };

export interface AlertRule {
  name: string;
  severity: 'critical' | 'warning' | 'info';
  for: string;
  summary: string;
  description?: string;
  query: AlertQuery;
}

export interface Alerts {
  name: string;
  type: 'alerts';
  rules: AlertRule[];
}

declare module '../../core/provider.ts' {
  interface ResourceTypes {
    alerts: Alerts;
  }
}

const DURATION = '^([0-9]+(ms|s|m|h|d|w|y))+$';

const expr = (source: 'metrics' | 'logs', description: string): Schema => ({
  type: 'object',
  additionalProperties: false,
  required: ['source', 'expr'],
  properties: {
    source: { enum: [source] },
    expr: { type: 'string', minLength: 1, description },
  },
});

const traces: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['source', 'service', 'window'],
  properties: {
    source: { enum: ['traces'] },
    service: { type: 'string', description: 'service.name of the spans.' },
    window: { type: 'string', pattern: DURATION },
    latency: {
      type: 'object',
      additionalProperties: false,
      required: ['quantile', 'threshold'],
      properties: {
        quantile: { type: 'number', exclusiveMinimum: 0, exclusiveMaximum: 1 },
        threshold: { type: 'string', pattern: '^[0-9]+(\\.[0-9]+)?(ms|s)$' },
      },
    },
    errorRate: { type: 'number', exclusiveMinimum: 0, maximum: 1 },
  },
  oneOf: [{ required: ['latency'] }, { required: ['errorRate'] }],
};

const ruleSchema: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'severity', 'for', 'summary', 'query'],
  properties: {
    name: {
      type: 'string',
    },
    severity: {
      enum: ['critical', 'warning', 'info'],
    },
    for: {
      type: 'string',
      pattern: DURATION,
    },
    summary: {
      type: 'string',
    },
    description: {
      type: 'string',
    },
    query: {
      oneOf: [expr('metrics', 'PromQL.'), expr('logs', 'LogsQL.'), traces],
    },
  },
};

const schema: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'type', 'rules'],
  properties: {
    name: {
      type: 'string',
    },
    type: {
      enum: ['alerts'],
    },
    rules: {
      type: 'array',
      minItems: 1,
      items: ruleSchema,
    },
  },
};

const seconds = (threshold: string) =>
  threshold.endsWith('ms') ? Number(threshold.slice(0, -2)) / 1000 : Number(threshold.slice(0, -1));

export function tracesExpr(query: Extract<AlertQuery, { source: 'traces' }>): string {
  const { service, window, latency, errorRate } = query;
  const selector = `service="${service}"`;

  if (latency) {
    return `histogram_quantile(${latency.quantile}, sum by (le) (rate(traces_spanmetrics_latency_bucket{${selector}}[${window}]))) > ${seconds(latency.threshold)}`;
  }

  return `sum(rate(traces_spanmetrics_calls_total{${selector},status_code="STATUS_CODE_ERROR"}[${window}])) / sum(rate(traces_spanmetrics_calls_total{${selector}}[${window}])) > ${errorRate}`;
}

const rule = (alert: AlertRule, expr: string) => ({
  alert: alert.name,
  expr,
  for: alert.for,
  severity: alert.severity,
  summary: alert.summary,
  ...(alert.description ? { description: alert.description } : {}),
});

export const alerts: ResourceProvider<'alerts'> = {
  type: 'alerts',
  schema,

  validate(_app, resources, fail) {
    const names = resources.flatMap((resource) => resource.rules.map((rule) => rule.name));
    for (const name of names) {
      if (names.indexOf(name) !== names.lastIndexOf(name)) {
        fail(`alerts: rule ${name} is defined twice`);
      }
    }
  },

  plan({ app, namespace, chart }, resources) {
    const rules = resources.flatMap((resource) => resource.rules);
    if (!rules.length) {
      return {};
    }

    const prometheus = [];
    const logs = [];
    for (const alert of rules) {
      const { query } = alert;
      if (query.source === 'metrics') {
        prometheus.push(rule(alert, query.expr));
      } else if (query.source === 'logs') {
        logs.push(rule(alert, query.expr));
      } else {
        prometheus.push(rule(alert, tracesExpr(query)));
      }
    }

    return { charts: [chart('k8s-alerts', { name: app.name, namespace, prometheus, logs })] };
  },
};
