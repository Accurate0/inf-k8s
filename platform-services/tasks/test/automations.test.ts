import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import Fastify from 'fastify';
import { graphql } from 'graphql';
import { Engine } from '../src/automations/engine.ts';
import type { Ancestry } from '../src/automations/forgejo.ts';
import { Guards } from '../src/automations/guards.ts';
import { Automations } from '../src/automations/repo.ts';
import { sql } from 'drizzle-orm';
import {
  alertmanagerEvents,
  liveEvent,
  pullRequestEvents,
  pushEvents,
} from '../src/automations/sources.ts';
import { hooks } from '../src/hooks.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const HEAD = 'c'.repeat(40);

let env: Awaited<ReturnType<typeof fresh>>;
let engine: Engine;
let automations: Automations;
let guards: Guards;
const ancestors = new Set<string>();
const configOnly = new Set<string>();

const ancestry: Ancestry = {
  contains: async (repository, head, sha) => ancestors.has(`${repository}:${head}:${sha}`),
  commits: async () => ({ commits: [], truncated: false }),
  rebuilds: async (_repository, _revision, app, sha) => !configOnly.has(`${app}:${sha}`),
};

before(async () => {
  if (!skip) {
    env = await fresh();
    engine = new Engine(env.db, env.pool, env.store, ancestry, {
      commitURL: (repository, sha) => `https://git.example/${repository}/commit/${sha}`,
    });
    guards = new Guards(env.db, env.store, ancestry, 0);
    env.store.setGuard(guards);
    automations = new Automations(env.db, () => guards.invalidate());
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
    ancestors.clear();
    configOnly.clear();
    await engine.tick();
  }
});

after(async () => {
  if (!skip) {
    await env.close();
  }
});

const add = (title: string, overrides: Record<string, unknown> = {}) =>
  env.store.createTask(
    {
      board: 'k8s',
      title,
      body: '',
      status: 'todo',
      priority: 'medium',
      labels: [],
      applications: [],
      assignees: [],
      blockedBy: [],
      type: 'task',
      ...overrides,
    },
    me,
  );

const firing = (startsAt: string, status = 'firing') =>
  alertmanagerEvents({
    alerts: [
      {
        status,
        labels: { alertname: 'TasksDown', severity: 'warning', app: 'tasks' },
        annotations: { summary: 'tasks is down' },
        startsAt,
        endsAt: status === 'resolved' ? '2026-12-30T11:00:00Z' : '',
        fingerprint: 'fp1',
      },
    ],
  });

const alertRules = async () => {
  const key = 'alert:{{alert.labels.alertname}}:{{alert.app}}';
  await automations.create(
    'k8s',
    {
      name: 'Bug from an alert',
      trigger: 'alert.firing',
      key,
      conditions: {
        mode: 'all',
        rules: [{ field: 'alert.labels.severity', op: 'in', value: ['critical', 'warning'] }],
      },
      actions: [
        {
          type: 'create_task',
          title: '{{alert.labels.alertname}} · {{alert.app}}',
          taskType: 'BUG',
          priority: '{{alert.priority}}',
          labels: ['alert'],
          applications: ['{{alert.app}}'],
          duplicateComment: 'Fired again at {{alert.startsAt}}: {{alert.annotations.summary}}',
        },
      ],
    },
    me,
  );
  await automations.create(
    'k8s',
    {
      name: 'Note a resolved alert',
      trigger: 'alert.resolved',
      key,
      conditions: { mode: 'all', rules: [] },
      actions: [{ type: 'comment', body: 'Resolved at {{alert.endsAt}}.' }],
    },
    me,
  );
};

const all = async () => (await env.store.list({ board: 'k8s' }, me, 200)).tasks;

test('every board gets the default rules once', { skip }, async () => {
  const rules = await automations.list('k8s');
  assert.deepEqual(rules.map((rule) => rule.trigger).sort(), [
    'commit.pushed',
    'pr.closed',
    'pr.closed',
    'pr.opened',
    'task.live',
    'task.related',
    'task.transition',
    'task.transition',
    'task.transition',
  ]);

  await automations.delete(rules[0]!.id);
  await engine.tick();
  assert.equal((await automations.list('k8s')).length, 8);
});

