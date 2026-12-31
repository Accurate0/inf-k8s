import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { graphql } from 'graphql';
import { Engine } from '../src/automations/engine.ts';
import {
  type Ancestry,
  type CommitRange,
  ForgejoAncestry,
  MAX_RANGE,
} from '../src/automations/forgejo.ts';
import { Guards } from '../src/automations/guards.ts';
import { Automations } from '../src/automations/repo.ts';
import { liveEvent } from '../src/automations/sources.ts';
import { Releases } from '../src/releases.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { automationEvents, automationState, releases as releaseRows } from '../src/tables.ts';
import { fetcher } from './helpers.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const OLD = '1'.repeat(40);
const NEW = '2'.repeat(40);
const NEWER = '3'.repeat(40);
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const SHA_C = 'c'.repeat(40);
const TASKS_OLD = '4'.repeat(40);
const TASKS_NEW = '5'.repeat(40);

let env: Awaited<ReturnType<typeof fresh>>;
let engine: Engine;
let releases: Releases;
let automations: Automations;
let failing = 0;
const ranges = new Map<string, CommitRange>();

const ancestry: Ancestry = {
  contains: async () => false,
  commits: async (repository, base, head) => {
    if (failing > 0) {
      failing -= 1;
      throw new Error('forgejo compare: 502');
    }
    return ranges.get(`${repository}:${base}:${head}`) ?? { commits: [], truncated: false };
  },
};

const commit = (sha: string, title: string) => ({
  sha,
  title,
  author: 'Anurag Singh',
  date: '2027-01-01T10:00:00Z',
});

before(async () => {
  if (!skip) {
    env = await fresh();
    const commitURL = (repository: string, sha: string) =>
      `https://git.example/${repository}/commit/${sha}`;
    releases = new Releases(env.db, env.store, env.pages, ancestry, { commitURL });
    engine = new Engine(env.db, env.pool, env.store, ancestry, { commitURL, releases });
    automations = new Automations(env.db);
  }
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
    await env.pages.createSpace('k8s', 'Cluster', 'k8s');
    ranges.clear();
    failing = 0;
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
      status: 'review',
      priority: 'medium',
      labels: [],
      applications: ['tasks'],
      assignees: [],
      blockedBy: [],
      type: 'task',
      ...overrides,
    },
    me,
  );

const deploy = async (heads: { repository: string; sha: string }[], app = 'tasks') => {
  await engine.ingest([liveEvent({ app, heads })!]);
  await engine.tick();
};

const all = () => releases.list(null, 100).then((page) => page.releases);

test('the first deploy of an app starts its history with heads only', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);

  const [release, ...rest] = await all();
  assert.equal(rest.length, 0);
  assert.match(release!.name, /^tasks \d{4}\.\d{2}\.\d{2}-1$/);
  assert.equal(release!.number, 1);
  assert.equal(release!.previousHeads, null);
  assert.deepEqual(release!.heads, [{ repository: 'anurag/k8s', sha: OLD }]);
  assert.deepEqual(await releases.commitsOf(release!.id), []);
  assert.deepEqual(await releases.tasksOf(release!.id), []);
});

