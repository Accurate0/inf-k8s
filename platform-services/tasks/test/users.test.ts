import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { sql } from 'drizzle-orm';
import { Authenticator } from '../src/auth.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { server } from '../src/server.ts';
import { fetcher, JWKS, keypair, passport } from './helpers.ts';
import { fresh, skip } from './setup.ts';

const READ = 'tasks:task:read';
const WRITE = 'tasks:task:write';
const router = keypair('router-1');

const me = { name: 'anurag' };
const agent = { name: 'anurag', agent: 'claude-code' };

let env: Awaited<ReturnType<typeof fresh>>;
let app: ReturnType<typeof server>;

before(async () => {
  if (skip) {
    return;
  }
  env = await fresh();
  const auth = new Authenticator(
    { audience: 'tasks', jwks: JWKS },
    fetcher({ '/.well-known/passport.jwks': { keys: [router.jwk] } }),
  );
  app = server(executableSchema(resolvers(env.store, env.bus, env.pages)), auth, (principal) =>
    principal.kind === 'user' ? env.store.touchUser(principal.name) : Promise.resolve(),
  );
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
  }
});

after(async () => {
  if (!skip) {
    await app.close();
    await env.close();
  }
});

const graphql = async (
  query: string,
  variables: Record<string, unknown> = {},
  username = 'anurag',
) => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/graphql',
    headers: {
      'x-graph-passport': router.token(
        passport([READ, WRITE], {
          identity: {
            issuer: 'kanidm',
            kind: 'user',
            subject: username,
            username,
            scopes: [READ, WRITE],
          },
        }),
      ),
    },
    payload: { query, variables },
  });
  return response.json();
};

const add = (title: string) =>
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
    },
    me,
  );

test('callers register as users and are listed beside agents', { skip }, async () => {
  const listed = await graphql('{ tasksUsers { kind name lastSeenAt } }', {}, 'casey');
  assert.deepEqual(
    listed.data.tasksUsers.map((user: { kind: string; name: string }) => [user.kind, user.name]),
    [
      ['USER', 'anurag'],
      ['USER', 'casey'],
      ['USER', 'sam'],
      ['AGENT', 'claude-code'],
    ],
  );
  assert.ok(listed.data.tasksUsers[1].lastSeenAt);

  const agents = await graphql('{ tasksUsers(kind: AGENT) { name } }');
  assert.deepEqual(agents.data.tasksUsers, [{ name: 'claude-code' }]);
});

test('only known, enabled users and agents can be assigned or acted as', { skip }, async () => {
  await add('one');
  await add('two');

  await assert.rejects(
    env.store.assign('k8s-1', { kind: 'agent', name: 'claude-k8s' }, me),
    /unknown agent claude-k8s/,
  );
  await assert.rejects(
    env.store.assign('k8s-1', { kind: 'user', name: 'nobody' }, me),
    /unknown user nobody/,
  );
  await assert.rejects(
    env.store.addComment('k8s-1', 'hi', { name: 'anurag', agent: 'ghost' }),
    /unknown agent ghost/,
  );

  await env.store.createAgent('reviewer', 'Review bot', me);
  await env.store.assign('k8s-1', { kind: 'agent', name: 'reviewer' }, me);
  await env.store.updateUser('agent', 'reviewer', { disabled: true });

  await assert.rejects(
    env.store.assign('k8s-2', { kind: 'agent', name: 'reviewer' }, me),
    /reviewer is disabled/,
  );
  await assert.rejects(
    env.store.addComment('k8s-1', 'hi', { name: 'anurag', agent: 'reviewer' }),
    /reviewer is disabled/,
  );

  const enabled = await env.store.users('agent');
  assert.deepEqual(
    enabled.map((user) => user.name),
    ['claude-code'],
  );
});

