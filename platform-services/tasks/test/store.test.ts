import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import type { BoardEvent } from '../src/bus.ts';
import { parseRef } from '../src/store.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const agent = { name: 'anurag', agent: 'claude-k8s' };

let env: Awaited<ReturnType<typeof fresh>>;

before(async () => {
  if (!skip) {
    env = await fresh();
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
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
      priority: 0,
      labels: [],
      assignees: [],
      blockedBy: [],
      ...overrides,
    },
    me,
  );

test('refs parse case-insensitively and reject anything else', () => {
  assert.deepEqual(parseRef('K8S-42'), { board: 'k8s', number: 42 });
  assert.throws(() => parseRef('42'), /invalid task reference/);
  assert.throws(() => parseRef('k8s-'), /invalid task reference/);
});

test('tasks number per board and log their creation', { skip }, async () => {
  const first = await add('one');
  const second = await add('two', { labels: ['Infra', 'infra'] });

  assert.equal(first.number, 1);
  assert.equal(second.number, 2);
  assert.deepEqual(second.labels, ['infra']);

  const events = await env.store.events(first.id, 10);
  assert.deepEqual(
    events.map((event) => [event.kind, event.actor]),
    [['created', 'anurag']],
  );
});

test('boards refuse duplicate and malformed keys', { skip }, async () => {
  await assert.rejects(env.store.createBoard('k8s', 'again'), /already exists/);
  await assert.rejects(env.store.createBoard('K 8', 'bad'), /board key/);
});

test('dependencies block until the blocker closes, and cycles are refused', { skip }, async () => {
  const base = await add('base');
  const top = await add('top', { blockedBy: ['k8s-1'] });
  assert.equal(top.blocked, true);

  await assert.rejects(env.store.addDependency('k8s-1', 'k8s-2', me), /already waits/);
  await assert.rejects(env.store.addDependency('k8s-1', 'k8s-1', me), /cannot block itself/);

  const blocked = await env.store.list({ board: 'k8s', blocked: true }, me, 50);
  assert.deepEqual(
    blocked.tasks.map((task) => task.number),
    [2],
  );

  await env.store.moveTask('k8s-1', 'done', me);
  assert.equal((await env.store.task('k8s-2'))!.blocked, false);
  assert.deepEqual(
    (await env.store.blocking(base.id)).map((task) => task.number),
    [2],
  );

  const removed = await env.store.removeDependency('k8s-2', 'k8s-1', me);
  assert.equal((await env.store.blockedBy(removed.id)).length, 0);
});

test('users and agents are assignees, and mine finds either', { skip }, async () => {
  await add('for me', { assignees: [{ kind: 'user', name: 'anurag' }] });
  await add('for someone else', { assignees: [{ kind: 'user', name: 'sam' }] });
  await add('for the agent');

  const assigned = await env.store.assign('k8s-3', null, agent);
  assert.deepEqual(
    assigned.assignees.map((row) => [row.kind, row.name, row.assignedBy]),
    [['agent', 'claude-k8s', 'anurag/claude-k8s']],
  );

  const mine = await env.store.list({ mine: true }, me, 50);
  assert.deepEqual(
    mine.tasks.map((task) => task.title),
    ['for me'],
  );

  const mineAsAgent = await env.store.list({ mine: true }, agent, 50);
  assert.deepEqual(mineAsAgent.tasks.map((task) => task.title).sort(), ['for me', 'for the agent']);

  const sams = await env.store.list({ assignee: { kind: 'user', name: 'sam' } }, me, 50);
  assert.equal(sams.total, 1);

  const unassigned = await env.store.unassign('k8s-1', { kind: 'user', name: 'anurag' }, me);
  assert.equal(unassigned.assignees.length, 0);
});

test('every change is logged and announced on the board once', { skip }, async () => {
  const seen: BoardEvent[] = [];
  const stop = await env.bus.subscribe('k8s', (event) => seen.push(event));

  const task = await add('logged');
  await env.store.updateTask('k8s-1', { title: 'renamed', priority: 3 }, agent);
  await env.store.updateTask('k8s-1', { title: 'renamed' }, agent);
  await env.store.moveTask('k8s-1', 'in_progress', agent);
  await env.store.moveTask('k8s-1', 'in_progress', agent);
  await env.store.addNote('k8s-1', 'handing off: rendered, not applied', agent);
  const linked = await env.store.addLink(
    'k8s-1',
    { kind: 'pr', ref: 'anurag/k8s#12', url: 'https://git.anurag.sh/anurag/k8s/pulls/12' },
    agent,
  );
  const [link] = await env.store.links(linked.id);
  await env.store.removeLink(link!.id, agent);
  await stop();

  const events = await env.store.events(task.id, 50);
  assert.deepEqual(events.map((event) => event.kind).reverse(), [
    'created',
    'edited',
    'status',
    'note',
    'link',
    'link',
  ]);
  assert.deepEqual(events.find((event) => event.kind === 'edited')!.detail, {
    fields: ['title', 'priority'],
  });
  assert.equal(
    events.find((event) => event.kind === 'note')!.body,
    'handing off: rendered, not applied',
  );

  assert.deepEqual(
    seen.map((event) => event.kind),
    ['created', 'edited', 'status', 'note', 'link', 'link'],
  );
  assert.ok(seen.slice(1).every((event) => event.actor === 'anurag/claude-k8s'));
});

test('listing pages by priority then age, with a total', { skip }, async () => {
  await add('low');
  await add('high', { priority: 5 });
  await add('mid', { priority: 2, status: 'backlog' });

  const page = await env.store.list({ board: 'k8s' }, me, 2);
  assert.deepEqual(
    page.tasks.map((task) => task.title),
    ['high', 'mid'],
  );
  assert.equal(page.total, 3);
  assert.equal(page.more, true);

  const next = await env.store.list({ board: 'k8s' }, me, 2, env.store.cursor(2));
  assert.deepEqual(
    next.tasks.map((task) => task.title),
    ['low'],
  );

  const todo = await env.store.list({ board: 'k8s', status: ['todo'], search: 'HIG' }, me, 10);
  assert.deepEqual(
    todo.tasks.map((task) => task.title),
    ['high'],
  );
});