test(
  'a new deploy lists the range and the tasks whose work commits shipped',
  { skip },
  async () => {
    await deploy([
      { repository: 'anurag/k8s', sha: OLD },
      { repository: 'anurag/tasks', sha: TASKS_OLD },
    ]);
    ranges.set(`anurag/k8s:${OLD}:${NEW}`, {
      commits: [commit(NEW, 'tasks: releases (k8s-1)'), commit(SHA_A, 'tasks: groundwork')],
      truncated: false,
    });
    ranges.set(`anurag/tasks:${TASKS_OLD}:${TASKS_NEW}`, {
      commits: [commit(TASKS_NEW, 'fix the build')],
      truncated: true,
    });

    const shipped = await add('ship releases', { type: 'story' });
    const bug = await add('broken notes', { type: 'bug' });
    const cause = await add('caused by a commit');
    const cancelled = await add('dropped', { status: 'cancelled' });
    const elsewhere = await add('other app', { applications: ['console'] });
    const outside = await add('not deployed yet');
    await env.store.addLink(
      `k8s-${shipped.number}`,
      { kind: 'commit', ref: `anurag/k8s@${SHA_A.slice(0, 8)}` },
      me,
    );
    await env.store.addLink(
      `k8s-${bug.number}`,
      { kind: 'commit', ref: `anurag/tasks@${TASKS_NEW}` },
      me,
    );
    await env.store.addLink(
      `k8s-${cause.number}`,
      { kind: 'commit', ref: `anurag/k8s@${SHA_A}`, role: 'cause' },
      me,
    );
    await env.store.addLink(
      `k8s-${cancelled.number}`,
      { kind: 'commit', ref: `anurag/k8s@${SHA_A}` },
      me,
    );
    await env.store.addLink(
      `k8s-${elsewhere.number}`,
      { kind: 'commit', ref: `anurag/k8s@${SHA_A}` },
      me,
    );
    await env.store.addLink(
      `k8s-${outside.number}`,
      { kind: 'commit', ref: `anurag/k8s@${SHA_C}` },
      me,
    );

    await deploy([
      { repository: 'anurag/k8s', sha: NEW },
      { repository: 'anurag/tasks', sha: TASKS_NEW },
    ]);

    const [latest, first] = await all();
    assert.ok(first);
    assert.match(latest!.name, /^tasks \d{4}\.\d{2}\.\d{2}-2$/);
    assert.equal(latest!.truncated, true);
    assert.deepEqual(latest!.previousHeads, [
      { repository: 'anurag/k8s', sha: OLD },
      { repository: 'anurag/tasks', sha: TASKS_OLD },
    ]);

    const commits = await releases.commitsOf(latest!.id);
    assert.deepEqual(
      commits.map((row) => `${row.repository}@${row.sha.slice(0, 1)}`),
      ['anurag/k8s@2', 'anurag/k8s@a', 'anurag/tasks@5'],
    );
    assert.equal(commits[0]!.title, 'tasks: releases (k8s-1)');

    const tasks = await releases.tasksOf(latest!.id);
    assert.deepEqual(
      tasks.map((view) => view.id),
      [shipped.id, bug.id],
    );
    assert.deepEqual(
      (await releases.forTask(shipped.id)).map((row) => row.id),
      [latest!.id],
    );
  },
);

test('replayed heads make no second release', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);
  assert.equal((await all()).length, 2);

  assert.equal(await releases.record('tasks', [{ repository: 'anurag/k8s', sha: NEW }]), undefined);
  await engine.ingest([
    {
      ...liveEvent({ app: 'tasks', heads: [{ repository: 'anurag/k8s', sha: OLD }] })!,
      dedupeKey: 'again',
    },
  ]);
  await engine.tick();
  assert.equal((await all()).length, 2);
});

test('a task ships once per app', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  const task = await add('ship it', { applications: ['tasks', 'console'] });
  await env.store.addLink(`k8s-${task.number}`, { kind: 'commit', ref: `anurag/k8s@${NEW}` }, me);

  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);
  ranges.set(`anurag/k8s:${NEW}:${NEWER}`, {
    commits: [commit(NEWER, 'more'), commit(NEW, 'again')],
    truncated: false,
  });
  await deploy([{ repository: 'anurag/k8s', sha: NEWER }]);
  await deploy([{ repository: 'anurag/k8s', sha: NEW }], 'console');

  const [third, second] = await releases.list('tasks', 10).then((page) => page.releases);
  assert.deepEqual(
    (await releases.tasksOf(second!.id)).map((view) => view.id),
    [task.id],
  );
  assert.deepEqual(await releases.tasksOf(third!.id), []);

  const [console] = await releases.list('console', 10).then((page) => page.releases);
  assert.deepEqual(
    (await releases.tasksOf(console!.id)).map((view) => view.id),
    [task.id],
  );
  assert.equal((await releases.forTask(task.id)).length, 2);
});

