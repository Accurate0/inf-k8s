import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ago, formatDetails, rows, table, type Rule } from './alerts.ts';

const metrics: Rule[] = [
  {
    name: 'router-down',
    query: 'absent(up{job="router"} == 1)',
    labels: { app: 'graph', namespace: 'graph', severity: 'critical' },
    annotations: { summary: 'graph router has no scrapeable replicas' },
    alerts: [],
    health: 'ok',
  },
  {
    name: 'KubeJobFailed',
    query: 'kube_job_failed > 0',
    labels: { severity: 'warning' },
    annotations: { summary: 'Job failed to complete.' },
    alerts: [
      {
        labels: {
          alertname: 'KubeJobFailed',
          namespace: 'graph',
          job_name: 'upload-1',
          severity: 'warning',
        },
        annotations: { summary: 'Job failed to complete.' },
        state: 'firing',
        activeAt: '2026-12-05T17:00:00Z',
      },
      {
        labels: {
          alertname: 'KubeJobFailed',
          namespace: 'spotify',
          job_name: 'enrich-1',
          severity: 'warning',
        },
        state: 'firing',
        activeAt: '2026-12-05T17:00:00Z',
      },
    ],
  },
];

const logs: Rule[] = [
  {
    name: 'router-panics',
    query: 'sum(count_over_time({namespace="graph"} |= "panicked" [5m])) > 0',
    labels: { app: 'graph', namespace: 'graph', severity: 'warning' },
    alerts: [
      {
        labels: {
          alertname: 'router-panics',
          app: 'graph',
          namespace: 'graph',
          severity: 'warning',
        },
        annotations: { summary: 'graph router panicked' },
        state: 'pending',
        activeAt: '2026-12-05T18:00:00Z',
      },
    ],
  },
];

const sources = [
  { source: 'metrics' as const, rules: metrics },
  { source: 'logs' as const, rules: logs },
];

test("an app's alerts are its own and its namespace's, firing first", () => {
  const found = rows(sources, { app: 'graph', namespace: 'graph' });
  assert.deepEqual(
    found.map((r) => [r.state, r.name, r.source, formatDetails(r.details)]),
    [
      ['firing', 'KubeJobFailed', 'metrics', 'job_name=upload-1'],
      ['pending', 'router-panics', 'logs', ''],
    ],
  );
});

test('--all adds the app rules that are quiet', () => {
  const found = rows(sources, { app: 'graph', namespace: 'graph', all: true });
  assert.deepEqual(
    found.map((r) => [r.state, r.name]),
    [
      ['firing', 'KubeJobFailed'],
      ['pending', 'router-panics'],
      ['inactive', 'router-down'],
    ],
  );
});

test('without an app every active alert is listed, minus the always-firing ones', () => {
  const watchdog: Rule = {
    name: 'Watchdog',
    query: 'vector(1)',
    alerts: [{ labels: { alertname: 'Watchdog' }, state: 'firing' }],
  };
  const found = rows([...sources, { source: 'metrics', rules: [watchdog] }], {});
  assert.deepEqual(
    found.map((r) => [r.namespace, r.name]),
    [
      ['graph', 'KubeJobFailed'],
      ['spotify', 'KubeJobFailed'],
      ['graph', 'router-panics'],
    ],
  );
});

test("kube-state-metrics' own pod and container are dropped from details", () => {
  const rule: Rule = {
    name: 'KubeJobFailed',
    query: 'kube_job_failed > 0',
    alerts: [
      {
        labels: {
          namespace: 'garage',
          job_name: 'check-1',
          container: 'kube-state-metrics',
          pod: 'monitoring-kube-state-metrics-764584797b-2jct5',
        },
        state: 'firing',
      },
    ],
  };
  const [row] = rows([{ source: 'metrics', rules: [rule] }], {});
  assert.equal(formatDetails(row!.details), 'job_name=check-1');
});

test('ago renders compact durations and skips the zero time', () => {
  const now = Date.parse('2026-12-05T18:00:00Z');
  assert.equal(ago('2026-12-05T17:59:30Z', now), '30s');
  assert.equal(ago('2026-12-05T16:45:00Z', now), '1h15m');
  assert.equal(ago('2026-12-03T12:00:00Z', now), '2d6h');
  assert.equal(ago('0001-01-01T00:00:00Z', now), '-');
  assert.equal(ago(undefined, now), '-');
});

test('table has one row per instance with the label that names its target', () => {
  const now = Date.parse('2026-12-05T18:10:00Z');
  const found = rows(sources, { app: 'graph', namespace: 'graph', all: true });
  assert.deepEqual(table(found, { cluster: false, wide: false }, now), {
    header: ['ALERT', 'SEVERITY', 'STATE', 'AGE', 'TARGET'],
    rows: [
      ['KubeJobFailed', 'warning', 'firing', '1h10m', 'upload-1'],
      ['router-panics', 'warning', 'pending', '10m', '-'],
      ['router-down', 'critical', 'ok', '-', '-'],
    ],
  });

  const cluster = table(rows(sources, {}), { cluster: true, wide: true }, now);
  assert.deepEqual(cluster.header, [
    'NAMESPACE',
    'ALERT',
    'SEVERITY',
    'STATE',
    'AGE',
    'TARGET',
    'SOURCE',
    'DETAILS',
    'SUMMARY',
  ]);
  assert.deepEqual(cluster.rows[1], [
    'spotify',
    'KubeJobFailed',
    'warning',
    'firing',
    '1h10m',
    'enrich-1',
    'metrics',
    'job_name=enrich-1',
    'Job failed to complete.',
  ]);
});
