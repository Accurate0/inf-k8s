import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_RULES } from '../src/automations/defaults.ts';
import { checkDefinition, matches, render, slugify } from '../src/automations/rules.ts';
import {
  alertmanagerEvents,
  liveEvent,
  mentionedRefs,
  pullRequestEvents,
  pushEvents,
} from '../src/automations/sources.ts';

const alert = {
  alert: {
    labels: { alertname: 'KubePodCrashLooping', severity: 'warning', app: 'tasks' },
    priority: 'HIGH',
  },
  task: { labels: ['alert', 'infra'], status: 'REVIEW' },
};

test('conditions compare case-insensitively and support lists', () => {
  const check = (field: string, op: string, value?: string | string[]) =>
    matches(
      checkDefinition({
        trigger: 'alert.firing',
        conditions: { rules: [{ field, op, value }] },
        actions: [{ type: 'comment', body: 'x' }],
      }).conditions,
      alert,
    );

  assert.equal(check('alert.labels.severity', 'eq', 'WARNING'), true);
  assert.equal(check('alert.labels.severity', 'ne', 'warning'), false);
  assert.equal(check('alert.labels.severity', 'in', ['critical', 'warning']), true);
  assert.equal(check('alert.labels.severity', 'not_in', ['critical']), true);
  assert.equal(check('task.labels', 'contains', 'infra'), true);
  assert.equal(check('task.labels', 'contains', 'inf'), false);
  assert.equal(check('alert.labels.alertname', 'contains', 'crash'), true);
  assert.equal(check('alert.labels.alertname', 'matches', '^Kube.*Looping$'), true);
  assert.equal(check('alert.labels.app', 'exists'), true);
  assert.equal(check('alert.labels.missing', 'exists'), false);
  assert.equal(check('alert.labels.missing', 'not_exists'), true);
});

test('any matches when one condition holds, and no conditions always match', () => {
  const rules = [
    { field: 'alert.labels.severity', op: 'eq' as const, value: 'critical' },
    { field: 'alert.labels.app', op: 'eq' as const, value: 'tasks' },
  ];
  assert.equal(matches({ mode: 'any', rules }, alert), true);
  assert.equal(matches({ mode: 'all', rules }, alert), false);
  assert.equal(matches({ mode: 'all', rules: [] }, alert), true);
});

test('templates fill paths, join lists and leave unknown paths empty', () => {
  assert.equal(
    render('{{alert.labels.alertname}} · {{ alert.labels.app }}', alert),
    'KubePodCrashLooping · tasks',
  );
  assert.equal(render('labels: {{task.labels}}', alert), 'labels: alert, infra');
  assert.equal(render('[{{nothing.here}}]', alert), '[]');
});

test('definitions are validated with the path of the bad field', () => {
  assert.throws(
    () => checkDefinition({ trigger: 'alert.firing', actions: [] }),
    /actions must be a list of 1 to 10/,
  );
  assert.throws(
    () => checkDefinition({ trigger: 'nope', actions: [{ type: 'comment', body: 'x' }] }),
    /trigger must be one of/,
  );
  assert.throws(
    () =>
      checkDefinition({ trigger: 'task.status', actions: [{ type: 'move', status: 'SHIPPED' }] }),
    /actions\[0\]\.status must be one of/,
  );
  assert.throws(
    () => checkDefinition({ trigger: 'task.status', actions: [{ type: 'link_commit' }] }),
    /link_commit only works on the commit.pushed trigger/,
  );
  assert.throws(
    () =>
      checkDefinition({
        trigger: 'task.status',
        conditions: { rules: [{ field: 'task.title', op: 'matches', value: '(' }] },
        actions: [{ type: 'comment', body: 'x' }],
      }),
    /conditions.rules\[0\].value is not a valid regular expression/,
  );
  assert.doesNotThrow(() =>
    checkDefinition({
      trigger: 'alert.firing',
      actions: [{ type: 'create_task', title: 'x', priority: '{{alert.priority}}' }],
    }),
  );
});

test('the default rules are valid', () => {
  for (const rule of DEFAULT_RULES) {
    assert.doesNotThrow(() => checkDefinition(rule), rule.name);
  }
});

