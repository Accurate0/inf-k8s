import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import type { BoardEvent } from '../src/bus.ts';
import { parseQuery, parseRef } from '../src/store.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const agent = { name: 'anurag', agent: 'claude-code' };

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

test('deleted applications stay on their tasks but cannot be added again', { skip }, async () => {
  const task = await add('one', { applications: ['registry', 'graph'] });
  assert.deepEqual(await env.store.syncApplications(['tasks', 'console', 'graph']), {
    live: 3,
    deleted: 1,
  });

  assert.deepEqual([...(await env.store.deletedApplications(task.applications))], ['registry']);
  const kept = await env.store.updateTask('k8s-1', { applications: ['registry', 'tasks'] }, me);
  assert.deepEqual(kept.applications, ['registry', 'tasks']);
  await assert.rejects(add('two', { applications: ['registry'] }), /"registry" was deleted/);
  assert.deepEqual(
    (await env.store.applications()).map((row) => row.name),
    ['console', 'graph', 'tasks'],
  );
  assert.equal((await env.store.applications(true)).length, 4);

  await env.store.syncApplications(['registry']);
  assert.deepEqual(
    (await env.store.applications()).map((row) => row.name),
    ['registry'],
  );
  await assert.rejects(env.store.syncApplications([]), /at least one application/);
});

test('applications normalise, replace on edit and list their open tasks', { skip }, async () => {
  const first = await add('one', { applications: ['Registry', 'registry', ' graph '] });
  const second = await add('two', { applications: ['registry'] });
  await add('three');

  assert.deepEqual(first.applications, ['registry', 'graph']);
  await assert.rejects(add('bad', { applications: ['not an app'] }), /invalid application/);
  await assert.rejects(add('bad', { applications: ['nope'] }), /unknown application "nope"/);

  const edited = await env.store.updateTask('k8s-1', { applications: ['console'] }, me);
  assert.deepEqual(edited.applications, ['console']);
  const events = await env.store.events(first.id, 1);
  assert.deepEqual(events[0]!.detail, { fields: ['applications'] });

  await env.store.moveTask('k8s-2', 'done', {}, me);
  assert.deepEqual(await env.store.forApplication('registry', false), []);
  assert.deepEqual(
    (await env.store.forApplication('Registry', true)).map((task) => task.id),
    [second.id],
  );
  assert.deepEqual(
    (await env.store.forApplication('console', false)).map((task) => task.title),
    ['one'],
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

  await env.store.moveTask('k8s-1', 'done', {}, me);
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
    [['agent', 'claude-code', 'anurag/claude-code']],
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
  await env.store.updateTask('k8s-1', { title: 'renamed', priority: 'critical' }, agent);
  await env.store.updateTask('k8s-1', { title: 'renamed' }, agent);
  await env.store.moveTask('k8s-1', 'in_progress', {}, agent);
  await env.store.moveTask('k8s-1', 'in_progress', {}, agent);
  await env.store.addComment('k8s-1', 'handing off: rendered, not applied', agent);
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
    'link',
    'link',
  ]);
  assert.deepEqual(events.find((event) => event.kind === 'edited')!.detail, {
    fields: ['title', 'priority'],
  });
  const [comment] = await env.store.comments(task.id);
  assert.deepEqual(
    [comment!.author, comment!.agent, comment!.body],
    ['anurag', 'claude-code', 'handing off: rendered, not applied'],
  );

  assert.deepEqual(
    seen.map((event) => event.kind),
    ['created', 'edited', 'status', 'commented', 'link', 'link'],
  );
  assert.ok(seen.slice(1).every((event) => event.actor === 'anurag/claude-code'));
});

test('listing pages by rank, with a total', { skip }, async () => {
  await add('first');
  await add('second', { priority: 'critical' });
  await add('third', { status: 'backlog' });

  const page = await env.store.list({ board: 'k8s' }, me, 2);
  assert.deepEqual(
    page.tasks.map((task) => task.title),
    ['first', 'second'],
  );
  assert.equal(page.total, 3);
  assert.equal(page.more, true);

  const next = await env.store.list({ board: 'k8s' }, me, 2, env.store.cursor(2));
  assert.deepEqual(
    next.tasks.map((task) => task.title),
    ['third'],
  );

  const todo = await env.store.list({ board: 'k8s', status: ['todo'], search: 'SEC' }, me, 10);
  assert.deepEqual(
    todo.tasks.map((task) => task.title),
    ['second'],
  );
});

