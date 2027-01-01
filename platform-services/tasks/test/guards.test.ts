import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { graphql, GraphQLError } from 'graphql';
import { sql } from 'drizzle-orm';
import { Engine } from '../src/automations/engine.ts';
import type { Ancestry } from '../src/automations/forgejo.ts';
import { Guards } from '../src/automations/guards.ts';
import { Automations } from '../src/automations/repo.ts';
import { liveEvent, pullRequestEvents } from '../src/automations/sources.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const SHA_A = 'a'.repeat(40);
const HEAD = 'c'.repeat(40);

let env: Awaited<ReturnType<typeof fresh>>;
let engine: Engine;
let automations: Automations;
let guards: Guards;
const ancestors = new Set<string>();
let unreachable = false;

const ancestry: Ancestry = {
  commits: async () => ({ commits: [], truncated: false }),
  rebuilds: async () => true,
  contains: async (repository, head, sha) => {
    if (unreachable) {
      throw new Error('forgejo compare: 502');
    }
    return ancestors.has(`${repository}:${head}:${sha}`);
  },
};

before(async () => {
  if (!skip) {
    env = await fresh();
    engine = new Engine(env.db, env.pool, env.store, ancestry);
    guards = new Guards(env.db, env.store, ancestry, 0);
    env.store.setGuard(guards);
    automations = new Automations(env.db, () => guards.invalidate());
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
    ancestors.clear();
    unreachable = false;
    await engine.tick();
  }
});

after(async () => {
  if (!skip) {
    env.store.setGuard(undefined);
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

const workflowError = (pattern: RegExp) => (error: unknown) => {
  assert.ok(error instanceof GraphQLError);
  assert.equal(error.extensions.code, 'WORKFLOW_RULE');
  assert.match(error.message, pattern);
  return true;
};

const live = (heads: { repository: string; sha: string }[], app = 'tasks') =>
  engine.ingest([liveEvent({ app, heads })!]);

const assigned = async (ref: string) =>
  (await env.store.task(ref))!.assignees.map((assignee) => [assignee.kind, assignee.name]);

test('starting an unassigned task assigns whoever moves it', { skip }, async () => {
  const mine = `k8s-${(await add('start me')).number}`;
  await env.store.moveTask(mine, 'in_progress', {}, me);
  assert.deepEqual(await assigned(mine), [['user', 'anurag']]);

  const agents = `k8s-${(await add('agent starts me')).number}`;
  await env.store.moveTask(agents, 'in_progress', {}, { name: 'anurag', agent: 'claude-code' });
  assert.deepEqual(await assigned(agents), [['agent', 'claude-code']]);
});

test('starting a task keeps the assignee it has', { skip }, async () => {
  const ref = `k8s-${(await add('taken')).number}`;
  await env.store.assign(ref, { kind: 'agent', name: 'claude-code' }, me);
  await env.store.moveTask(ref, 'in_progress', {}, me);
  assert.deepEqual(await assigned(ref), [['agent', 'claude-code']]);
});

test('other moves, and moves by automations, assign nobody', { skip }, async () => {
  const ref = `k8s-${(await add('later')).number}`;
  await env.store.moveTask(ref, 'backlog', {}, me);
  assert.deepEqual(await assigned(ref), []);

  await env.store.moveTask(
    ref,
    'in_progress',
    {},
    { name: 'automation', agent: 'some-rule', automation: true },
  );
  assert.equal((await env.store.task(ref))!.status, 'in_progress');
  assert.deepEqual(await assigned(ref), []);
});

test('review needs a work link or a comment, and cause links do not count', { skip }, async () => {
  const task = await add('review me');
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'url', ref: 'https://example.test/x', role: 'cause' }, me);

  await assert.rejects(
    env.store.moveTask(ref, 'review', {}, me),
    workflowError(/^Evidence before REVIEW: Add a link or a comment saying what to review$/),
  );

  await env.store.addComment(ref, 'the fix is in the console', me);
  assert.equal((await env.store.moveTask(ref, 'review', {}, me)).status, 'review');

  const linked = await add('linked');
  const linkedRef = `k8s-${linked.number}`;
  await env.store.addLink(linkedRef, { kind: 'pr', ref: 'anurag/k8s#1' }, me);
  assert.equal((await env.store.moveTask(linkedRef, 'review', {}, me)).status, 'review');
});

test('creating a task straight into a guarded status is checked too', { skip }, async () => {
  await assert.rejects(add('reviewed', { status: 'review' }), workflowError(/Add a link/));

  const started = await add('started', { status: 'in_progress' });
  assert.deepEqual(await assigned(`k8s-${started.number}`), [['user', 'anurag']]);

  const taken = await add('taken', {
    status: 'in_progress',
    assignees: [{ kind: 'agent', name: 'claude-code' }],
  });
  assert.deepEqual(await assigned(`k8s-${taken.number}`), [['agent', 'claude-code']]);
  assert.equal((await add('backlog', { status: 'backlog' })).status, 'backlog');
});

test(
  'done without commits passes; with a commit not yet live it is refused',
  { skip },
  async () => {
    const plain = await add('no commits');
    assert.equal((await env.store.moveTask(`k8s-${plain.number}`, 'done', {}, me)).status, 'done');

    const task = await add('ship it', { applications: ['tasks'] });
    const ref = `k8s-${task.number}`;
    await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
    await live([{ repository: 'anurag/k8s', sha: HEAD }]);
    await engine.tick();

    await assert.rejects(
      env.store.moveTask(ref, 'done', {}, me),
      workflowError(/^DONE only when live: Linked commits are not live yet/),
    );

    ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);
    assert.equal((await env.store.moveTask(ref, 'done', {}, me)).status, 'done');
  },
);

