import type { Schema } from 'jsonschema/lib/index.js';
import type { App } from '../../core/types.ts';
import type { ResourceProvider } from '../../core/provider.ts';
import { appNamespace, declared } from '../../core/app.ts';
import { routeName } from '../route/route.ts';

export type SloIndicator =
  | { source: 'route'; route: string; kind: 'availability' }
  | { source: 'route'; route: string; kind: 'latency'; threshold: string }
  | { source: 'traces'; service: string; kind: 'availability' }
  | { source: 'traces'; service: string; kind: 'latency'; threshold: string };

export interface SloObjective {
  name: string;
  target: number;
  window: '7d' | '14d';
  summary: string;
  description?: string;
  indicator: SloIndicator;
}

export interface Slo {
  name: string;
  type: 'slo';
  objectives: SloObjective[];
}

declare module '../../core/provider.ts' {
  interface ResourceTypes {
    slo: Slo;
  }
}

export const ENVOY_BUCKETS_MS = [
  0.5, 1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 30000, 60000, 300000, 600000,
  1800000, 3600000,
];

export const TEMPO_BUCKETS_MS = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384];

export const SHORT_WINDOWS = ['5m', '30m', '1h', '2h', '6h', '1d', '3d'] as const;

const BURNS = {
  fast: {
    severity: 'critical',
    for: '2m',
    pairs: [
      { factor: 14.4, long: '1h', short: '5m' },
      { factor: 6, long: '6h', short: '30m' },
    ],
  },
  slow: {
    severity: 'warning',
    for: '15m',
    pairs: [
      { factor: 3, long: '1d', short: '2h' },
      { factor: 1, long: '3d', short: '6h' },
    ],
  },
} as const;

const THRESHOLD = '^[0-9]+(\\.[0-9]+)?(ms|s)$';

const route = (kind: 'availability' | 'latency'): Schema => ({
  type: 'object',
  additionalProperties: false,
  required:
    kind === 'latency' ? ['source', 'route', 'kind', 'threshold'] : ['source', 'route', 'kind'],
  properties: {
    source: { enum: ['route'] },
    route: { type: 'string', description: 'A route resource of this app.' },
    kind: { enum: [kind] },
    ...(kind === 'latency'
      ? {
          threshold: {
            type: 'string',
            pattern: THRESHOLD,
            description: 'An Envoy histogram bucket.',
          },
        }
      : {}),
  },
});

const traces = (kind: 'availability' | 'latency'): Schema => ({
  type: 'object',
  additionalProperties: false,
  required:
    kind === 'latency' ? ['source', 'service', 'kind', 'threshold'] : ['source', 'service', 'kind'],
  properties: {
    source: { enum: ['traces'] },
    service: { type: 'string', description: 'service.name of the server spans.' },
    kind: { enum: [kind] },
    ...(kind === 'latency'
      ? {
          threshold: {
            type: 'string',
            pattern: THRESHOLD,
            description: 'A Tempo span-metrics bucket.',
          },
        }
      : {}),
  },
});

const objectiveSchema: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'target', 'window', 'summary', 'indicator'],
  properties: {
    name: { type: 'string', pattern: '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$' },
    target: {
      type: 'number',
      exclusiveMinimum: 0,
      exclusiveMaximum: 100,
      description: 'Percent of good events, like 99.9.',
    },
    window: { enum: ['7d', '14d'], description: 'At most 14d, the metrics retention.' },
    summary: { type: 'string' },
    description: { type: 'string' },
    indicator: {
      oneOf: [route('availability'), route('latency'), traces('availability'), traces('latency')],
    },
  },
};

const schema: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['name', 'type', 'objectives'],
  properties: {
    name: { type: 'string' },
    type: { enum: ['slo'] },
    objectives: { type: 'array', minItems: 1, items: objectiveSchema },
  },
};

const round = (n: number) => Number(n.toPrecision(6));

export const thresholdMs = (threshold: string) =>
  threshold.endsWith('ms')
    ? round(Number(threshold.slice(0, -2)))
    : round(Number(threshold.slice(0, -1)) * 1000);

export const routeNames = (app: App, name: string) => {
  const found = declared(app, 'route').find((r) => r.name === name);
  const gateways = found?.gateways ?? [];
  return gateways.map((g) => routeName(name, g.gateway, gateways.length));
};

const ratio = (bad: string, total: string) => `(${bad}) / (${total} > 0)`;

