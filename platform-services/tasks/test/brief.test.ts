import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { sql } from 'drizzle-orm';
import { graphql } from 'graphql';
import {
  briefOf,
  cut,
  MAX_BRIEF_COMMENTS,
  MAX_PAGE_BODIES,
  MAX_PARENT_BODY,
  shares,
} from '../src/brief.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const SHA = 'a'.repeat(40);

let env: Awaited<ReturnType<typeof fresh>>;

before(async () => {
  if (!skip) {
    env = await fresh();
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
    await env.pages.createSpace('k8s', 'Cluster', 'k8s');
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

const document = (title: string, overrides: Record<string, unknown> = {}) =>
  env.pages.createPage(
    { space: 'k8s', title, body: '', labels: [], applications: [], ...overrides },
    me,
  );

const ref = (task: { boardKey: string; number: number }) => `${task.boardKey}-${task.number}`;

const ask = async (taskRef: string) => {
  const result = await graphql({
    schema: executableSchema(resolvers(env.store, env.bus, env.pages)),
    source: `query ($ref: String!) {
      tasksBrief(ref: $ref) {
        notes
        parentBody
        comments { body }
        task { ref parent { ref } }
        applications {
          name
          deleted
          page { path }
          pageBody
          releases(first: 3) { name }
          fluxApp { name }
        }
        finished { task { ref links { kind role ref } } }
      }
    }`,
    variableValues: { ref: taskRef },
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
  return JSON.parse(JSON.stringify(result.data!.tasksBrief));
};

test('cut keeps short text, prefers a line break and never splits a character', () => {
  assert.equal(cut('short', 10), 'short');
  assert.equal(cut('first line\nsecond line', 15), 'first line');
  assert.equal(cut('a\nbbbbbbbbbbbb', 10), 'a\nbbbbbbbb');
  assert.equal(cut('abc😀', 4), 'abc');
});

test('shares give what short pages leave over to the long ones', () => {
  assert.deepEqual(shares([10, 20], 100), [10, 20]);
  assert.deepEqual(shares([200, 10, 300], 100), [45, 10, 45]);
  assert.deepEqual(shares([], 100), []);
});

test('a task with no apps or parent gives a brief with nothing to note', { skip }, async () => {
  const alone = await add('write the runbook');

  assert.deepEqual(await ask(ref(alone)), {
    notes: [],
    parentBody: null,
    comments: [],
    task: { ref: ref(alone), parent: null },
    applications: [],
    finished: [],
  });
  assert.equal(await ask('k8s-999'), null);
});

test('a brief gathers the parent, each app and finished work', { skip }, async () => {
  const epic = await add('board features', { type: 'epic', body: 'why we do this' });
  const old = await add('graph router masks subgraph error messages', { status: 'done' });
  await env.store.addLink(ref(old), { kind: 'commit', ref: `anurag/k8s@${SHA}` }, me);
  await env.db.execute(
    sql`update tasks_tasks set updated_at = now() - interval '200 days' where id = ${old.id}`,
  );
  await add('graph router masks subgraph error message');
  await add('graph router masks subgraph error messages again', { status: 'cancelled' });
  const related = await add('graph router masks subgraph error messages twice', {
    status: 'done',
  });

  await document('tasks', { body: 'tasks page', applications: ['tasks'] });
  const both = await document('runbook', { body: 'shared', applications: ['console', 'graph'] });
  await document('a memory', { labels: ['memory'], applications: ['registry'] });
  await document('a release', { labels: ['release'], applications: ['registry'] });

  const task = await add('graph router masks subgraph error messages for agents', {
    parent: ref(epic),
    applications: ['tasks', 'console', 'graph', 'registry'],
  });
  await env.store.relate(ref(task), 'relates', ref(related), me);
  await env.store.syncApplications(['tasks', 'console', 'graph']);

  const brief = await ask(ref(task));
  assert.equal(brief.parentBody, 'why we do this');
  assert.equal(brief.task.parent.ref, ref(epic));

  const apps = new Map<string, any>(brief.applications.map((app: any) => [app.name, app]));
  assert.equal(apps.get('tasks').pageBody, 'tasks page');
  assert.deepEqual(apps.get('tasks').fluxApp, { name: 'tasks' });
  assert.equal(apps.get('console').page.path, `k8s/${both.slug}`);
  assert.equal(apps.get('graph').page.path, `k8s/${both.slug}`);
  assert.deepEqual([apps.get('console').pageBody, apps.get('graph').pageBody].filter(Boolean), [
    'shared',
  ]);
  assert.equal(apps.get('registry').page, null);
  assert.equal(apps.get('registry').deleted, true);
  assert.equal(apps.get('registry').fluxApp, null);
  assert.ok(
    brief.notes.some((note: string) => note.includes('No component page found for registry')),
  );
  assert.ok(brief.notes.some((note: string) => note.includes('same page as')));

  assert.deepEqual(brief.finished, [
    {
      task: {
        ref: ref(old),
        links: [{ kind: 'COMMIT', role: 'WORK', ref: `anurag/k8s@${SHA}` }],
      },
    },
  ]);
});

test('the component page is the one named after the app, unless obsolete', { skip }, async () => {
  const board = (await env.store.board('k8s'))!;
  await document('how to restart things', { applications: ['tasks'] });
  assert.equal((await env.pages.componentPage(board.id, 'tasks'))!.slug, 'how-to-restart-things');

  await document('tasks', { applications: ['tasks', 'console'] });
  assert.equal((await env.pages.componentPage(board.id, 'tasks'))!.slug, 'tasks');

  await env.pages.setStatus('k8s/tasks', 'obsolete', me);
  assert.equal((await env.pages.componentPage(board.id, 'tasks'))!.slug, 'how-to-restart-things');
  assert.equal(await env.pages.componentPage(board.id, 'registry'), undefined);
});

test('long text is cut and every cut is noted', { skip }, async () => {
  const epic = await add('epic', { type: 'epic', body: 'p'.repeat(MAX_PARENT_BODY + 1) });
  await document('tasks', { body: 't'.repeat(MAX_PAGE_BODIES), applications: ['tasks'] });
  await document('console', { body: 'short', applications: ['console'] });
  const task = await add('long one', {
    parent: ref(epic),
    applications: ['tasks', 'console'],
  });
  for (let index = 0; index < MAX_BRIEF_COMMENTS + 2; index += 1) {
    await env.store.addComment(ref(task), `comment ${index}`, me);
  }

  const brief = await briefOf(env.store, env.pages, (await env.store.task(ref(task)))!);
  assert.equal(brief.parentBody!.length, MAX_PARENT_BODY);
  assert.equal(brief.comments.length, MAX_BRIEF_COMMENTS);
  assert.equal(brief.comments[0]!.body, 'comment 2');
  assert.equal(brief.comments.at(-1)!.body, `comment ${MAX_BRIEF_COMMENTS + 1}`);

  const bodies = new Map(brief.applications.map((app) => [app.name, app.pageBody!]));
  assert.equal(bodies.get('console'), 'short');
  assert.equal(bodies.get('tasks')!.length, MAX_PAGE_BODIES - 'short'.length);

  assert.equal(brief.notes.length, 3);
  assert.match(brief.notes[0]!, /parent k8s-\d+ is cut at 4000 of 4001/);
  assert.match(brief.notes[1]!, /^2 earlier comments/);
  assert.match(brief.notes[2]!, /^Page k8s\/tasks is cut/);
});