test('boards seeded before a default existed get only the new ones', { skip }, async () => {
  const board = await env.store.createBoard('old', 'Old');
  await env.db.execute(
    sql`insert into tasks_automation_state (key, value) values (${`defaults:${board.id}`}, 'true')`,
  );
  await engine.tick();

  const names = (await automations.list('old')).map((rule) => rule.name).sort();
  assert.deepEqual(names, [
    'Assign whoever starts a task',
    'Cancel duplicates',
    'Cancel when a Renovate PR closes',
    'DONE only when live',
    'Done when a Renovate PR merges',
    'Evidence before REVIEW',
    'Task from a Renovate PR',
  ]);
});

const pull = (
  action: string,
  number: number,
  overrides: Record<string, unknown> = {},
  repository = 'anurag/k8s',
) =>
  pullRequestEvents({
    action,
    number,
    repository: { full_name: repository },
    pull_request: {
      number,
      title: `chore(deps): update thing to v${number}`,
      body: 'renovate body',
      html_url: `https://git.example/anurag/k8s/pulls/${number}`,
      user: { login: 'renovate' },
      head: { ref: `renovate/thing-${number}.x` },
      base: { ref: 'main' },
      labels: [{ name: 'renovate/minor' }],
      merged: false,
      updated_at: `2026-12-30T10:00:0${number}Z`,
      ...overrides,
    },
  });

test('renovate pull requests open a task that closes with them', { skip }, async () => {
  await env.db.execute(sql`update tasks_boards set repo = 'anurag/k8s' where key = 'k8s'`);
  await engine.ingest([
    ...pull('opened', 1),
    ...pull('opened', 2),
    ...pull('opened', 3, { head: { ref: 'feature/x' } }),
    ...pull('opened', 4, {}, 'anurag/other'),
  ]);
  await engine.tick();

  const opened = await all();
  assert.deepEqual(opened.map((task) => task.title).sort(), [
    'chore(deps): update thing to v1',
    'chore(deps): update thing to v2',
  ]);
  const first = opened.find((task) => task.title.endsWith('v1'))!;
  assert.equal(first.status, 'review');
  assert.deepEqual(first.labels, ['renovate']);
  assert.equal(first.createdBy, 'automation/task-from-a-renovate-pr');
  assert.deepEqual(
    (await env.store.links(first.id)).map((link) => [link.kind, link.ref, link.url]),
    [['pr', 'anurag/k8s#1', 'https://git.example/anurag/k8s/pulls/1']],
  );

  await engine.ingest([
    ...pull('closed', 1, { merged: true, closed_at: '2026-12-30T11:00:00Z' }),
    ...pull('closed', 2, { closed_at: '2026-12-30T11:00:00Z' }),
  ]);
  await engine.tick();

  const closed = new Map((await all()).map((task) => [task.title, task]));
  assert.equal(closed.get('chore(deps): update thing to v1')!.status, 'done');
  assert.equal(closed.get('chore(deps): update thing to v2')!.status, 'cancelled');
  assert.deepEqual(
    (await env.store.comments(first.id)).map((comment) => comment.body),
    ['Merged [anurag/k8s#1](https://git.example/anurag/k8s/pulls/1).'],
  );

  await engine.ingest(pull('reopened', 2, { updated_at: '2026-12-30T12:00:00Z' }));
  await engine.tick();
  assert.equal((await all()).length, 3);
});

test('pull request events only arrive from boards with that repo', { skip }, async () => {
  await engine.ingest(pull('opened', 5));
  await engine.tick();
  assert.equal((await all()).length, 0);
});

test(
  'an alert for an app that is not in the catalog opens a bug without it',
  { skip },
  async () => {
    await alertRules();
    await env.store.syncApplications(['console']);
    await engine.ingest(firing('2026-12-30T10:00:00Z'));
    await engine.tick();

    const [bug] = await all();
    assert.ok(bug);
    assert.deepEqual(bug.applications, []);
  },
);

test('a firing alert opens one bug, then comments on it', { skip }, async () => {
  await alertRules();
  await engine.ingest(firing('2026-12-30T10:00:00Z'));
  await engine.tick();

  const [bug] = await all();
  assert.ok(bug);
  assert.equal(bug.type, 'bug');
  assert.equal(bug.priority, 'high');
  assert.deepEqual(bug.labels, ['alert']);
  assert.deepEqual(bug.applications, ['tasks']);
  assert.equal(bug.title, 'TasksDown · tasks');
  assert.equal(bug.createdBy, 'automation/bug-from-an-alert');

  assert.equal(await engine.ingest(firing('2026-12-30T10:00:00Z')), 0);
  await engine.ingest(firing('2026-12-30T12:00:00Z'));
  await engine.ingest(firing('2026-12-30T12:00:00Z', 'resolved'));
  await engine.tick();

  assert.equal((await all()).length, 1);
  const comments = await env.store.comments(bug.id);
  assert.deepEqual(
    comments.map((comment) => comment.body),
    ['Fired again at 2026-12-30T12:00:00Z: tasks is down', 'Resolved at 2026-12-30T11:00:00Z.'],
  );

  await env.store.moveTask(`k8s-${bug.number}`, 'done', {}, me);
  await engine.ingest(firing('2026-12-30T13:00:00Z'));
  await engine.tick();
  assert.equal((await all()).length, 2);
});