export function errorRatio(app: App, indicator: SloIndicator, window: string): string {
  if (indicator.source === 'route') {
    const names = routeNames(app, indicator.route).join('|');
    const selector = `envoy_cluster_name=~"httproute/${appNamespace(app)}/(${names})/.*"`;

    if (indicator.kind === 'availability') {
      return ratio(
        `sum(rate(envoy_cluster_upstream_rq_xx{${selector},envoy_response_code_class="5"}[${window}])) or vector(0)`,
        `sum(rate(envoy_cluster_upstream_rq_total{${selector}}[${window}]))`,
      );
    }

    const le = String(thresholdMs(indicator.threshold));
    return `1 - (sum(rate(envoy_cluster_upstream_rq_time_bucket{${selector},le="${le}"}[${window}])) / (sum(rate(envoy_cluster_upstream_rq_time_count{${selector}}[${window}])) > 0))`;
  }

  const selector = `service="${indicator.service}",span_kind="SPAN_KIND_SERVER"`;

  if (indicator.kind === 'availability') {
    return ratio(
      `sum(rate(traces_spanmetrics_calls_total{${selector},status_code="STATUS_CODE_ERROR"}[${window}])) or vector(0)`,
      `sum(rate(traces_spanmetrics_calls_total{${selector}}[${window}]))`,
    );
  }

  const le = String(round(thresholdMs(indicator.threshold) / 1000));
  return `1 - (sum(rate(traces_spanmetrics_latency_bucket{${selector},le="${le}"}[${window}])) / (sum(rate(traces_spanmetrics_latency_count{${selector}}[${window}])) > 0))`;
}

const series = (app: App, objective: SloObjective, window: string) =>
  `slo:sli_error:ratio_rate${window}{app="${app.name}",namespace="${appNamespace(app)}",slo="${objective.name}"}`;

export function burnExpr(app: App, objective: SloObjective, speed: keyof typeof BURNS): string {
  const budget = 1 - objective.target / 100;

  return BURNS[speed].pairs
    .map(({ factor, long, short }) => {
      const limit = round(factor * budget);
      return `(${series(app, objective, long)} > ${limit} and ${series(app, objective, short)} > ${limit})`;
    })
    .join(' or ');
}

const records = (app: App, objective: SloObjective) => {
  const labels = { slo: objective.name };

  return [
    ...SHORT_WINDOWS.map((window) => ({
      record: `slo:sli_error:ratio_rate${window}`,
      expr: errorRatio(app, objective.indicator, window),
      labels,
    })),
    {
      record: `slo:sli_error:ratio_rate${objective.window}`,
      expr: `avg_over_time(${series(app, objective, '5m')}[${objective.window}])`,
      labels,
    },
    {
      record: 'slo:objective:ratio',
      expr: `vector(${round(objective.target / 100)})`,
      labels: { ...labels, window: objective.window },
    },
  ];
};

const alerts = (app: App, objective: SloObjective) =>
  (Object.keys(BURNS) as (keyof typeof BURNS)[]).map((speed) => ({
    alert: `${objective.name}-burn-${speed}`,
    expr: burnExpr(app, objective, speed),
    for: BURNS[speed].for,
    severity: BURNS[speed].severity,
    summary: `${objective.summary}: error budget burning ${speed}`,
    ...(objective.description ? { description: objective.description } : {}),
    labels: { slo: objective.name },
  }));

const objectivesOf = (resources: Slo[]) => resources.flatMap((resource) => resource.objectives);

export const slo: ResourceProvider<'slo'> = {
  type: 'slo',
  schema,

  validate(app, resources, fail) {
    const objectives = objectivesOf(resources);
    const names = objectives.map((o) => o.name);
    const alertNames = new Set(
      declared(app, 'alerts').flatMap((resource) => resource.rules.map((rule) => rule.name)),
    );

    for (const objective of objectives) {
      const { name, indicator } = objective;

      if (names.indexOf(name) !== names.lastIndexOf(name)) {
        fail(`slo: objective ${name} is defined twice`);
      }

      for (const speed of Object.keys(BURNS)) {
        if (alertNames.has(`${name}-burn-${speed}`)) {
          fail(`slo: objective ${name} clashes with alert rule ${name}-burn-${speed}`);
        }
      }

      if (indicator.source === 'route') {
        const found = declared(app, 'route').find((r) => r.name === indicator.route);
        if (!found) {
          fail(`slo: objective ${name}: no route resource named ${indicator.route}`);
        }
        if (found?.protocol === 'tcp') {
          fail(
            `slo: objective ${name}: route ${indicator.route} is tcp; envoy reports http routes only`,
          );
        }
      }

      if (indicator.kind === 'latency') {
        const buckets = indicator.source === 'route' ? ENVOY_BUCKETS_MS : TEMPO_BUCKETS_MS;
        if (!buckets.includes(thresholdMs(indicator.threshold))) {
          fail(
            `slo: objective ${name}: threshold ${indicator.threshold} is not a histogram bucket; use one of ${buckets.map((b) => `${b}ms`).join(', ')}`,
          );
        }
      }
    }
  },

  plan({ app, namespace, chart }, resources) {
    const objectives = objectivesOf(resources);
    if (!objectives.length) {
      return {};
    }

    return {
      charts: [
        chart('k8s-slo', {
          name: app.name,
          namespace,
          records: objectives.flatMap((objective) => records(app, objective)),
          alerts: objectives.flatMap((objective) => alerts(app, objective)),
        }),
      ],
    };
  },
};
