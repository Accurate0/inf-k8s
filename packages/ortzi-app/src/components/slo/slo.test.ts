import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validate } from '../../render/render.ts';
import { render, base, release, releaseValues } from '../../render/test-fixtures.ts';

const web = {
  name: 'web',
  type: 'route',
  auth: { mode: 'none', reason: 'public' },
  gateways: [{ gateway: 'public-gateway', hosts: ['foo.example'] }],
  backend: { name: 'svc', port: 80 },
  paths: ['/'],
};

const app = (objectives: Record<string, unknown>[], extra: Record<string, unknown>[] = []) =>
  validate(
    {
      ...base,
      resources: [web, ...extra, { name: 'slos', type: 'slo', objectives }],
    },
    'test',
  );

const availability = {
  name: 'web-availability',
  target: 99.9,
  window: '7d',
  summary: 'web serves without 5xx',
  alerts: true,
  indicator: { source: 'route', route: 'web', kind: 'availability' },
};

const record = (values: { records: { record: string; expr: string }[] }, name: string) =>
  values.records.find((r) => r.record === name)?.expr;

test('renders route availability records, objective and burn alerts', () => {
  const values = releaseValues(render(app([availability])), 'k8s-slo');
  const selector = 'envoy_cluster_name=~"httproute/foo/(web)/.*"';

  assert.equal(values.name, 'foo');
  assert.equal(values.namespace, 'foo');
  assert.equal(
    record(values, 'slo:sli_error:ratio_rate5m'),
    `(sum(rate(envoy_cluster_upstream_rq_xx{${selector},envoy_response_code_class="5"}[5m])) or vector(0)) / (sum(rate(envoy_cluster_upstream_rq_total{${selector}}[5m])) > 0)`,
  );
  assert.equal(
    record(values, 'slo:sli_error:ratio_rate7d'),
    `(sum(rate(envoy_cluster_upstream_rq_xx{${selector},envoy_response_code_class="5"}[7d])) or vector(0)) / (sum(rate(envoy_cluster_upstream_rq_total{${selector}}[7d])) > 0)`,
  );
  assert.deepEqual(
    values.records.find((r: { record: string }) => r.record === 'slo:objective:ratio'),
    {
      record: 'slo:objective:ratio',
      expr: 'vector(0.999)',
      labels: { slo: 'web-availability', window: '7d' },
    },
  );
  assert.equal(values.records.length, 9);

  const s = (w: string) =>
    `slo:sli_error:ratio_rate${w}{app="foo",namespace="foo",slo="web-availability"}`;
  assert.deepEqual(values.alerts, [
    {
      alert: 'web-availability-burn-fast',
      expr: `(${s('1h')} > 0.0144 and ${s('5m')} > 0.0144) or (${s('6h')} > 0.006 and ${s('30m')} > 0.006)`,
      for: '2m',
      severity: 'critical',
      summary: 'web serves without 5xx: error budget burning fast',
      labels: { slo: 'web-availability' },
    },
    {
      alert: 'web-availability-burn-slow',
      expr: `(${s('1d')} > 0.003 and ${s('2h')} > 0.003) or (${s('3d')} > 0.001 and ${s('6h')} > 0.001)`,
      for: '15m',
      severity: 'warning',
      summary: 'web serves without 5xx: error budget burning slow',
      labels: { slo: 'web-availability' },
    },
  ]);
});

test('renders latency and traces indicators against their buckets', () => {
  const values = releaseValues(
    render(
      app([
        {
          ...availability,
          name: 'web-latency',
          indicator: { source: 'route', route: 'web', kind: 'latency', threshold: '1s' },
        },
        {
          ...availability,
          name: 'api-errors',
          indicator: { source: 'traces', service: 'api', kind: 'availability' },
        },
        {
          ...availability,
          name: 'api-latency',
          indicator: { source: 'traces', service: 'api', kind: 'latency', threshold: '512ms' },
        },
      ]),
    ),
    'k8s-slo',
  );
  const fiveMinutes = values.records
    .filter((r: { record: string }) => r.record === 'slo:sli_error:ratio_rate5m')
    .map((r: { expr: string }) => r.expr);
  const span = 'service="api",span_kind="SPAN_KIND_SERVER"';

  assert.deepEqual(fiveMinutes, [
    '1 - (sum(rate(envoy_cluster_upstream_rq_time_bucket{envoy_cluster_name=~"httproute/foo/(web)/.*",le="1000"}[5m])) / (sum(rate(envoy_cluster_upstream_rq_time_count{envoy_cluster_name=~"httproute/foo/(web)/.*"}[5m])) > 0))',
    `(sum(rate(traces_spanmetrics_calls_total{${span},status_code="STATUS_CODE_ERROR"}[5m])) or vector(0)) / (sum(rate(traces_spanmetrics_calls_total{${span}}[5m])) > 0)`,
    `1 - (sum(rate(traces_spanmetrics_latency_bucket{${span},le="0.512"}[5m])) / (sum(rate(traces_spanmetrics_latency_count{${span}}[5m])) > 0))`,
  ]);
});

