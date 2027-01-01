import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate as runMigrations } from 'drizzle-orm/node-postgres/migrator';
import { graphql } from 'graphql';
import pg from 'pg';
import { Engine } from '../src/automations/engine.ts';
import type { Ancestry } from '../src/automations/forgejo.ts';
import { liveEvent } from '../src/automations/sources.ts';
import { connect, migrate } from '../src/db.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const HEAD = 'c'.repeat(40);

let env: Awaited<ReturnType<typeof fresh>>;
let engine: Engine;
const ancestors = new Set<string>();

const ancestry: Ancestry = {
  contains: async (repository, head, sha) => ancestors.has(`${repository}:${head}:${sha}`),
  commits: async () => ({ commits: [], truncated: false }),
  rebuilds: async () => true,
};

before(async () => {
  if (!skip) {
    env = await fresh();
    engine = new Engine(env.db, env.pool, env.store, ancestry);
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
    ancestors.clear();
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

const ref = (task: { boardKey: string; number: number }) => `${task.boardKey}-${task.number}`;

const labelled = async (taskId: string) =>
  (await env.store.relations(taskId)).map((relation) => [
    relation.kind,
    relation.direction,
    ref(relation.task),
  ]);

test('blocks reads ref blocks other, and a cycle is refused', { skip }, async () => {
  const base = await add('base');
  const top = await add('top');
  const third = await add('third');

  const related = await env.store.relate(ref(base), 'blocks', ref(top), me);
  assert.equal(related.blocked, false);
  assert.equal((await env.store.task(ref(top)))!.blocked, true);
  assert.deepEqual((await env.store.blockedBy(top.id)).map(ref), [ref(base)]);

  await env.store.relate(ref(top), 'blocks', ref(third), me);
  await assert.rejects(env.store.relate(ref(third), 'blocks', ref(base), me), /already waits/);
  await assert.rejects(env.store.relate(ref(base), 'blocks', ref(base), me), /cannot block itself/);

  assert.deepEqual(await labelled(top.id), [
    ['blocks', 'outward', ref(base)],
    ['blocks', 'inward', ref(third)],
  ]);

  const [event] = await env.store.events(top.id, 1);
  assert.equal(event!.kind, 'relation');
  assert.deepEqual(event!.detail, {
    action: 'add',
    kind: 'blocks',
    other: ref(third),
    direction: 'inward',
  });
});

test('relates is stored once whichever way it is made', { skip }, async () => {
  const first = await add('first');
  const second = await add('second');

  await env.store.relate(ref(second), 'relates', ref(first), me);
  const again = await env.store.relate(ref(first), 'relates', ref(second), me);
  assert.equal(again.id, first.id);

  const { rows } = await env.db.execute<{ count: number }>(
    sql`select count(*)::int as count from tasks_relations where kind = 'relates'`,
  );
  assert.equal(rows[0]!.count, 1);
  assert.deepEqual(await labelled(first.id), [['relates', 'outward', ref(second)]]);
  assert.deepEqual(await labelled(second.id), [['relates', 'outward', ref(first)]]);

  await env.store.unrelate(ref(second), 'relates', ref(first), me);
  assert.deepEqual(await labelled(first.id), []);
});

test('a duplicate of a duplicate is refused', { skip }, async () => {
  const original = await add('original');
  const copy = await add('copy');
  const later = await add('later');

  await env.store.relate(ref(copy), 'duplicates', ref(original), me);
  await assert.rejects(
    env.store.relate(ref(later), 'duplicates', ref(copy), me),
    new RegExp(`${ref(copy)} is itself a duplicate of ${ref(original)}`),
  );
  await env.store.relate(ref(later), 'duplicates', ref(original), me);
  assert.deepEqual(await labelled(original.id), [
    ['duplicates', 'inward', ref(copy)],
    ['duplicates', 'inward', ref(later)],
  ]);
});

test('the default rule cancels a task marked as a duplicate', { skip }, async () => {
  const original = await add('original');
  const copy = await add('copy');
  await engine.tick();

  await env.store.relate(ref(copy), 'duplicates', ref(original), me);
  await engine.tick();
  await engine.tick();

  assert.equal((await env.store.task(ref(copy)))!.status, 'cancelled');
  assert.equal((await env.store.task(ref(original)))!.status, 'todo');
  const [comment] = await env.store.comments(copy.id);
  assert.equal(comment!.body, `Duplicate of ${ref(original)}.`);
  assert.equal(comment!.agent, 'cancel-duplicates');
});

test('a clone copies the fields and relates to the original', { skip }, async () => {
  const epic = await add('epic', { type: 'epic' });
  const original = await add('rotate keys', {
    body: 'every quarter',
    type: 'bug',
    priority: 'high',
    labels: ['security'],
    applications: ['tasks'],
    parent: ref(epic),
    status: 'in_progress',
  });

  const clone = await env.store.cloneTask(ref(original), null, me);
  assert.notEqual(clone.id, original.id);
  assert.equal(clone.title, 'rotate keys');
  assert.equal(clone.body, 'every quarter');
  assert.equal(clone.type, 'bug');
  assert.equal(clone.priority, 'high');
  assert.equal(clone.status, 'todo');
  assert.deepEqual(clone.labels, ['security']);
  assert.deepEqual(clone.applications, ['tasks']);
  assert.equal(clone.parentId, epic.id);
  assert.deepEqual(await labelled(clone.id), [['clones', 'outward', ref(original)]]);
  assert.deepEqual(await labelled(original.id), [['clones', 'inward', ref(clone)]]);
});

test('similar finds near-duplicate titles and leaves unrelated tasks out', { skip }, async () => {
  const masked = await add('graph: router masks subgraph error messages as "Unexpected error"');
  const variant = await add('router masks subgraph errors as Unexpected error');
  const other = await add('graph router shows "Unexpected error" instead of the subgraph message');
  await add('garage: rotate the s3 access keys');
  await add('console: dark mode for the task board');
  await add('console: error messages are unreadable');
  await add('graph: add a new subgraph for garage');
  await add('router: upgrade hive-router');
  const old = await add('graph router masking subgraph error messages');
  await env.db.execute(
    sql`update tasks_tasks set status = 'done', updated_at = now() - interval '60 days' where id = ${old.id}`,
  );

  const hits = await env.store.similar(
    'k8s',
    'graph router masks subgraph error messages as Unexpected error',
  );
  assert.deepEqual(
    new Set(hits.map((hit) => hit.view.id)),
    new Set([masked.id, variant.id, other.id]),
  );
  assert.equal(hits[0]!.view.id, masked.id);

  const schema = executableSchema(resolvers(env.store, env.bus, env.pages));
  await env.store.relate(ref(variant), 'duplicates', ref(masked), me);
  const result = await graphql({
    schema,
    source: `query ($ref: String!) {
      tasksTask(ref: $ref) {
        similar { score task { ref } }
        relations { kind direction label task { ref } }
      }
    }`,
    variableValues: { ref: ref(masked) },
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
  assert.equal(result.errors, undefined);
  const found = result.data!.tasksTask as {
    similar: { task: { ref: string } }[];
    relations: unknown[];
  };
  assert.deepEqual(
    found.similar.map((hit) => hit.task.ref),
    [ref(other)],
  );
  assert.deepEqual(JSON.parse(JSON.stringify(found.relations)), [
    {
      kind: 'DUPLICATES',
      direction: 'INWARD',
      label: 'duplicated by',
      task: { ref: ref(variant) },
    },
  ]);
});

test('cause commit links do not hold back the live check', { skip }, async () => {
  const bug = await add('regression', { applications: ['tasks'], status: 'review' });
  await env.store.addLink(ref(bug), { kind: 'commit', ref: `anurag/k8s@${SHA_A}` }, me);
  const linked = await env.store.addLink(
    ref(bug),
    { kind: 'commit', ref: `anurag/k8s@${SHA_B}`, role: 'cause' },
    me,
  );
  assert.deepEqual((await env.store.links(linked.id)).map((link) => link.role).sort(), [
    'cause',
    'work',
  ]);
  ancestors.add(`anurag/k8s:${HEAD}:${SHA_A}`);

  await engine.ingest([
    liveEvent({ app: 'tasks', heads: [{ repository: 'anurag/k8s', sha: HEAD }] })!,
  ]);
  await engine.tick();
  assert.equal((await env.store.task(ref(bug)))!.status, 'done');
});

test('the migration carries dependencies and their history into relations', { skip }, async () => {
  const url = new URL(process.env.DATABASE_URL!);
  const name = `${url.pathname.slice(1)}_migration`;
  const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query(`drop database if exists ${name}`);
  await admin.query(`create database ${name}`);

  const folder = await mkdtemp(join(tmpdir(), 'tasks-migrations-'));
  const source = new URL('../migrations', import.meta.url).pathname;
  await cp(source, folder, { recursive: true });
  const journal = JSON.parse(await readFile(join(folder, 'meta/_journal.json'), 'utf8'));
  journal.entries = journal.entries.filter(
    (entry: { tag: string }) => entry.tag < '0015_relations',
  );
  await writeFile(join(folder, 'meta/_journal.json'), JSON.stringify(journal));

  url.pathname = `/${name}`;
  const { db, pool } = connect(url.toString());
  try {
    await runMigrations(drizzle(pool), {
      migrationsFolder: folder,
      migrationsTable: 'tasks_migrations',
      migrationsSchema: 'public',
    });
    await db.execute(sql`
      with board as (insert into tasks_boards (key, name) values ('k8s', 'Cluster') returning id),
      made as (
        insert into tasks_tasks (board_id, number, title, rank, created_by)
        select board.id, n, 'task ' || n, 'a' || n, 'anurag' from board, generate_series(1, 2) n
        returning id, number
      )
      insert into tasks_dependencies (task_id, blocked_by_id)
      select a.id, b.id from made a, made b where a.number = 2 and b.number = 1
    `);
    await db.execute(sql`
      insert into tasks_events (task_id, kind, actor, detail)
      select id, 'dependency', 'anurag', '{"action": "add", "blockedBy": "k8s-1"}'::jsonb
      from tasks_tasks where number = 2
    `);

    await migrate(pool);

    const relations = await db.execute<{
      kind: string;
      task: number;
      other: number;
      by: string;
    }>(sql`
      select r.kind, t.number as task, o.number as other, r.created_by as by
      from tasks_relations r
      join tasks_tasks t on t.id = r.task_id
      join tasks_tasks o on o.id = r.other_id
    `);
    assert.deepEqual(relations.rows, [{ kind: 'blocks', task: 2, other: 1, by: 'migration' }]);

    const history = await db.execute<{ kind: string; detail: unknown }>(
      sql`select kind, detail from tasks_events`,
    );
    assert.deepEqual(history.rows, [
      {
        kind: 'relation',
        detail: { action: 'add', kind: 'blocks', other: 'k8s-1', direction: 'outward' },
      },
    ]);
  } finally {
    await pool.end();
    await admin.query(`drop database if exists ${name}`);
    await admin.end();
    await rm(folder, { recursive: true, force: true });
  }
});