test('alerts that fail the conditions open nothing', { skip }, async () => {
  await alertRules();
  await engine.ingest(
    alertmanagerEvents({
      alerts: [
        {
          status: 'firing',
          labels: { alertname: 'X', severity: 'info' },
          startsAt: 't',
          fingerprint: 'f',
        },
      ],
    }),
  );
  await engine.tick();
  assert.equal((await all()).length, 0);
});

test('no alert opens a task by default', { skip }, async () => {
  await engine.ingest(firing('2026-12-30T10:00:00Z'));
  await engine.tick();
  assert.equal((await all()).length, 0);
});

test('pushed commits link to the tasks their message names', { skip }, async () => {
  const task = await add('engine');
  await engine.ingest(
    pushEvents({
      ref: 'refs/heads/main',
      repository: { full_name: 'anurag/k8s', default_branch: 'main' },
      commits: [
        { id: SHA_A, message: `tasks: engine for k8s-${task.number} and k8s-999 and other-1` },
      ],
    }),
  );
  await engine.tick();

  const links = await env.store.links(task.id);
  assert.deepEqual(
    links.map((link) => [link.kind, link.ref, link.title]),
    [
      [
        'commit',
        `anurag/k8s@${SHA_A}`,
        `tasks: engine for k8s-${task.number} and k8s-999 and other-1`,
      ],
    ],
  );

  const [rule] = (await automations.list('k8s')).filter((row) => row.trigger === 'commit.pushed');
  const runs = await automations.runs(rule!.id, 10);
  assert.equal(runs.length, 1);
  assert.equal(runs[0]!.status, 'applied');
  assert.deepEqual(runs[0]!.taskIds, [task.id]);
});

const live = (heads: { repository: string; sha: string; image?: string }[], app = 'tasks') =>
  engine.ingest([liveEvent({ app, heads })!]);

test(
  'a task in review goes done once its commits run in every affected app',
  { skip },
  async () => {
    const task = await add('ship it', { applications: ['tasks', 'console'] });
    const ref = `k8s-${task.number}`;
    await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
    await env.store.addLink(ref, { kind: 'commit', ref: `anurag/tasks@${SHA_B}` }, me);
    await env.store.moveTask(ref, 'review', {}, me);
    ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);
    ancestors.add(`anurag/tasks:${HEAD}:${SHA_B}`);

    await live([
      { repository: 'anurag/k8s', sha: HEAD },
      { repository: 'anurag/tasks', sha: HEAD },
    ]);
    await engine.tick();
    assert.equal((await env.store.task(ref))!.status, 'review');

    await live([{ repository: 'anurag/k8s', sha: HEAD }], 'console');
    await engine.tick();

    const done = (await env.store.task(ref))!;
    assert.equal(done.status, 'done');
    const [comment] = await env.store.comments(task.id);
    assert.match(comment!.body, /^Live in (tasks, console|console, tasks): /);
    assert.match(
      comment!.body,
      /\[anurag\/k8s@[0-9a-f]{8}\]\(https:\/\/git\.example\/anurag\/k8s\/commit\/[0-9a-f]{40}\)/,
    );
    assert.equal(comment!.author, 'automation');
    assert.equal(comment!.agent, 'done-when-live');
  },
);

test('a task already live goes done when it later reaches review', { skip }, async () => {
  const task = await add('late review', {
    applications: ['tasks'],
    status: 'in_progress',
    assignees: [{ kind: 'user', name: 'anurag' }],
  });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);

  await live([{ repository: 'anurag/k8s', sha: HEAD }]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'in_progress');

  await env.store.moveTask(ref, 'review', {}, me);
  await engine.tick();
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'done');
});