test('guards burn alerts with a minimum bad request count over each short window', () => {
  const values = releaseValues(render(app([{ ...availability, minBadRequests: 5 }])), 'k8s-slo');
  const labels = '{app="foo",namespace="foo",slo="web-availability"}';
  const s = (w: string) => `slo:sli_error:ratio_rate${w}${labels}`;
  const n = (w: string) => `slo:sli_bad:increase${w}${labels} >= 5`;

  assert.equal(values.records.length, 13);
  assert.deepEqual(
    values.alerts.map((a: { expr: string }) => a.expr),
    [
      `(${s('1h')} > 0.0144 and ${s('5m')} > 0.0144 and ${n('5m')}) or (${s('6h')} > 0.006 and ${s('30m')} > 0.006 and ${n('30m')})`,
      `(${s('1d')} > 0.003 and ${s('2h')} > 0.003 and ${n('2h')}) or (${s('3d')} > 0.001 and ${s('6h')} > 0.001 and ${n('6h')})`,
    ],
  );
});

test('keeps the records and drops the burn alerts when alerts are off', () => {
  const on = releaseValues(render(app([availability])), 'k8s-slo');
  const off = releaseValues(render(app([{ ...availability, alerts: false }])), 'k8s-slo');

  assert.deepEqual(off.records, on.records);
  assert.deepEqual(off.alerts, []);
});

test('counts the bad requests of each indicator', () => {
  const count = (indicator: Record<string, unknown>) =>
    record(
      releaseValues(render(app([{ ...availability, minBadRequests: 20, indicator }])), 'k8s-slo'),
      'slo:sli_bad:increase6h',
    );
  const route = 'envoy_cluster_name=~"httproute/foo/(web)/.*"';
  const span = 'service="api",span_kind="SPAN_KIND_SERVER"';

  assert.equal(
    count({ source: 'route', route: 'web', kind: 'availability' }),
    `sum(increase(envoy_cluster_upstream_rq_xx{${route},envoy_response_code_class="5"}[6h]))`,
  );
  assert.equal(
    count({ source: 'route', route: 'web', kind: 'latency', threshold: '1s' }),
    `sum(increase(envoy_cluster_upstream_rq_time_count{${route}}[6h])) - sum(increase(envoy_cluster_upstream_rq_time_bucket{${route},le="1000"}[6h]))`,
  );
  assert.equal(
    count({ source: 'traces', service: 'api', kind: 'availability' }),
    `sum(increase(traces_spanmetrics_calls_total{${span},status_code="STATUS_CODE_ERROR"}[6h]))`,
  );
  assert.equal(
    count({ source: 'traces', service: 'api', kind: 'latency', threshold: '512ms' }),
    `sum(increase(traces_spanmetrics_latency_count{${span}}[6h])) - sum(increase(traces_spanmetrics_latency_bucket{${span},le="0.512"}[6h]))`,
  );
});

test('matches every httproute a multi-gateway route expands to', () => {
  const values = releaseValues(
    render(
      validate(
        {
          ...base,
          resources: [
            {
              ...web,
              gateways: [
                { gateway: 'public-gateway', hosts: ['foo.example'] },
                { gateway: 'internal-gateway', hosts: ['foo.internal'] },
              ],
            },
            { name: 'slos', type: 'slo', objectives: [availability] },
          ],
        },
        'test',
      ),
    ),
    'k8s-slo',
  );

  assert.match(
    record(values, 'slo:sli_error:ratio_rate5m')!,
    /httproute\/foo\/\(web-public\|web-internal\)\//,
  );
});

test('renders no slo chart without objectives', () => {
  assert.equal(release(render(validate(base, 'test')), 'k8s-slo'), undefined);
});

test('rejects malformed objectives', () => {
  const latency = (threshold: string, source = 'route') => ({
    ...availability,
    indicator:
      source === 'route'
        ? { source, route: 'web', kind: 'latency', threshold }
        : { source, service: 'api', kind: 'latency', threshold },
  });

  assert.throws(() => app([]));
  assert.throws(() => app([{ ...availability, window: '30d' }]));
  assert.throws(() => app([{ ...availability, target: 100 }]));
  assert.throws(() => app([{ ...availability, target: 0 }]));
  assert.throws(() => app([{ ...availability, minBadRequests: 0 }]));
  assert.throws(() => app([{ ...availability, minBadRequests: 1.5 }]));
  assert.throws(() => app([{ ...availability, alerts: undefined }]));
  assert.throws(
    () => app([{ ...availability, alerts: false, minBadRequests: 5 }]),
    /minBadRequests needs alerts: true/,
  );
  assert.throws(() =>
    app([{ ...availability, indicator: { source: 'route', route: 'web', kind: 'latency' } }]),
  );
  assert.throws(() =>
    app([
      {
        ...availability,
        indicator: { source: 'route', route: 'web', kind: 'availability', threshold: '1s' },
      },
    ]),
  );
  assert.throws(() => app([latency('300ms')]), /not a histogram bucket; use one of 0\.5ms, 1ms/);
  assert.throws(() => app([latency('500ms', 'traces')]), /not a histogram bucket/);
  assert.doesNotThrow(() => app([latency('1.024s', 'traces')]));
  assert.throws(
    () =>
      app([
        { ...availability, indicator: { source: 'route', route: 'api', kind: 'availability' } },
      ]),
    /no route resource named api/,
  );
});

test('rejects duplicate objectives and clashes with alert rules', () => {
  assert.throws(() => app([availability, availability]), /web-availability is defined twice/);
  assert.throws(
    () =>
      app(
        [availability],
        [
          {
            name: 'alerts',
            type: 'alerts',
            rules: [
              {
                name: 'web-availability-burn-fast',
                severity: 'warning',
                for: '5m',
                summary: 's',
                query: { source: 'metrics', expr: 'up == 0' },
              },
            ],
          },
        ],
      ),
    /clashes with alert rule web-availability-burn-fast/,
  );
});