test('agent names are validated and unique', { skip }, async () => {
  const created = await graphql(
    'mutation { tasksCreateAgent(input: { name: "ci-bot", displayName: "CI" }) { kind name displayName createdBy } }',
  );
  assert.deepEqual(created.data.tasksCreateAgent, {
    kind: 'AGENT',
    name: 'ci-bot',
    displayName: 'CI',
    createdBy: 'anurag',
  });

  await assert.rejects(env.store.createAgent('ci-bot', null, me), /already exists/);
  await assert.rejects(env.store.createAgent('Bad Name', null, me), /invalid agent name/);
  await assert.rejects(env.store.createAgent('a/b', null, me), /invalid agent name/);
  await assert.rejects(env.store.updateUser('user', 'anurag', { name: 'x' }), /cannot be renamed/);
  await assert.rejects(env.store.updateUser('user', 'anurag', { disabled: true }), /only agents/);
});

test('renaming an agent carries its assignments and history', { skip }, async () => {
  await env.store.createTask(
    {
      board: 'k8s',
      title: 'by the agent',
      body: '',
      status: 'todo',
      priority: 'medium',
      labels: [],
      applications: [],
      assignees: [{ kind: 'agent', name: 'claude-code' }],
      blockedBy: [],
      type: 'task',
    },
    agent,
  );
  await env.store.addComment('k8s-1', 'working on it', agent);

  const renamed = await env.store.updateUser('agent', 'claude-code', { name: 'claude' });
  assert.equal(renamed.name, 'claude');

  const task = (await env.store.task('k8s-1'))!;
  assert.equal(task.createdBy, 'anurag/claude');
  assert.deepEqual(
    task.assignees.map((row) => [row.kind, row.name, row.assignedBy]),
    [['agent', 'claude', 'anurag/claude']],
  );

  const [comment] = await env.store.comments(task.id);
  assert.equal(comment!.agent, 'claude');

  const events = await env.store.events(task.id, 50);
  assert.ok(events.every((event) => event.actor === 'anurag/claude'));
  const assigned = events.find((event) => event.kind === 'assigned')!;
  assert.deepEqual(assigned.detail, { kind: 'agent', name: 'claude' });
});

test('the migration folds claude-k8s into claude-code', { skip }, async () => {
  await env.db.execute(
    sql`insert into tasks_users (kind, name, created_by) values ('agent', 'claude-k8s', 'test')`,
  );
  const both = { name: 'anurag', agent: 'claude-k8s' };
  await env.store.createTask(
    {
      board: 'k8s',
      title: 'both',
      body: '',
      status: 'todo',
      priority: 'medium',
      labels: [],
      applications: [],
      assignees: [
        { kind: 'agent', name: 'claude-k8s' },
        { kind: 'agent', name: 'claude-code' },
      ],
      blockedBy: [],
      type: 'task',
    },
    both,
  );
  await add('old only');
  await env.store.assign('k8s-2', null, both);
  await env.store.addComment('k8s-2', 'old name', both);

  const migration = await readFile(
    new URL('../migrations/0003_users.sql', import.meta.url),
    'utf8',
  );
  const renames = migration
    .split('--> statement-breakpoint')
    .filter((statement) => /claude-k8s/.test(statement) && !/CREATE TABLE/.test(statement));
  for (const statement of renames) {
    await env.db.execute(sql.raw(statement));
  }
  await env.db.execute(sql`delete from tasks_users where name = 'claude-k8s'`);

  const first = (await env.store.task('k8s-1'))!;
  assert.equal(first.createdBy, 'anurag/claude-code');
  assert.deepEqual(
    first.assignees.map((row) => row.name),
    ['claude-code'],
  );

  const second = (await env.store.task('k8s-2'))!;
  assert.deepEqual(
    second.assignees.map((row) => [row.name, row.assignedBy]),
    [['claude-code', 'anurag/claude-code']],
  );
  const [comment] = await env.store.comments(second.id);
  assert.equal(comment!.agent, 'claude-code');

  const { rows } = await env.db.execute<{ count: number }>(sql`
    select count(*)::int as count from tasks_events
    where actor like '%claude-k8s%' or detail->>'name' = 'claude-k8s'
  `);
  assert.equal(rows[0]?.count, 0);
});