test('an app-repo commit is live once one image built there has it', { skip }, async () => {
  const task = await add('api only', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/spotify@${SHA_A}` }, me);
  await env.store.moveTask(ref, 'review', {}, me);
  const image = (name: string, sha: string) => ({
    repository: 'anurag/spotify',
    sha,
    image: `registry.anurag.sh/containers/${name}`,
  });

  await live([{ repository: 'anurag/k8s', sha: HEAD }, image('api', SHA_B), image('web', SHA_B)]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'review');

  ancestors.add(`anurag/spotify:${HEAD}:${SHA_A}`);
  await live([{ repository: 'anurag/k8s', sha: HEAD }, image('api', HEAD), image('web', SHA_B)]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'done');
});

test('a config-only commit is live without an image rebuild', { skip }, async () => {
  const task = await add('slo config', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  await env.store.moveTask(ref, 'review', {}, me);
  const heads = (revision: string) => [
    { repository: 'anurag/k8s', sha: revision },
    { repository: 'anurag/k8s', sha: SHA_B, image: 'registry.anurag.sh/containers/tasks' },
  ];
  ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);

  await live(heads(HEAD));
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'review');

  configOnly.add(`tasks:${SHA_A}`);
  await live(heads(SHA_B));
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'review');

  await live([...heads(HEAD), { ...heads(HEAD)[1]!, sha: 'd'.repeat(40) }]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'done');
});

test('a commit in a repository no head covers keeps the task in review', { skip }, async () => {
  const task = await add('two repos', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/other@${SHA_B}` }, me);
  await env.store.moveTask(ref, 'review', {}, me);
  ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);

  await live([{ repository: 'anurag/k8s', sha: HEAD }]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'review');
});

test('a commit not yet running keeps the task in review', { skip }, async () => {
  const task = await add('not yet', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  await env.store.moveTask(ref, 'review', {}, me);

  await live([{ repository: 'anurag/k8s', sha: HEAD }]);
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'review');
});

test('task rules act on the task, and never re-trigger themselves', { skip }, async () => {
  await automations.create(
    'k8s',
    {
      name: 'Review needs claude',
      trigger: 'task.status',
      conditions: { mode: 'all', rules: [{ field: 'change.to', op: 'eq', value: 'REVIEW' }] },
      actions: [
        { type: 'assign', kind: 'AGENT', name: 'claude-code' },
        { type: 'label', add: ['needs-review'] },
        { type: 'move', status: 'TODO' },
      ],
    },
    me,
  );
  await automations.create(
    'k8s',
    {
      name: 'Back to review',
      trigger: 'task.status',
      conditions: { mode: 'all', rules: [{ field: 'change.to', op: 'eq', value: 'TODO' }] },
      actions: [{ type: 'move', status: 'REVIEW' }],
    },
    me,
  );

  const task = await add('ping pong');
  await env.store.addComment(`k8s-${task.number}`, 'ready for a look', me);
  await env.store.moveTask(`k8s-${task.number}`, 'review', {}, me);
  for (let round = 0; round < 15; round += 1) {
    await engine.tick();
  }

  const after = (await env.store.task(`k8s-${task.number}`))!;
  assert.deepEqual(
    after.assignees.map((assignee) => assignee.name),
    ['claude-code'],
  );
  assert.deepEqual(after.labels, ['needs-review']);

  const rules = await automations.list('k8s');
  const loop = rules.find((rule) => rule.name === 'Review needs claude')!;
  const runs = await automations.runs(loop.id, 100);
  assert.ok(runs.filter((run) => run.status === 'applied').length <= 5);
  assert.ok(runs.some((run) => run.error?.includes('hit the limit')));
});

test('a dry run says what would happen and changes nothing', { skip }, async () => {
  await alertRules();
  await engine.ingest(firing('2026-12-30T10:00:00Z'));
  const [event] = await automations.events('alert.firing', 1);
  const [rule] = (await automations.list('k8s')).filter((row) => row.trigger === 'alert.firing');

  const result = await engine.dryRun(
    {
      boardId: rule!.boardId,
      name: rule!.name,
      slug: rule!.slug,
      trigger: 'alert.firing',
      key: rule!.key,
      conditions: rule!.conditions as never,
      actions: rule!.actions as never,
    },
    event!.id,
  );
  assert.equal(result?.matched, true);
  assert.equal(result?.actions[0]?.outcome, 'planned');
  assert.equal((result?.actions[0]?.detail as { title: string }).title, 'TasksDown · tasks');
  assert.equal((await all()).length, 0);
});