test('a cause commit does not hold a task back from done', { skip }, async () => {
  const task = await add('caused', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}`, role: 'cause' }, me);
  await live([{ repository: 'anurag/k8s', sha: HEAD }]);
  await engine.tick();

  assert.equal((await env.store.moveTask(ref, 'done', {}, me)).status, 'done');
});

test(
  'forgejo being unreachable blocks done, and says an override is possible',
  { skip },
  async () => {
    const task = await add('offline', { applications: ['tasks'] });
    const ref = `k8s-${task.number}`;
    await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
    await live([{ repository: 'anurag/k8s', sha: HEAD }]);
    await engine.tick();

    unreachable = true;
    await assert.rejects(
      env.store.moveTask(ref, 'done', {}, me),
      workflowError(/Forgejo could not be reached.*override/),
    );
  },
);

test('an override moves anyway, and is logged and commented', { skip }, async () => {
  const task = await add('urgent');
  const ref = `k8s-${task.number}`;

  const moved = await env.store.moveTask(
    ref,
    'review',
    {},
    { name: 'anurag', agent: 'claude-code' },
    '  pairing on it now  ',
  );
  assert.equal(moved.status, 'review');

  const [status] = (await env.store.events(task.id, 10)).filter((event) => event.kind === 'status');
  assert.deepEqual(status!.detail, {
    from: 'todo',
    to: 'review',
    override: 'pairing on it now',
    rules: ['Evidence before REVIEW'],
  });
  assert.equal(status!.actor, 'anurag/claude-code');

  const comments = await env.store.comments(task.id);
  assert.deepEqual(
    comments.map((comment) => [comment.body, comment.author, comment.agent]),
    [['Override: pairing on it now', 'anurag', 'claude-code']],
  );

  await env.store.addComment(ref, 'done thinking', me);
  await env.store.moveTask(ref, 'todo', {}, me);
  await env.store.moveTask(ref, 'review', {}, me, 'not needed');
  const latest = (await env.store.events(task.id, 10)).find((event) => event.kind === 'status');
  assert.deepEqual(latest!.detail, { from: 'todo', to: 'review' });
  assert.equal((await env.store.comments(task.id)).length, 2);
});

test('a disabled rule does not apply', { skip }, async () => {
  const rule = (await automations.list('k8s')).find(
    (row) => row.name === 'Assign whoever starts a task',
  )!;
  await automations.update(rule.id, { enabled: false });

  const task = await add('free');
  const ref = `k8s-${task.number}`;
  assert.equal((await env.store.moveTask(ref, 'in_progress', {}, me)).status, 'in_progress');
  assert.deepEqual(await assigned(ref), []);
});

test('every matching rule is listed', { skip }, async () => {
  await automations.create(
    'k8s',
    {
      name: 'No bugs to review on fridays',
      trigger: 'task.transition',
      conditions: {
        mode: 'all',
        rules: [
          { field: 'change.to', op: 'eq', value: 'REVIEW' },
          { field: 'task.type', op: 'eq', value: 'BUG' },
        ],
      },
      actions: [{ type: 'require', message: '{{task.ref}} waits for monday' }],
    },
    me,
  );

  const bug = await add('bug', { type: 'bug' });
  await assert.rejects(
    env.store.moveTask(`k8s-${bug.number}`, 'review', {}, me),
    (error: unknown) => {
      assert.ok(error instanceof GraphQLError);
      assert.equal(
        error.message,
        `Evidence before REVIEW: Add a link or a comment saying what to review; No bugs to review on fridays: k8s-${bug.number} waits for monday`,
      );
      assert.deepEqual(error.extensions.rules, [
        'Evidence before REVIEW',
        'No bugs to review on fridays',
      ]);
      return true;
    },
  );
});

test('require belongs to task.transition rules and nowhere else', { skip }, async () => {
  await assert.rejects(
    automations.create(
      'k8s',
      {
        name: 'Wrong trigger',
        trigger: 'task.status',
        actions: [{ type: 'require', message: 'no' }],
      },
      me,
    ),
    /require only works on the task.transition trigger/,
  );
  await assert.rejects(
    automations.create(
      'k8s',
      {
        name: 'Wrong action',
        trigger: 'task.transition',
        actions: [{ type: 'comment', body: 'hi' }],
      },
      me,
    ),
    /task.transition rules only take require and assign_mover actions/,
  );
  await assert.rejects(
    automations.create(
      'k8s',
      { name: 'No message', trigger: 'task.transition', actions: [{ type: 'require' }] },
      me,
    ),
    /actions\[0\]\.message is required/,
  );
});

test(
  'a renovate task is created in review and closes with its pull request',
  { skip },
  async () => {
    await env.db.execute(sql`update tasks_boards set repo = 'anurag/k8s' where key = 'k8s'`);
    const pull = (action: string, overrides: Record<string, unknown> = {}) =>
      pullRequestEvents({
        action,
        number: 7,
        repository: { full_name: 'anurag/k8s' },
        pull_request: {
          number: 7,
          title: 'chore(deps): update thing to v7',
          body: '',
          html_url: 'https://git.example/anurag/k8s/pulls/7',
          user: { login: 'renovate' },
          head: { ref: 'renovate/thing-7.x' },
          base: { ref: 'main' },
          labels: [],
          merged: false,
          updated_at: '2026-12-30T10:00:07Z',
          ...overrides,
        },
      });

    await engine.ingest(pull('opened'));
    await engine.tick();
    const [task] = (await env.store.list({ board: 'k8s' }, me, 10)).tasks;
    assert.equal(task?.status, 'review');

    await engine.ingest(pull('closed', { merged: true, closed_at: '2026-12-30T11:00:00Z' }));
    await engine.tick();
    assert.equal((await env.store.task(`k8s-${task!.number}`))!.status, 'done');
  },
);

test('done when live still moves review to done', { skip }, async () => {
  const task = await add('ship', { applications: ['tasks'] });
  const ref = `k8s-${task.number}`;
  await env.store.addLink(ref, { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  await env.store.moveTask(ref, 'review', {}, me);
  ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);

  await live([{ repository: 'anurag/k8s', sha: HEAD }]);
  await engine.tick();
  await engine.tick();
  assert.equal((await env.store.task(ref))!.status, 'done');
});

test('a transition rule dry-runs against a task and a status', { skip }, async () => {
  const schema = executableSchema(
    resolvers(env.store, env.bus, env.pages, { automations, engine, guards }),
  );
  const run = (input: Record<string, unknown>) =>
    graphql({
      schema,
      source: `mutation ($input: TasksTestAutomationInput!) { tasksTestAutomation(input: $input) { matched status actions error } }`,
      variableValues: { input },
      contextValue: {
        principal: {
          kind: 'user',
          subject: 'u',
          name: 'anurag',
          issuer: 'kanidm',
          scopes: new Set(['tasks:task:read']),
        },
      },
    });

  const task = await add('dry');
  const ref = `k8s-${task.number}`;
  const rule = (await automations.list('k8s')).find(
    (row) => row.name === 'Evidence before REVIEW',
  )!;
  const id = `tasks:automation:${rule.id}`;

  const blocked = await run({ id, ref, to: 'REVIEW' });
  assert.equal(blocked.errors, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(blocked.data!.tasksTestAutomation)), {
    matched: true,
    status: 'APPLIED',
    actions: [
      {
        type: 'require',
        task: ref,
        outcome: 'planned',
        detail: { message: 'Add a link or a comment saying what to review' },
      },
    ],
    error: null,
  });

  const passes = await run({ id, ref, to: 'IN_PROGRESS' });
  assert.deepEqual(JSON.parse(JSON.stringify(passes.data!.tasksTestAutomation)), {
    matched: false,
    status: 'SKIPPED',
    actions: [],
    error: null,
  });

  const starter = (await automations.list('k8s')).find(
    (row) => row.name === 'Assign whoever starts a task',
  )!;
  const assigns = await run({ id: `tasks:automation:${starter.id}`, ref, to: 'IN_PROGRESS' });
  assert.deepEqual(JSON.parse(JSON.stringify(assigns.data!.tasksTestAutomation)), {
    matched: true,
    status: 'APPLIED',
    actions: [{ type: 'assign_mover', task: ref, outcome: 'planned' }],
    error: null,
  });
  assert.deepEqual(await assigned(ref), []);

  const missing = await run({ id, ref });
  assert.match(String(missing.errors?.[0]?.message), /tested with a task ref and a status/);
  assert.equal((await env.store.task(ref))!.status, 'todo');
});

test('moves over graphql take an override', { skip }, async () => {
  const schema = executableSchema(
    resolvers(env.store, env.bus, env.pages, { automations, engine, guards }),
  );
  const task = await add('graphql');
  const ref = `k8s-${task.number}`;
  const move = (override?: string) =>
    graphql({
      schema,
      source: `mutation ($ref: String!, $override: String) { tasksMoveTask(ref: $ref, status: REVIEW, override: $override) { status } }`,
      variableValues: { ref, override },
      contextValue: {
        principal: {
          kind: 'user',
          subject: 'u',
          name: 'anurag',
          issuer: 'kanidm',
          scopes: new Set(['tasks:task:write']),
        },
      },
    });

  const refused = await move();
  assert.equal(refused.errors?.[0]?.extensions.code, 'WORKFLOW_RULE');
  const moved = await move('hotfix');
  assert.deepEqual(JSON.parse(JSON.stringify(moved.data)), {
    tasksMoveTask: { status: 'REVIEW' },
  });
});

test('the old blocking default becomes the assigning one, once', { skip }, async () => {
  const migration = await readFile(
    new URL('../migrations/0018_assign_starter.sql', import.meta.url),
    'utf8',
  );
  await env.db.execute(sql`update tasks_automations
    set name = 'Assignee before IN_PROGRESS', slug = 'assignee-before-in-progress',
      actions = '[{"type":"require","message":"Assign someone before starting"}]'
    where slug = 'assign-whoever-starts-a-task'`);
  await env.db.execute(sql`update tasks_automation_state
    set key = replace(key, 'assign-whoever-starts-a-task', 'assignee-before-in-progress')`);
  const before = await automations.list('k8s');

  await env.db.execute(sql.raw(migration));
  await new Engine(env.db, env.pool, env.store, ancestry).tick();

  const after = await automations.list('k8s');
  assert.equal(after.length, before.length);
  assert.ok(!after.some((rule) => rule.slug === 'assignee-before-in-progress'));
  assert.deepEqual(after.find((rule) => rule.slug === 'assign-whoever-starts-a-task')!.actions, [
    { type: 'assign_mover' },
  ]);
});