test('search matches refs first, and filters by application', { skip }, async () => {
  await add('mentions 3 in the title', { applications: ['console'] });
  await add('second');
  await add('third', { labels: ['infra'], assignees: [{ kind: 'user', name: 'anurag' }] });

  const titles = async (filter: Record<string, unknown>) =>
    (await env.store.list({ board: 'k8s', ...filter }, me, 10)).tasks.map((task) => task.title);

  assert.deepEqual(await titles({ search: '3' }), ['third', 'mentions 3 in the title']);
  assert.deepEqual(await titles({ search: 'K8S-2' }), ['second']);
  assert.deepEqual(await titles({ search: 'other-2' }), []);
  assert.deepEqual(await titles({ application: 'Console' }), ['mentions 3 in the title']);

  const board = (await env.store.board('k8s'))!;
  assert.deepEqual(await env.store.labels(board.id), ['infra']);
  assert.deepEqual(
    (await env.store.boardAssignees(board.id)).map((user) => `${user.kind}:${user.name}`),
    ['user:anurag'],
  );
});

test('listing by status gives each status its own page', { skip }, async () => {
  for (const title of ['a', 'b', 'c']) {
    await add(title);
  }
  await add('mentions 5');
  await add('newest', { status: 'in_progress' });
  await add('manual', { type: 'reference' });

  const capped = await env.store.list({ board: 'k8s' }, me, 2);
  assert.ok(capped.tasks.every((task) => task.status === 'todo'));

  const statuses = ['todo', 'in_progress', 'review'] as const;
  for (const filter of [{ board: 'k8s' }, { board: 'k8s', search: '5' }, { board: 'nope' }]) {
    for (const first of [1, 2, 50]) {
      const pages = await env.store.listByStatus(filter, [...statuses], me, first);
      for (const status of statuses) {
        assert.deepEqual(
          pages.get(status),
          await env.store.list({ ...filter, status: [status] }, me, first),
        );
      }
    }
  }
});