test('hooks check credentials, parse sources and dedupe', { skip }, async () => {
  const app = Fastify();
  hooks(
    app,
    { alertmanager: 'am-token', bridge: 'bridge-token', forgejo: 'hook-secret' },
    (events) => engine.ingest(events),
    (names) => env.store.syncApplications(names),
  );
  await app.ready();

  const post = (source: string, payload: unknown, headers: Record<string, string> = {}) =>
    app.inject({
      method: 'POST',
      url: `/v1/hooks/${source}`,
      headers: { 'content-type': 'application/json', ...headers },
      payload: JSON.stringify(payload),
    });

  const alerts = {
    alerts: [
      {
        status: 'firing',
        labels: { alertname: 'A', severity: 'critical' },
        startsAt: 't',
        fingerprint: 'f',
      },
    ],
  };
  assert.equal((await post('alertmanager', alerts)).statusCode, 401);
  assert.equal(
    (await post('alertmanager', alerts, { authorization: 'Bearer wrong' })).statusCode,
    401,
  );
  assert.equal((await post('bridge', {}, { authorization: 'Bearer x' })).statusCode, 401);

  const bridge = { authorization: 'Bearer bridge-token' };
  const synced = await post('bridge', { applications: ['tasks', 'bridge'] }, bridge);
  assert.equal(synced.statusCode, 200);
  assert.deepEqual(synced.json(), { live: 2, deleted: 3 });
  assert.equal((await post('bridge', { applications: [] }, bridge)).statusCode, 400);
  assert.equal((await post('bridge', { applications: ['Not ok'] }, bridge)).statusCode, 400);
  assert.deepEqual(
    (await env.store.applications()).map((row) => row.name),
    ['bridge', 'tasks'],
  );
  assert.equal((await post('nope', {})).statusCode, 404);

  const accepted = await post('alertmanager', alerts, { authorization: 'Bearer am-token' });
  assert.equal(accepted.statusCode, 202);
  assert.deepEqual(accepted.json(), { received: 1, accepted: 1 });
  assert.deepEqual(
    (await post('alertmanager', alerts, { authorization: 'Bearer am-token' })).json(),
    {
      received: 1,
      accepted: 0,
    },
  );

  const push = {
    ref: 'refs/heads/main',
    repository: { full_name: 'anurag/k8s', default_branch: 'main' },
    commits: [{ id: SHA_A, message: 'k8s-1' }],
  };
  const body = JSON.stringify(push);
  const signature = createHmac('sha256', 'hook-secret').update(body).digest('hex');
  assert.equal(
    (await post('forgejo', push, { 'x-forgejo-event': 'push', 'x-forgejo-signature': 'bad' }))
      .statusCode,
    401,
  );
  const pushed = await post('forgejo', push, {
    'x-forgejo-event': 'push',
    'x-forgejo-signature': signature,
  });
  assert.equal(pushed.statusCode, 202);
  assert.deepEqual(pushed.json(), { received: 1, accepted: 1 });

  await app.close();
});