test('release notes are a page under the app under k8s/releases', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  ranges.set(`anurag/k8s:${OLD}:${NEW}`, {
    commits: [commit(NEW, 'tasks: release notes')],
    truncated: false,
  });
  const story = await add('write notes', { type: 'story' });
  const upgrade = await add('bump node', { type: 'upgrade' });
  await env.store.addLink(`k8s-${story.number}`, { kind: 'commit', ref: `anurag/k8s@${NEW}` }, me);
  await env.store.addLink(
    `k8s-${upgrade.number}`,
    { kind: 'commit', ref: `anurag/k8s@${NEW}` },
    me,
  );
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);

  const root = await env.pages.page('k8s/releases');
  assert.equal(root!.title, 'Releases');
  assert.equal(root!.parentId, null);
  const appPage = await env.pages.page('k8s/releases-tasks');
  assert.equal(appPage!.title, 'tasks releases');
  assert.equal(appPage!.parentId, root!.id);
  assert.deepEqual(appPage!.applications, ['tasks']);

  const [latest, first] = await all();
  const notes = await env.pages.pageById(latest!.pageId!);
  assert.equal(notes!.title, latest!.name);
  assert.equal(notes!.parentId, appPage!.id);
  assert.equal(notes!.createdBy, 'automation/releases');
  assert.match(notes!.slug, /^tasks-\d{4}-\d{2}-\d{2}-2$/);
  assert.match(notes!.body, /\[tasks in the console\]\(https:\/\/ortzi\.cloud\/apps\/tasks\)/);
  assert.match(
    notes!.body,
    /- \[anurag\/k8s@22222222\]\(https:\/\/git\.example\/anurag\/k8s\/commit\/2{40}\) \(from \[11111111\]/,
  );
  assert.match(notes!.body, new RegExp(`### Stories & tasks\n\n- k8s-${story.number} write notes`));
  assert.match(notes!.body, new RegExp(`### Upgrades\n\n- k8s-${upgrade.number} bump node`));
  assert.match(
    notes!.body,
    /## Commits\n\n- \[22222222\]\([^)]+\) tasks: release notes · Anurag Singh/,
  );
  assert.deepEqual(
    (await env.pages.tasksOf(notes!.id)).map((view) => view.id).sort(),
    [story.id, upgrade.id].sort(),
  );

  const firstNotes = await env.pages.pageById(first!.pageId!);
  assert.match(firstNotes!.body, /No task shipped in this deploy\./);
  assert.match(firstNotes!.body, /\(first deploy\)/);
  assert.equal((await env.pages.children(appPage!.id)).length, 2);
});

test('a release without a pages space still records', { skip }, async () => {
  await env.db.execute(sql`delete from tasks_spaces`);
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  const [release] = await all();
  assert.ok(release);
  assert.equal(release.pageId, null);
});

const liveEvents = () =>
  env.db
    .select()
    .from(automationEvents)
    .where(eq(automationEvents.trigger, 'app.live'))
    .orderBy(automationEvents.id);

const appState = async () =>
  (await env.db.select().from(automationState).where(eq(automationState.key, 'app:tasks')))[0]
    ?.value;

test('a forgejo failure retries the deploy without a partial release', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  ranges.set(`anurag/k8s:${OLD}:${NEW}`, { commits: [commit(NEW, 'retry')], truncated: false });
  failing = 2;
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);

  const [, event] = await liveEvents();
  assert.equal(event!.attempts, 3);
  assert.ok(event!.processedAt);
  assert.equal(event!.error, null);

  const [latest, first] = await all();
  assert.ok(first);
  assert.equal((await releases.commitsOf(latest!.id)).length, 1);
  assert.deepEqual(await appState(), [{ repository: 'anurag/k8s', sha: NEW }]);
});

test('a deploy forgejo never answers for folds into the next release', { skip }, async () => {
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  failing = 100;
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);

  const [, event] = await liveEvents();
  assert.equal(event!.attempts, 5);
  assert.match(event!.error!, /forgejo compare: 502/);
  assert.equal((await all()).length, 1);
  assert.deepEqual(await appState(), [{ repository: 'anurag/k8s', sha: OLD }]);

  failing = 0;
  ranges.set(`anurag/k8s:${OLD}:${NEWER}`, {
    commits: [commit(NEWER, 'later'), commit(NEW, 'missed')],
    truncated: false,
  });
  await deploy([{ repository: 'anurag/k8s', sha: NEWER }]);
  const [latest] = await all();
  assert.deepEqual(latest!.previousHeads, [{ repository: 'anurag/k8s', sha: OLD }]);
  assert.equal((await releases.commitsOf(latest!.id)).length, 2);
});