test('moving ranks between neighbours without logging history', { skip }, async () => {
  const titles = async () =>
    (await env.store.list({ board: 'k8s' }, me, 50)).tasks.map((task) => task.title);
  const first = await add('a');
  await add('b');
  await add('c');

  await env.store.moveTask('k8s-3', null, { after: 'k8s-1', before: 'k8s-2' }, me);
  assert.deepEqual(await titles(), ['a', 'c', 'b']);

  await env.store.moveTask('k8s-1', 'review', { after: 'k8s-2' }, me);
  assert.deepEqual(await titles(), ['c', 'b', 'a']);

  await env.store.moveTask('k8s-1', null, { before: 'k8s-3' }, me);
  assert.deepEqual(await titles(), ['a', 'c', 'b']);

  const kinds = (await env.store.events(first.id, 10)).map((event) => event.kind);
  assert.deepEqual(kinds, ['status', 'created']);

  await env.store.createBoard('web', 'Web');
  await env.store.createTask(
    {
      board: 'web',
      title: 'elsewhere',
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
  await assert.rejects(
    env.store.moveTask('k8s-1', null, { after: 'web-1' }, me),
    /on another board/,
  );
});

test('epics parent tasks, and loops are refused', { skip }, async () => {
  const epic = await add('epic', { type: 'epic' });
  const child = await add('child', { parent: 'k8s-1', dueDate: '2027-01-31', estimate: 3 });
  assert.equal(child.parentId, epic.id);
  assert.equal(child.dueDate, '2027-01-31');
  assert.equal(child.estimate, 3);

  await add('grandchild', { parent: 'k8s-2' });
  await assert.rejects(env.store.updateTask('k8s-1', { parent: 'k8s-3' }, me), /sits under/);
  await assert.rejects(env.store.updateTask('k8s-1', { parent: 'k8s-1' }, me), /own parent/);
  await assert.rejects(env.store.updateTask('k8s-2', { dueDate: '2027-02-30' }, me), /due date/);
  await assert.rejects(env.store.updateTask('k8s-2', { estimate: -1 }, me), /estimate/);

  assert.deepEqual(
    (await env.store.children(epic.id)).map((task) => task.title),
    ['child'],
  );
  const epics = await env.store.list({ board: 'k8s', type: ['epic'] }, me, 10);
  assert.deepEqual(
    epics.tasks.map((task) => task.title),
    ['epic'],
  );

  const cleared = await env.store.updateTask(
    'k8s-2',
    { parent: null, dueDate: null, estimate: null },
    me,
  );
  assert.deepEqual([cleared.parentId, cleared.dueDate, cleared.estimate], [null, null, null]);

  const history = (await env.store.events(child.id, 10)).map((event) => [event.kind, event.detail]);
  assert.deepEqual(history.slice(0, 3), [
    ['edited', { fields: ['dueDate', 'estimate'] }],
    ['parent', { from: 'k8s-1', to: null }],
    ['parent', { from: null, to: 'k8s-1' }],
  ]);
});

test('comments belong to their author', { skip }, async () => {
  await add('discussed');
  const task = await env.store.addComment('k8s-1', 'first thought', agent);
  const [comment] = await env.store.comments(task.id);

  await env.store.editComment(comment!.id, 'second thought', me);
  assert.equal((await env.store.comments(task.id))[0]!.body, 'second thought');

  await assert.rejects(env.store.editComment(comment!.id, 'mine now', { name: 'sam' }), /author/);
  await assert.rejects(env.store.addComment('k8s-1', '   ', me), /1-20000/);

  await env.store.deleteComment(comment!.id, me);
  assert.equal((await env.store.comments(task.id)).length, 0);
});

test('board repos qualify bare links', { skip }, async () => {
  await add('linked');
  await assert.rejects(env.store.updateBoard('k8s', { repo: 'not a repo' }), /owner\/name/);
  await env.store.updateBoard('k8s', { repo: 'anurag/k8s' });

  const task = await env.store.addLink('k8s-1', { kind: 'commit', ref: '8a712501' }, me);
  assert.deepEqual(
    (await env.store.links(task.id)).map((link) => [link.ref, link.url]),
    [['anurag/k8s@8a712501', 'https://git.anurag.sh/anurag/k8s/commit/8a712501']],
  );
});

test(
  'full-text search ranks title over body over comment, and snippets the matches',
  { skip },
  async () => {
    const comment = await add('unrelated', { body: 'nothing here' });
    await env.store.addComment(
      comment.boardKey + '-' + comment.number,
      'garage stale handle again',
      me,
    );
    await add('notes', { body: 'the garage pod hit a stale handle on the nfs export' });
    await add('garage stale handle', { status: 'done' });

    const page = await env.store.search('stale handle', {}, me, 10);
    assert.deepEqual(
      page.hits.map((hit) => hit.view.title),
      ['garage stale handle', 'notes', 'unrelated'],
    );
    assert.equal(page.total, 3);

    const [title, body, onComment] = page.hits;
    assert.deepEqual(title!.matches[0]!.field, 'title');
    assert.deepEqual(
      body!.matches.map((match) => match.field),
      ['body'],
    );

    const match = onComment!.matches.find((entry) => entry.field === 'comment')!;
    assert.equal(match.comment?.body, 'garage stale handle again');
    assert.deepEqual(
      match.highlights.map(({ start, length }) => match.snippet.slice(start, start + length)),
      ['stale', 'handle'],
    );

    const phrase = await env.store.search('"stale handle" -nfs', {}, me, 10);
    assert.deepEqual(
      phrase.hits.map((hit) => hit.view.title),
      ['garage stale handle', 'unrelated'],
    );
  },
);

test('search falls back to substrings and similarity, and ranks refs first', { skip }, async () => {
  await add('restart garage-0 when the export goes stale');
  await add('zorblax widget');
  const third = await add('mentions k8s-2 in passing');

  const identifier = await env.store.search('garage-0', {}, me, 10);
  assert.deepEqual(
    identifier.hits.map((hit) => hit.view.title),
    ['restart garage-0 when the export goes stale'],
  );

  const typo = await env.store.search('zorbax widgt', {}, me, 10);
  assert.deepEqual(
    typo.hits.map((hit) => hit.view.title),
    ['zorblax widget'],
  );

  const ref = await env.store.search('k8s-2', {}, me, 10);
  assert.equal(ref.hits[0]!.view.title, 'zorblax widget');
  assert.equal(ref.hits[0]!.matches[0]!.field, 'ref');
  assert.ok(ref.hits.some((hit) => hit.view.id === third.id));

  const filtered = await env.store.search('garage', { status: ['done'] }, me, 10);
  assert.equal(filtered.total, 0);
});

test('search fallbacks honour exclusions and need every word', { skip }, async () => {
  await add('alert on longhorn backups');
  await add('back up kanidm', { body: 'longhorn pvc lacks the backup label' });
  await add('kanidm package');
  await add('handle sigterm in rust services');
  await add('notes for anurag/k8s');

  const excluded = await env.store.search('longhorn -kanidm', {}, me, 10);
  assert.deepEqual(
    excluded.hits.map((hit) => hit.view.title),
    ['alert on longhorn backups'],
  );

  const stray = await env.store.search('garage stale handle', {}, me, 10);
  assert.equal(stray.total, 0);

  const ref = await env.store.search('k8s-1', {}, me, 10);
  assert.deepEqual(
    ref.hits.map((hit) => hit.view.title),
    ['alert on longhorn backups'],
  );
});

test('parseQuery splits alternatives, phrases and exclusions', () => {
  assert.deepEqual(parseQuery('"stale handle" garage -nfs or flannel -"pve 1"'), {
    alternatives: [['stale handle', 'garage'], ['flannel']],
    excluded: ['nfs', 'pve 1'],
  });
  assert.deepEqual(parseQuery('garage-0 k8s-2'), {
    alternatives: [['garage-0', 'k8s-2']],
    excluded: [],
  });
});

test(
  'references stay out of lists, keep their own statuses, and rank up in search',
  { skip },
  async () => {
    const page = await add('flux runbook', {
      type: 'reference',
      body: 'how to suspend flux kustomizations',
    });
    assert.equal(page.status, 'active');
    await add('suspend flux for the upgrade', { body: 'flux' });

    const open = await env.store.list({ board: 'k8s', status: ['todo'] }, me, 10);
    assert.deepEqual(
      open.tasks.map((task) => task.title),
      ['suspend flux for the upgrade'],
    );
    const references = await env.store.list({ board: 'k8s', type: ['reference'] }, me, 10);
    assert.deepEqual(
      references.tasks.map((task) => task.title),
      ['flux runbook'],
    );

    const found = await env.store.search('flux', {}, me, 10);
    assert.equal(found.hits[0]!.view.title, 'flux runbook');

    await assert.rejects(
      env.store.moveTask('k8s-1', 'todo', {}, me),
      /a reference is one of ACTIVE, OUTDATED, OBSOLETE, not TODO/,
    );
    await assert.rejects(
      add('bad', { type: 'reference', status: 'backlog' }),
      /a reference is one of ACTIVE, OUTDATED, OBSOLETE/,
    );
    await assert.rejects(
      env.store.moveTask('k8s-2', 'active', {}, me),
      /a task is one of BACKLOG, TODO, IN_PROGRESS, REVIEW, DONE, CANCELLED, not ACTIVE/,
    );
    assert.equal((await env.store.moveTask('k8s-1', 'outdated', {}, me)).status, 'outdated');
    assert.equal((await env.store.moveTask('k8s-1', 'obsolete', {}, me)).status, 'obsolete');

    await env.store.moveTask('k8s-2', 'done', {}, me);
    const converted = await env.store.updateTask('k8s-2', { type: 'reference' }, me);
    assert.equal(converted.status, 'active');
    const back = await env.store.updateTask('k8s-2', { type: 'bug' }, me);
    assert.equal(back.status, 'todo');
  },
);

test('obsolete references rank below active ones', { skip }, async () => {
  await add('garage stale handle runbook', { type: 'reference', body: 'garage nfs stale handle' });
  await add('garage stale handle notes', { type: 'reference', body: 'garage nfs stale handle' });
  await env.store.moveTask('k8s-1', 'obsolete', {}, me);

  const found = await env.store.search('garage stale handle', {}, me, 10);
  assert.deepEqual(
    found.hits.map((hit) => hit.view.title),
    ['garage stale handle notes', 'garage stale handle runbook'],
  );
});