test('rules are managed over graphql with the automation scope', { skip }, async () => {
  const schema = executableSchema(
    resolvers(env.store, env.bus, env.pages, { automations, engine, guards }),
  );
  const run = (source: string, variableValues: Record<string, unknown>, scopes: string[]) =>
    graphql({
      schema,
      source,
      variableValues,
      contextValue: {
        principal: {
          kind: 'user',
          subject: 'u',
          name: 'anurag',
          issuer: 'kanidm',
          scopes: new Set(scopes),
        },
      },
    });

  const create = `mutation ($input: TasksCreateAutomationInput!) {
    tasksCreateAutomation(input: $input) { id name trigger enabled runCount board { key } }
  }`;
  const input = {
    board: 'k8s',
    name: 'Label bugs',
    trigger: 'TASK_CREATED',
    conditions: { mode: 'all', rules: [{ field: 'task.type', op: 'eq', value: 'BUG' }] },
    actions: [{ type: 'label', add: ['triage'] }],
  };

  const denied = await run(create, { input }, ['tasks:task:read', 'tasks:task:write']);
  assert.match(String(denied.errors?.[0]?.message), /missing scope tasks:automation:write/);

  const created = await run(create, { input }, ['tasks:task:read', 'tasks:automation:write']);
  assert.equal(created.errors, undefined);
  const automation = created.data!.tasksCreateAutomation as { id: string; trigger: string };
  assert.equal(automation.trigger, 'TASK_CREATED');

  const bad = await run(
    create,
    { input: { ...input, name: 'Bad', actions: [{ type: 'move', status: 'NOPE' }] } },
    ['tasks:automation:write'],
  );
  assert.match(String(bad.errors?.[0]?.message), /actions\[0\]\.status must be one of/);

  const bug = await add('broken', { type: 'bug' });
  await engine.tick();
  assert.deepEqual((await env.store.task(`k8s-${bug.number}`))!.labels, ['triage']);

  const listed = await run(
    `query { tasksAutomations(board: "k8s") { name runCount runs { status tasks { ref } event { trigger summary } } } tasksAutomationTriggers { trigger fields { path } } }`,
    {},
    ['tasks:task:read'],
  );
  assert.equal(listed.errors, undefined);
  const rule = (
    listed.data!.tasksAutomations as {
      name: string;
      runCount: number;
      runs: { status: string; tasks: { ref: string }[]; event: { trigger: string } }[];
    }[]
  ).find((row) => row.name === 'Label bugs')!;
  assert.equal(rule.runCount, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(rule.runs[0])), {
    status: 'APPLIED',
    tasks: [{ ref: `k8s-${bug.number}` }],
    event: { trigger: 'TASK_CREATED', summary: `k8s-${bug.number} created by anurag` },
  });
  assert.equal((listed.data!.tasksAutomationTriggers as unknown[]).length, 14);

  const [event] = await automations.events('task.created', 1);
  const tested = await run(
    `mutation ($input: TasksTestAutomationInput!) { tasksTestAutomation(input: $input) { matched status actions } }`,
    { input: { id: automation.id, event: `tasks:automation-event:${event!.id}` } },
    ['tasks:task:read'],
  );
  assert.equal(tested.errors, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(tested.data!.tasksTestAutomation)), {
    matched: true,
    status: 'SKIPPED',
    actions: [
      {
        type: 'label',
        task: `k8s-${bug.number}`,
        outcome: 'unchanged',
        detail: { labels: ['triage'] },
      },
    ],
  });

  const removed = await run(
    `mutation ($id: ID!) { tasksDeleteAutomation(id: $id) }`,
    { id: automation.id },
    ['tasks:automation:write'],
  );
  assert.equal(removed.data!.tasksDeleteAutomation, true);
});

test(
  'rules act as the built-in automation user, and disabling it pauses them',
  { skip },
  async () => {
    const [user] = await env.store.users('automation');
    assert.deepEqual(
      [user?.kind, user?.name, user?.displayName],
      ['automation', 'automation', 'Automation'],
    );
    await assert.rejects(
      env.store.updateUser('automation', 'automation', { name: 'robot' }),
      /cannot be renamed/,
    );

    await alertRules();
    await env.store.updateUser('automation', 'automation', { disabled: true });
    await engine.ingest(firing('2026-12-30T10:00:00Z'));
    await engine.tick();
    assert.equal((await all()).length, 0);

    const [rule] = (await automations.list('k8s')).filter((row) => row.trigger === 'alert.firing');
    const [run] = await automations.runs(rule!.id, 1);
    assert.equal(run?.status, 'failed');
    assert.match(String(run?.error), /automation automation is disabled/);

    await env.store.updateUser('automation', 'automation', { disabled: false });
    await engine.ingest(firing('2026-12-30T11:00:00Z'));
    await engine.tick();
    assert.equal((await all()).length, 1);
  },
);

test(
  'rule ids are slugs of their names, unique per board and kept through renames',
  { skip },
  async () => {
    const rules = await automations.list('k8s');
    assert.deepEqual(rules.map((rule) => rule.slug).sort(), [
      'assign-whoever-starts-a-task',
      'cancel-duplicates',
      'cancel-when-a-renovate-pr-closes',
      'done-only-when-live',
      'done-when-a-renovate-pr-merges',
      'done-when-live',
      'evidence-before-review',
      'link-commits-that-mention-a-task',
      'task-from-a-renovate-pr',
    ]);

    const created = await automations.create(
      'k8s',
      {
        name: 'Triage Bugs!',
        trigger: 'task.created',
        actions: [{ type: 'label', add: ['triage'] }],
      },
      me,
    );
    assert.equal(created.slug, 'triage-bugs');
    await assert.rejects(
      automations.create(
        'k8s',
        { name: 'triage bugs', trigger: 'task.created', actions: [{ type: 'label', add: ['x'] }] },
        me,
      ),
      /already exists/,
    );

    const renamed = await automations.update(created.id, { name: 'Label new bugs' });
    assert.equal(renamed.slug, 'triage-bugs');
  },
);