test('alertmanager payloads split into one event per alert', () => {
  const events = alertmanagerEvents({
    status: 'firing',
    alerts: [
      {
        status: 'firing',
        labels: { alertname: 'A', severity: 'critical', namespace: 'immich' },
        annotations: { summary: 'down' },
        startsAt: '2026-12-30T10:00:00Z',
        fingerprint: 'f1',
      },
      {
        status: 'resolved',
        labels: { alertname: 'B', severity: 'warning', app: 'tasks' },
        startsAt: '2026-12-30T09:00:00Z',
        endsAt: '2026-12-30T10:00:00Z',
        fingerprint: 'f2',
      },
      { status: 'firing', labels: {}, fingerprint: 'f3' },
    ],
  });

  assert.deepEqual(
    events.map((event) => [event.trigger, event.dedupeKey]),
    [
      ['alert.firing', 'alert:f1:firing:2026-12-30T10:00:00Z'],
      ['alert.resolved', 'alert:f2:resolved:2026-12-30T09:00:00Z'],
    ],
  );
  const first = events[0]!.payload.alert as Record<string, string>;
  assert.equal(first.app, 'immich');
  assert.equal(first.priority, 'CRITICAL');
  assert.equal(first.consoleURL, 'https://ortzi.cloud/apps/immich');
});

test('pushes to the default branch become commit events with the refs they mention', () => {
  const body = {
    ref: 'refs/heads/main',
    repository: { full_name: 'anurag/k8s', default_branch: 'main' },
    commits: [
      {
        id: 'a'.repeat(40),
        message: 'tasks: engine (K8S-127, k8s-135)\n\nfor k8s-127',
        author: { name: 'A' },
      },
      { id: 'not-a-sha', message: 'x' },
    ],
  };
  const events = pushEvents(body);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0]!.payload.refs, ['k8s-127', 'k8s-135']);
  assert.equal(
    (events[0]!.payload.commit as { title: string }).title,
    'tasks: engine (K8S-127, k8s-135)',
  );
  assert.deepEqual(pushEvents({ ...body, ref: 'refs/heads/feature' }), []);
  assert.deepEqual(mentionedRefs('no refs, just v1-2? yes v1-2'), ['v1-2']);
});

test('live events need an app and valid heads, and dedupe on the heads', () => {
  const a = liveEvent({
    app: 'tasks',
    heads: [
      { repository: 'anurag/k8s', sha: 'B'.repeat(40) },
      { repository: 'x/y', sha: 'a'.repeat(40) },
    ],
  });
  const b = liveEvent({
    app: 'tasks',
    heads: [
      { repository: 'x/y', sha: 'a'.repeat(40) },
      { repository: 'anurag/k8s', sha: 'b'.repeat(40) },
    ],
  });
  assert.ok(a);
  assert.equal(a.dedupeKey, b!.dedupeKey);
  assert.equal(liveEvent({ app: 'Bad App', heads: [] }), undefined);
  assert.equal(liveEvent({ app: 'tasks', heads: [{ repository: 'nope', sha: 'zz' }] }), undefined);
});

test('rule slugs come from the name', () => {
  assert.equal(slugify('Done when live'), 'done-when-live');
  assert.equal(slugify('  Bug from a firing alert!  '), 'bug-from-a-firing-alert');
  assert.equal(slugify('Ship/ROLL out — v2'), 'ship-roll-out-v2');
  assert.equal(slugify('?!'), '');
  assert.equal(slugify('a'.repeat(70)).length, 63);
});

test('pull request hooks become pr.opened and pr.closed events', () => {
  const body = (action: string, merged = false) => ({
    action,
    number: 7,
    repository: { full_name: 'anurag/k8s' },
    pull_request: {
      number: 7,
      title: 'chore(deps): update x',
      html_url: 'https://git.example/anurag/k8s/pulls/7',
      user: { login: 'renovate' },
      head: { ref: 'renovate/x' },
      merged,
      closed_at: '2026-12-30T10:00:00Z',
    },
  });

  const [opened] = pullRequestEvents(body('opened'));
  assert.equal(opened?.trigger, 'pr.opened');
  assert.equal((opened?.payload.pr as { ref: string }).ref, 'anurag/k8s#7');
  assert.equal(pullRequestEvents(body('reopened'))[0]?.trigger, 'pr.opened');

  const [merged] = pullRequestEvents(body('closed', true));
  assert.equal(merged?.trigger, 'pr.closed');
  assert.equal((merged?.payload.pr as { state: string }).state, 'merged');

  assert.deepEqual(pullRequestEvents(body('synchronized')), []);
  assert.deepEqual(pullRequestEvents({ action: 'opened' }), []);
  assert.throws(
    () => checkDefinition({ trigger: 'commit.pushed', actions: [{ type: 'link_pr' }] }),
    /link_pr only works/,
  );
});