test('a release is an automation event', { skip }, async () => {
  const task = await add('ship it');
  await env.store.addLink(`k8s-${task.number}`, { kind: 'commit', ref: `anurag/k8s@${OLD}` }, me);
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);

  const [release] = await all();
  const [event] = await env.db
    .select()
    .from(automationEvents)
    .where(eq(automationEvents.trigger, 'release.created'));
  assert.equal(event!.dedupeKey, `release:${release!.id}`);
  assert.ok(event!.processedAt);
  const payload = event!.payload.release as Record<string, unknown>;
  assert.equal(payload.app, 'tasks');
  assert.equal(payload.name, release!.name);
  assert.deepEqual(payload.tasks, [`k8s-${task.number}`]);
  assert.equal(payload.url, `https://ortzi.cloud/releases/${release!.id}`);
  assert.match(String(payload.page), /^k8s\/tasks-\d{4}-\d{2}-\d{2}-1$/);

  await automations.create(
    'k8s',
    {
      name: 'Comment on release',
      trigger: 'release.created',
      conditions: { mode: 'all', rules: [] },
      actions: [{ type: 'comment', body: 'Released in {{release.name}}' }],
    },
    me,
  );
  ranges.set(`anurag/k8s:${OLD}:${NEW}`, { commits: [commit(NEW, 'next')], truncated: false });
  const next = await add('next one');
  await env.store.addLink(`k8s-${next.number}`, { kind: 'commit', ref: `anurag/k8s@${NEW}` }, me);
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);
  await engine.tick();
  const [comment] = await env.store.comments(next.id);
  assert.match(comment!.body, /^Released in tasks \d{4}\.\d{2}\.\d{2}-2$/);
  assert.deepEqual(await env.store.comments(task.id), []);
});

test('releases are read over graphql', { skip }, async () => {
  const task = await add('ship it', { applications: ['tasks', 'console'] });
  await env.store.addLink(`k8s-${task.number}`, { kind: 'commit', ref: `anurag/k8s@${NEW}` }, me);
  await deploy([{ repository: 'anurag/k8s', sha: OLD }]);
  ranges.set(`anurag/k8s:${OLD}:${NEW}`, { commits: [commit(NEW, 'ship')], truncated: false });
  await deploy([{ repository: 'anurag/k8s', sha: NEW }]);
  await deploy([{ repository: 'anurag/k8s', sha: NEW }], 'console');

  const schema = executableSchema(
    resolvers(env.store, env.bus, env.pages, {
      automations,
      engine,
      guards: new Guards(env.db, env.store, ancestry, 0),
      releases,
    }),
  );
  const run = (
    source: string,
    variableValues: Record<string, unknown> = {},
    scopes = ['tasks:task:read'],
  ) =>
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
    }).then((result) => JSON.parse(JSON.stringify(result)));

  const listed = await run(`{
    tasksReleases(first: 10) { totalCount edges { node { id name app { name } taskCount commitCount } } }
    tasks: tasksReleases(app: "tasks", first: 1) { totalCount pageInfo { hasNextPage endCursor } edges { node { name } } }
  }`);
  assert.equal(listed.errors, undefined);
  const data = listed.data as any;
  assert.equal(data.tasksReleases.totalCount, 3);
  assert.equal(data.tasks.totalCount, 2);
  assert.equal(data.tasks.pageInfo.hasNextPage, true);
  assert.match(data.tasks.edges[0].node.name, /-2$/);

  const latest = (await releases.list('tasks', 1)).releases[0]!;
  const one = await run(
    `query ($id: ID!) { tasksRelease(id: $id) {
      id name url truncated taskCount commitCount createdAt
      heads { repository sha url commit { sha repository { fullName } } }
      previousHeads { sha }
      commits { sha title author committedAt url }
      tasks { ref }
      page { path title tasks { ref } }
    } }`,
    { id: `tasks:release:${latest.id}` },
  );
  assert.equal(one.errors, undefined);
  const detail = (one.data as any).tasksRelease;
  assert.equal(detail.id, `tasks:release:${latest.id}`);
  assert.equal(detail.url, `https://ortzi.cloud/releases/${latest.id}`);
  assert.equal(detail.taskCount, 1);
  assert.equal(detail.commitCount, 1);
  assert.deepEqual(
    detail.tasks.map((row: { ref: string }) => row.ref),
    [`k8s-${task.number}`],
  );
  assert.equal(detail.heads[0].url, `https://git.example/anurag/k8s/commit/${NEW}`);
  assert.equal(detail.heads[0].commit.repository.fullName, 'anurag/k8s');
  assert.deepEqual(detail.previousHeads, [{ sha: OLD }]);
  assert.equal(detail.commits[0].title, 'ship');
  assert.equal(detail.commits[0].committedAt, '2027-01-01T10:00:00.000Z');
  assert.match(detail.page.path, /^k8s\/tasks-/);
  assert.deepEqual(
    detail.page.tasks.map((row: { ref: string }) => row.ref),
    [`k8s-${task.number}`],
  );

  const nested = await run(
    `query ($ref: String!) {
      tasksTask(ref: $ref) { releases { name app { name } } }
      _entities(representations: [{ __typename: "FluxApp", name: "tasks" }]) {
        ... on FluxApp { releases(first: 5) { name } }
      }
    }`,
    { ref: `k8s-${task.number}` },
  );
  assert.equal(nested.errors, undefined);
  const nestedData = nested.data as any;
  assert.equal(nestedData.tasksTask.releases.length, 2);
  assert.deepEqual(
    nestedData.tasksTask.releases.map((row: { app: { name: string } }) => row.app.name).sort(),
    ['console', 'tasks'],
  );
  assert.equal(nestedData._entities[0].releases.length, 2);

  const entity = await run(
    `query ($id: ID!) { _entities(representations: [{ __typename: "TasksRelease", id: $id }]) { ... on TasksRelease { name } } }`,
    { id: `tasks:release:${latest.id}` },
  );
  assert.equal((entity.data as any)._entities[0].name, latest.name);

  const denied = await run('{ tasksReleases { totalCount } }', {}, []);
  assert.match(String(denied.errors?.[0]?.message), /missing scope tasks:task:read/);
});

