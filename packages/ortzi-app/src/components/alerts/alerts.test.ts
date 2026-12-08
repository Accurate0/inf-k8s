import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validate } from '../../render/render.ts';
import { render, base, release, releaseValues } from '../../render/test-fixtures.ts';

const alerts = (rules: Record<string, unknown>[]) =>
  validate({ ...base, resources: [{ name: 'api', type: 'alerts', rules }] }, 'test');

test('routes metrics and traces to prometheus, logs to victorialogs', () => {
  const app = alerts([
    {
      name: 'errors',
      severity: 'critical',
      for: '5m',
      summary: 's',
      description: 'd',
      query: { source: 'metrics', expr: 'up == 0' },
    },
    {
      name: 'panics',
      severity: 'warning',
      for: '0m',
      summary: 's',
      query: {
        source: 'logs',
        expr: '_time:5m kubernetes.pod_namespace:="foo" "panic" | stats count() panics | filter panics:>0',
      },
    },
    {
      name: 'slow',
      severity: 'warning',
      for: '10m',
      summary: 's',
      query: {
        source: 'traces',
        service: 'api',
        window: '5m',
        latency: { quantile: 0.95, threshold: '500ms' },
      },
    },
    {
      name: 'failing',
      severity: 'critical',
      for: '5m',
      summary: 's',
      query: { source: 'traces', service: 'api', window: '10m', errorRate: 0.05 },
    },
  ]);

  assert.deepEqual(releaseValues(render(app), 'k8s-alerts'), {
    name: 'foo',
    namespace: 'foo',
    prometheus: [
      {
        alert: 'errors',
        expr: 'up == 0',
        for: '5m',
        severity: 'critical',
        summary: 's',
        description: 'd',
      },
      {
        alert: 'slow',
        expr: 'histogram_quantile(0.95, sum by (le) (rate(traces_spanmetrics_latency_bucket{service="api"}[5m]))) > 0.5',
        for: '10m',
        severity: 'warning',
        summary: 's',
      },
      {
        alert: 'failing',
        expr: 'sum(rate(traces_spanmetrics_calls_total{service="api",status_code="STATUS_CODE_ERROR"}[10m])) / sum(rate(traces_spanmetrics_calls_total{service="api"}[10m])) > 0.05',
        for: '5m',
        severity: 'critical',
        summary: 's',
      },
    ],
    logs: [
      {
        alert: 'panics',
        expr: '_time:5m kubernetes.pod_namespace:="foo" "panic" | stats count() panics | filter panics:>0',
        for: '0m',
        severity: 'warning',
        summary: 's',
      },
    ],
  });
});

test('renders no alerts chart without alerts', () => {
  assert.equal(release(render(validate(base, 'test')), 'k8s-alerts'), undefined);
});

test('rejects malformed alerts', () => {
  const ok = { name: 'a', severity: 'warning', for: '5m', summary: 's' };
  const traces = { source: 'traces', service: 'api', window: '5m' };

  assert.throws(() => alerts([{ ...ok, query: { ...traces } }]));
  assert.throws(() =>
    alerts([
      { ...ok, query: { ...traces, errorRate: 0.1, latency: { quantile: 0.9, threshold: '1s' } } },
    ]),
  );
  assert.throws(() => alerts([{ ...ok, query: { source: 'metrics', expr: 'up', service: 'x' } }]));
  assert.throws(() =>
    alerts([{ ...ok, severity: 'page', query: { source: 'metrics', expr: 'up' } }]),
  );
  assert.throws(() => alerts([{ ...ok, for: 'soon', query: { source: 'metrics', expr: 'up' } }]));
});

test('merges rules from several alerts resources and rejects duplicate names', () => {
  const rule = (name: string) => ({
    name,
    severity: 'warning',
    for: '5m',
    summary: 's',
    query: { source: 'metrics', expr: 'up == 0' },
  });
  const app = (second: string) =>
    validate(
      {
        ...base,
        resources: [
          { name: 'api', type: 'alerts', rules: [rule('a')] },
          { name: 'web', type: 'alerts', rules: [rule(second)] },
        ],
      },
      'test',
    );

  const values = releaseValues(render(app('b')), 'k8s-alerts');
  assert.deepEqual(
    values.prometheus.map((r: { alert: string }) => r.alert),
    ['a', 'b'],
  );
  assert.throws(() => app('a'), /rule a is defined twice/);
});

test('rejects an alerts resource without rules', () => {
  assert.throws(() => alerts([]));
});