test('rows survive in the table with their heads key', { skip }, async () => {
  await deploy([
    { repository: 'anurag/tasks', sha: TASKS_OLD },
    { repository: 'anurag/k8s', sha: OLD },
  ]);
  const [row] = await env.db.select().from(releaseRows);
  assert.equal(row!.headsKey, `anurag/k8s@${OLD},anurag/tasks@${TASKS_OLD}`);
});

test('forgejo lists a range newest first and caps it', async () => {
  const listed = Array.from({ length: MAX_RANGE + 5 }, (_, index) => ({
    sha: index.toString(16).padStart(40, '0'),
    commit: {
      message: `change ${index}\n\nbody`,
      author: {
        name: 'Anurag Singh',
        date: new Date(Date.UTC(2027, 0, 1, 0, index)).toISOString(),
      },
    },
  }));
  const forgejo = new ForgejoAncestry(
    'https://git.example',
    'token',
    fetcher({
      [`/compare/${OLD}...${NEW}`]: { total_commits: listed.length, commits: listed },
      [`/compare/${NEW}...${NEWER}`]: { total_commits: 1, commits: listed.slice(0, 1) },
    }),
  );

  const range = await forgejo.commits('anurag/k8s', OLD, NEW);
  assert.equal(range.truncated, true);
  assert.equal(range.commits.length, MAX_RANGE);
  assert.equal(range.commits[0]!.title, `change ${MAX_RANGE + 4}`);
  assert.equal(range.commits[0]!.author, 'Anurag Singh');

  const short = await forgejo.commits('anurag/k8s', NEW, NEWER);
  assert.deepEqual(
    short.commits.map((entry) => entry.title),
    ['change 0'],
  );
  assert.equal(short.truncated, false);

  assert.deepEqual(await forgejo.commits('anurag/k8s', NEW, NEW), {
    commits: [],
    truncated: false,
  });
  assert.equal((await forgejo.commits('anurag/k8s', SHA_A, SHA_B)).truncated, true);
});
