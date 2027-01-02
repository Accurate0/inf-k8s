import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate as runMigrations } from 'drizzle-orm/node-postgres/migrator';
import { graphql } from 'graphql';
import pg from 'pg';
import { Engine } from '../src/automations/engine.ts';
import {
  type Ancestry,
  type RangeCommit,
  buildPaths,
  ForgejoAncestry,
  MAX_RANGE,
} from '../src/automations/forgejo.ts';
import { Guards } from '../src/automations/guards.ts';
import { Automations } from '../src/automations/repo.ts';
import { liveEvent } from '../src/automations/sources.ts';
import { migrate } from '../src/db.ts';
import { Releases } from '../src/releases.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { automationEvents, automationState, releases as releaseRows } from '../src/tables.ts';
import { fresh, skip } from './setup.ts';

const me = { name: 'anurag' };
const REPO = 'anurag/k8s';
const OLD = '1'.repeat(40);
const NEW = '2'.repeat(40);
const NEWER = '3'.repeat(40);
const SHA_A = 'a'.repeat(40);
const SHA_B = 'b'.repeat(40);
const SHA_C = 'c'.repeat(40);
const SHA_D = 'd'.repeat(40);
const IMAGE = '204a20c';
const PATHS: Record<string, string[]> = {
  tasks: ['kubernetes/tasks/app', 'platform-services/tasks'],
  console: ['kubernetes/console/app', 'platform-services/console'],
};

interface FakeCommit extends RangeCommit {
  files: string[];
}

let env: Awaited<ReturnType<typeof fresh>>;
let engine: Engine;
let releases: Releases;
let automations: Automations;
let failing = 0;
let failingRepository: string | undefined;
const ranges = new Map<string, FakeCommit[]>();
const behind = new Set<string>();
const asked: string[] = [];

const ancestry: Ancestry = {
  contains: async (_repository, head, sha) => behind.has(`${head}:${sha}`),
  rebuilds: async () => true,
  commits: async (repository, base, head, paths) => {
    asked.push(`${repository}:${base}:${head}:${paths?.join(',') ?? '*'}`);
    if (repository === failingRepository) {
      throw new Error('forgejo commits: 502');
    }
    if (failing > 0) {
      failing -= 1;
      throw new Error('forgejo commits: 502');
    }

    const listed = (ranges.get(`${base}:${head}`) ?? []).filter(
      (commit) =>
        !paths || commit.files.some((file) => paths.some((path) => file.startsWith(`${path}/`))),
    );
    return {
      commits: listed.map(({ files: _files, ...commit }) => commit),
      truncated: false,
    };
  },
};

const commit = (sha: string, title: string, files: string[], minute = 0): FakeCommit => ({
  sha,
  title,
  author: 'Anurag Singh',
  date: new Date(Date.UTC(2027, 0, 1, 10, minute)).toISOString(),
  files,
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
    behind.clear();
    asked.length = 0;
    failing = 0;
    failingRepository = undefined;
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

const link = (number: number, sha: string, role?: 'cause') =>
  env.store.addLink(`k8s-${number}`, { kind: 'commit', ref: `${REPO}@${sha}`, role }, me);

const deploy = async (revision: string, app = 'tasks', images: string[] = [IMAGE]) => {
  await engine.ingest([
    liveEvent({
      app,
      heads: [revision, ...images].map((sha) => ({ repository: REPO, sha })),
      revision,
      paths: PATHS[app],
    })!,
  ]);
  await engine.tick();
};

const all = () => releases.list(null, 100).then((page) => page.releases);

const baseline = async (app = 'tasks') =>
  (
    await env.db
      .select()
      .from(automationState)
      .where(eq(automationState.key, `release:${app}`))
  )[0]?.value;

test('the first deploy of an app records a baseline and no release', { skip }, async () => {
  await deploy(OLD);

  assert.deepEqual(await all(), []);
  assert.deepEqual(await baseline(), { revision: OLD, images: {} });
  assert.deepEqual(asked, []);
  assert.ok(!(await env.pages.page('k8s/releases')));
});

test('a deploy whose commits touch only other apps advances the baseline', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [
    commit(SHA_A, 'longhorn: bump to v1.13.1', ['kubernetes/longhorn/app/helmrelease.yaml']),
    commit(SHA_B, 'deploy console', ['kubernetes/console/app/image.values.yaml']),
    commit(SHA_C, 'tasks-ui: tweak', ['platform-services/tasks-ui/src/main.ts']),
  ]);
  await deploy(NEW);

  assert.deepEqual(await all(), []);
  assert.deepEqual(await baseline(), { revision: NEW, images: {} });
  assert.deepEqual(asked, [`${REPO}:${OLD}:${NEW}:kubernetes/tasks/app,platform-services/tasks`]);
});

test(
  "a deploy with commits to the app's directory or manifests is a release of exactly those",
  { skip },
  async () => {
    await deploy(OLD);
    ranges.set(`${OLD}:${NEW}`, [
      commit(NEW, 'deploy tasks', ['kubernetes/tasks/app/image.values.yaml'], 3),
      commit(SHA_D, 'longhorn: bump', ['kubernetes/longhorn/app/helmrelease.yaml'], 2),
      commit(SHA_A, 'tasks: releases (k8s-1)', ['platform-services/tasks/src/releases.ts'], 1),
      commit(SHA_B, 'console: page', ['platform-services/console/src/App.tsx'], 0),
    ]);

    const shipped = await add('ship releases', { type: 'story' });
    const bug = await add('broken deploy', { type: 'bug' });
    const cause = await add('caused by a commit');
    const cancelled = await add('dropped', { status: 'cancelled' });
    const elsewhere = await add('other app', { applications: ['console'] });
    const unrelated = await add('longhorn bump');
    const outside = await add('not deployed yet');
    await link(shipped.number, SHA_A.slice(0, 8));
    await link(bug.number, NEW);
    await link(cause.number, SHA_A, 'cause');
    await link(cancelled.number, SHA_A);
    await link(elsewhere.number, SHA_A);
    await link(unrelated.number, SHA_D);
    await link(outside.number, SHA_C);

    await deploy(NEW);

    const [release, ...rest] = await all();
    assert.equal(rest.length, 0);
    assert.match(release!.name, /^tasks \d{4}\.\d{2}\.\d{2}-1$/);
    assert.equal(release!.repository, REPO);
    assert.equal(release!.revision, NEW);
    assert.equal(release!.previousRevision, OLD);
    assert.equal(release!.truncated, false);
    assert.deepEqual(release!.heads, [
      { repository: REPO, sha: NEW, role: 'revision' },
      { repository: REPO, sha: IMAGE, role: 'image' },
    ]);
    assert.deepEqual(await baseline(), { revision: NEW, images: {} });

    const commits = await releases.commitsOf(release!.id);
    assert.deepEqual(
      commits.map((row) => row.sha),
      [NEW, SHA_A],
    );
    assert.equal(commits[1]!.title, 'tasks: releases (k8s-1)');

    assert.deepEqual(
      (await releases.tasksOf(release!.id)).map((view) => view.id),
      [shipped.id, bug.id],
    );
    assert.deepEqual(
      (await releases.forTask(shipped.id)).map((row) => row.id),
      [release!.id],
    );
  },
);

const APP_REPO = 'anurag/spotify';
const API = 'registry.anurag.sh/containers/spotify';
const WEB = 'registry.anurag.sh/containers/spotify-web';
const [A1, A2, W1, W2] = ['a1a1a1a', 'a2a2a2a', 'b1b1b1b', 'b2b2b2b'] as const;

const deployOwn = async (revision: string, images: Record<string, string>, repo = APP_REPO) => {
  await engine.ingest([
    liveEvent({
      app: 'spotify',
      heads: [
        { repository: REPO, sha: revision },
        ...Object.entries(images).map(([image, sha]) => ({ repository: repo, sha, image })),
      ],
      revision,
      paths: ['kubernetes/spotify/app', 'projects/spotify'],
    })!,
  ]);
  await engine.tick();
};

const bump = (from: string, to: string, minute = 30) =>
  ranges.set(`${from}:${to}`, [
    commit(to, 'deploy spotify', ['kubernetes/spotify/app/image.values.yaml'], minute),
  ]);

test(
  'an app built in its own repository releases the commits its images gained',
  { skip },
  async () => {
    await deployOwn(OLD, { [API]: A1, [WEB]: W1 });
    assert.deepEqual(await baseline('spotify'), {
      revision: OLD,
      images: {
        [API]: { repository: APP_REPO, sha: A1 },
        [WEB]: { repository: APP_REPO, sha: W1 },
      },
    });

    await env.store.syncApplications(['tasks', 'console', 'registry', 'graph', 'spotify']);
    const api = await add('api change', { applications: ['spotify'] });
    await env.store.addLink(
      `k8s-${api.number}`,
      { kind: 'commit', ref: `${APP_REPO}@${SHA_A}` },
      me,
    );
    bump(OLD, NEW);
    ranges.set(`${A1}:${A2}`, [
      commit(SHA_B, 'api: second', ['crates/server/b.rs'], 2),
      commit(SHA_A, 'api: first', ['crates/server/a.rs'], 1),
    ]);
    await deployOwn(NEW, { [API]: A2, [WEB]: W1 });

    const [first] = await all();
    assert.deepEqual(
      (await releases.commitsOf(first!.id)).map((row) => `${row.repository}@${row.sha}`),
      [`${REPO}@${NEW}`, `${APP_REPO}@${SHA_B}`, `${APP_REPO}@${SHA_A}`],
    );
    assert.deepEqual(first!.heads, [
      { repository: REPO, sha: NEW, role: 'revision' },
      { repository: APP_REPO, sha: A2, role: 'image', image: API, previousSha: A1 },
      { repository: APP_REPO, sha: W1, role: 'image', image: WEB },
    ]);
    assert.deepEqual(
      (await releases.tasksOf(first!.id)).map((view) => view.id),
      [api.id],
    );
    assert.equal(asked.filter((entry) => entry.startsWith(APP_REPO)).length, 1);

    const notes = (await env.pages.pageById(first!.pageId!))!.body;
    assert.match(
      notes,
      /\n- spotify \[a1a1a1a\]\([^)]+\) → \[a2a2a2a\]\([^)]+\) in anurag\/spotify\n/,
    );
    assert.match(notes, /\n- spotify-web \[b1b1b1b\]\([^)]+\) in anurag\/spotify\n/);
    assert.match(
      notes,
      /## Commits\n\n### anurag\/k8s\n\n- .+\n\n### anurag\/spotify\n\n- .+ api: second/,
    );

    bump(NEW, NEWER);
    ranges.set(`${A2}:${SHA_D}`, [
      commit(SHA_D, 'both', ['web/a.ts'], 3),
      commit(SHA_C, 'api only', ['crates/server/c.rs'], 2),
    ]);
    ranges.set(`${W1}:${SHA_D}`, [commit(SHA_D, 'both', ['web/a.ts'], 3)]);
    await deployOwn(NEWER, { [API]: SHA_D, [WEB]: SHA_D });
    const [second] = await all();
    assert.deepEqual(
      (await releases.commitsOf(second!.id)).map((row) => row.sha),
      [NEWER, SHA_D, SHA_C],
    );
  },
);

test(
  'an image seen first, rebuilt elsewhere or rolled back lists no source commits',
  { skip },
  async () => {
    await deployOwn(OLD, { [API]: A1 }, REPO);
    bump(OLD, NEW);
    await deployOwn(NEW, { [API]: A1, [WEB]: W1 });
    assert.ok(!asked.some((entry) => entry.startsWith(APP_REPO)));
    assert.deepEqual(await baseline('spotify'), {
      revision: NEW,
      images: {
        [API]: { repository: APP_REPO, sha: A1 },
        [WEB]: { repository: APP_REPO, sha: W1 },
      },
    });

    bump(NEW, NEWER);
    await deployOwn(NEWER, { [API]: A1, [WEB]: W2 });
    const [latest] = await all();
    assert.ok(asked.includes(`${APP_REPO}:${W1}:${W2}:*`));
    assert.deepEqual(
      (await releases.commitsOf(latest!.id)).map((row) => row.sha),
      [NEWER],
    );
  },
);

test('images are recorded at an unchanged revision only when unknown', { skip }, async () => {
  await env.db.insert(automationState).values({ key: 'release:spotify', value: { revision: OLD } });
  await deployOwn(OLD, { [API]: A1 });
  const seeded = { revision: OLD, images: { [API]: { repository: APP_REPO, sha: A1 } } };
  assert.deepEqual(await baseline('spotify'), seeded);

  await deployOwn(OLD, { [API]: A2 });
  assert.deepEqual(await baseline('spotify'), seeded);
  assert.deepEqual(await all(), []);
});

test('a failure listing source commits leaves no partial release', { skip }, async () => {
  await deployOwn(OLD, { [API]: A1 });
  const before = await baseline('spotify');
  bump(OLD, NEW);
  failingRepository = APP_REPO;
  await deployOwn(NEW, { [API]: A2 });
  assert.deepEqual(await all(), []);
  assert.deepEqual(await baseline('spotify'), before);

  failingRepository = undefined;
  bump(OLD, NEWER);
  ranges.set(`${A1}:${A2}`, [commit(SHA_A, 'api', ['a.rs'])]);
  await deployOwn(NEWER, { [API]: A2 });
  const [release] = await all();
  assert.equal((await releases.commitsOf(release!.id)).length, 2);
});

test('a live event names images and describes a shared commit once', () => {
  const event = liveEvent({
    app: 'maccas-api',
    heads: [
      { repository: APP_REPO, sha: A1, image: WEB },
      { repository: APP_REPO, sha: A1, image: API },
      { repository: APP_REPO, sha: A1, image: 'bad image' },
    ],
  })!;
  assert.deepEqual(event.payload.heads, [`${APP_REPO}@${A1}`]);
  assert.equal(event.dedupeKey, `app:maccas-api:${APP_REPO}@${A1}`);
  assert.deepEqual(event.payload.revisions, [
    { repository: APP_REPO, sha: A1 },
    { repository: APP_REPO, sha: A1, image: API },
    { repository: APP_REPO, sha: A1, image: WEB },
  ]);
});

test('a deploy from a bridge without revision or paths is ignored', { skip }, async () => {
  await engine.ingest([
    liveEvent({ app: 'tasks', heads: [{ repository: REPO, sha: OLD }] })!,
    liveEvent({
      app: 'tasks',
      heads: [{ repository: REPO, sha: NEW }],
      revision: NEW,
      paths: [],
    })!,
  ]);
  await engine.tick();

  assert.equal(await baseline(), undefined);
  assert.deepEqual(await all(), []);
  assert.deepEqual(
    (await env.db.select().from(automationState).where(eq(automationState.key, 'app:tasks')))[0]
      ?.value,
    [{ repository: REPO, sha: NEW }],
  );
});

test('the live event keeps only a valid revision and safe paths', () => {
  const event = (body: Record<string, unknown>) =>
    liveEvent({ app: 'tasks', heads: [{ repository: REPO, sha: NEW }], ...body })!.payload;

  assert.deepEqual(event({ revision: NEW.toUpperCase(), paths: ['b/c', 'a', 'a'] }), {
    app: 'tasks',
    heads: [`${REPO}@22222222`],
    revisions: [{ repository: REPO, sha: NEW }],
    revision: NEW,
    paths: ['a', 'b/c'],
  });

  for (const body of [
    { revision: 'main', paths: ['a'] },
    { revision: NEW, paths: ['../etc'] },
    { revision: NEW, paths: ['/abs'] },
    { revision: NEW, paths: ['a//b'] },
    { revision: NEW, paths: ['a/'] },
    { revision: NEW, paths: ['x'.repeat(201)] },
    { revision: NEW, paths: Array.from({ length: 11 }, (_, index) => `p${index}`) },
    { revision: NEW, paths: 'a' },
  ]) {
    const payload = event(body);
    assert.equal(payload.revision, undefined, JSON.stringify(body));
    assert.equal(payload.paths, undefined, JSON.stringify(body));
  }
});

test('replays and older revisions make no second release', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'deploy tasks', ['kubernetes/tasks/app/x.yaml'])]);
  await deploy(NEW);
  assert.equal((await all()).length, 1);

  const live = { heads: [{ repository: REPO, sha: NEW }], revision: NEW, paths: PATHS.tasks };
  assert.equal(await releases.record('tasks', live), undefined);

  behind.add(`${NEW}:${OLD}`);
  await engine.ingest([
    {
      ...liveEvent({
        app: 'tasks',
        heads: [{ repository: REPO, sha: OLD }],
        revision: OLD,
        paths: PATHS.tasks,
      })!,
      dedupeKey: 'again',
    },
  ]);
  await engine.tick();
  assert.equal((await all()).length, 1);
  assert.deepEqual(await baseline(), { revision: NEW, images: {} });

  await env.db.execute(
    sql`update tasks_automation_state set value = ${JSON.stringify({ revision: OLD })}::jsonb where key = 'release:tasks'`,
  );
  assert.equal(await releases.record('tasks', live), undefined);
  assert.equal((await all()).length, 1);
});

test('a task ships once per app', { skip }, async () => {
  await deploy(OLD);
  await deploy(OLD, 'console');
  const task = await add('ship it', { applications: ['tasks', 'console'] });
  await link(task.number, NEW);
  ranges.set(`${OLD}:${NEW}`, [
    commit(NEW, 'shared chart', [
      'platform-services/tasks/app.yaml',
      'platform-services/console/app.yaml',
    ]),
  ]);
  ranges.set(`${NEW}:${NEWER}`, [
    commit(NEWER, 'more', ['platform-services/tasks/src/main.ts'], 1),
    commit(NEW, 'again', ['platform-services/tasks/app.yaml']),
  ]);

  await deploy(NEW);
  await deploy(NEWER);
  await deploy(NEW, 'console');

  const [second, first] = await releases.list('tasks', 10).then((page) => page.releases);
  assert.deepEqual(
    (await releases.tasksOf(first!.id)).map((view) => view.id),
    [task.id],
  );
  assert.deepEqual(await releases.tasksOf(second!.id), []);

  const [console] = await releases.list('console', 10).then((page) => page.releases);
  assert.deepEqual(
    (await releases.tasksOf(console!.id)).map((view) => view.id),
    [task.id],
  );
  assert.equal((await releases.forTask(task.id)).length, 2);
});

test('releases list within a window, with its own total', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'one', ['platform-services/tasks/app.yaml'])]);
  ranges.set(`${NEW}:${NEWER}`, [commit(NEWER, 'two', ['platform-services/tasks/app.yaml'])]);
  await deploy(NEW);
  await deploy(NEWER);

  const [second, first] = await all();
  const early = new Date('2027-01-01T10:00:00Z');
  const late = new Date('2027-01-01T12:00:00Z');
  await env.db.update(releaseRows).set({ createdAt: early }).where(eq(releaseRows.id, first!.id));
  await env.db.update(releaseRows).set({ createdAt: late }).where(eq(releaseRows.id, second!.id));

  const ids = async (since?: Date, until?: Date) => {
    const page = await releases.list('tasks', 10, null, { since, until });
    assert.equal(page.total, page.releases.length);
    return page.releases.map((row) => row.id);
  };
  assert.deepEqual(await ids(late), [second!.id]);
  assert.deepEqual(await ids(early, late), [first!.id]);
  assert.deepEqual(await ids(early), [second!.id, first!.id]);
});

test('release notes are a page under the app under k8s/releases', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [
    commit(NEW, 'tasks: release notes', ['platform-services/tasks/src/releases.ts']),
  ]);
  const story = await add('write notes', { type: 'story' });
  const upgrade = await add('bump node', { type: 'upgrade' });
  await link(story.number, NEW);
  await link(upgrade.number, NEW);
  await deploy(NEW);

  const root = await env.pages.page('k8s/releases');
  assert.equal(root!.title, 'Releases');
  assert.equal(root!.parentId, null);
  const appPage = await env.pages.page('k8s/releases-tasks');
  assert.equal(appPage!.title, 'tasks releases');
  assert.equal(appPage!.parentId, root!.id);
  assert.deepEqual(appPage!.applications, ['tasks']);

  const [latest] = await all();
  const notes = await env.pages.pageById(latest!.pageId!);
  assert.equal(notes!.title, latest!.name);
  assert.equal(notes!.parentId, appPage!.id);
  assert.equal(notes!.createdBy, 'automation/releases');
  assert.match(notes!.slug, /^tasks-\d{4}-\d{2}-\d{2}-1$/);
  assert.match(notes!.body, /\[tasks in the console\]\(https:\/\/ortzi\.cloud\/apps\/tasks\)/);
  assert.match(
    notes!.body,
    /Revision \[11111111\]\(https:\/\/git\.example\/anurag\/k8s\/commit\/1{40}\) → \[22222222\]\(https:\/\/git\.example\/anurag\/k8s\/commit\/2{40}\) in anurag\/k8s/,
  );
  assert.match(
    notes!.body,
    /## Heads\n\n- \[anurag\/k8s@22222222\]\([^)]+\) \(cluster revision\)\n- \[anurag\/k8s@204a20c\]\([^)]+\) \(image\)\n/,
  );
  assert.doesNotMatch(notes!.body, /\(from /);
  assert.match(notes!.body, new RegExp(`### Stories & tasks\n\n- k8s-${story.number} write notes`));
  assert.match(notes!.body, new RegExp(`### Upgrades\n\n- k8s-${upgrade.number} bump node`));
  assert.match(
    notes!.body,
    /## Commits\n\n- \[22222222\]\([^)]+\) tasks: release notes · Anurag Singh\n$/,
  );
  assert.deepEqual(
    (await env.pages.tasksOf(notes!.id)).map((view) => view.id).sort(),
    [story.id, upgrade.id].sort(),
  );
  assert.equal((await env.pages.children(appPage!.id)).length, 1);
});

test('a release without a pages space still records', { skip }, async () => {
  await env.db.execute(sql`delete from tasks_spaces`);
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'deploy tasks', ['kubernetes/tasks/app/x.yaml'])]);
  await deploy(NEW);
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

test('a forgejo failure retries the deploy without a partial release', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'retry', ['platform-services/tasks/a.ts'])]);
  failing = 2;
  await deploy(NEW);

  const [, event] = await liveEvents();
  assert.equal(event!.attempts, 3);
  assert.ok(event!.processedAt);
  assert.equal(event!.error, null);

  const [latest, ...rest] = await all();
  assert.equal(rest.length, 0);
  assert.equal((await releases.commitsOf(latest!.id)).length, 1);
  assert.deepEqual(await baseline(), { revision: NEW, images: {} });
});

test('a deploy forgejo never answers for folds into the next release', { skip }, async () => {
  await deploy(OLD);
  failing = 100;
  await deploy(NEW);

  const [, event] = await liveEvents();
  assert.equal(event!.attempts, 5);
  assert.match(event!.error!, /forgejo commits: 502/);
  assert.deepEqual(await all(), []);
  assert.deepEqual(await baseline(), { revision: OLD, images: {} });

  failing = 0;
  ranges.set(`${OLD}:${NEWER}`, [
    commit(NEWER, 'later', ['platform-services/tasks/b.ts'], 1),
    commit(NEW, 'missed', ['platform-services/tasks/a.ts']),
  ]);
  await deploy(NEWER);
  const [latest] = await all();
  assert.equal(latest!.previousRevision, OLD);
  assert.equal((await releases.commitsOf(latest!.id)).length, 2);
});

test('a release is an automation event', { skip }, async () => {
  await deploy(OLD);
  const task = await add('ship it');
  await link(task.number, NEW);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'ship', ['platform-services/tasks/a.ts'])]);
  await deploy(NEW);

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
  assert.equal(payload.revision, `${REPO}@22222222`);
  assert.equal(payload.previousRevision, `${REPO}@11111111`);
  assert.equal(payload.commits, 1);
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
  ranges.set(`${NEW}:${NEWER}`, [commit(NEWER, 'next', ['kubernetes/tasks/app/x.yaml'])]);
  const next = await add('next one');
  await link(next.number, NEWER);
  await deploy(NEWER);
  await engine.tick();
  const [comment] = await env.store.comments(next.id);
  assert.match(comment!.body, /^Released in tasks \d{4}\.\d{2}\.\d{2}-2$/);
  assert.deepEqual(await env.store.comments(task.id), []);
});

test('releases are read over graphql', { skip }, async () => {
  const task = await add('ship it', { applications: ['tasks', 'console'] });
  await link(task.number, NEW);
  await deploy(OLD);
  await deploy(OLD, 'console');
  ranges.set(`${OLD}:${NEW}`, [
    commit(NEW, 'ship', ['platform-services/tasks/a.ts', 'platform-services/console/a.ts']),
  ]);
  ranges.set(`${NEW}:${NEWER}`, [commit(NEWER, 'again', ['platform-services/tasks/b.ts'])]);
  await deploy(NEW);
  await deploy(NEWER);
  await deploy(NEW, 'console');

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

  const first = (await releases.list('tasks', 2)).releases[1]!;
  const one = await run(
    `query ($id: ID!) { tasksRelease(id: $id) {
      id name url truncated taskCount commitCount createdAt
      revision { repository sha role url commit { sha repository { fullName } } }
      previousRevision { sha role url }
      heads { sha role image previousSha previousUrl }
      commits { sha title author committedAt url }
      tasks { ref }
      page { path title tasks { ref } }
    } }`,
    { id: `tasks:release:${first.id}` },
  );
  assert.equal(one.errors, undefined);
  const detail = (one.data as any).tasksRelease;
  assert.equal(detail.id, `tasks:release:${first.id}`);
  assert.equal(detail.url, `https://ortzi.cloud/releases/${first.id}`);
  assert.equal(detail.taskCount, 1);
  assert.equal(detail.commitCount, 1);
  assert.deepEqual(
    detail.tasks.map((row: { ref: string }) => row.ref),
    [`k8s-${task.number}`],
  );
  assert.equal(detail.revision.url, `https://git.example/anurag/k8s/commit/${NEW}`);
  assert.equal(detail.revision.role, 'REVISION');
  assert.equal(detail.revision.commit.repository.fullName, 'anurag/k8s');
  assert.deepEqual(detail.previousRevision, {
    sha: OLD,
    role: 'REVISION',
    url: `https://git.example/anurag/k8s/commit/${OLD}`,
  });
  assert.deepEqual(detail.heads, [
    { sha: NEW, role: 'REVISION', image: null, previousSha: null, previousUrl: null },
    { sha: IMAGE, role: 'IMAGE', image: null, previousSha: null, previousUrl: null },
  ]);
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
    { id: `tasks:release:${first.id}` },
  );
  assert.equal((entity.data as any)._entities[0].name, first.name);

  const denied = await run('{ tasksReleases { totalCount } }', {}, []);
  assert.match(String(denied.errors?.[0]?.message), /missing scope tasks:task:read/);
});

test('a release is unique per app and revision', { skip }, async () => {
  await deploy(OLD);
  ranges.set(`${OLD}:${NEW}`, [commit(NEW, 'deploy tasks', ['kubernetes/tasks/app/x.yaml'])]);
  await deploy(NEW);
  const [row] = await env.db.select().from(releaseRows);
  await assert.rejects(
    env.db.insert(releaseRows).values({
      app: 'tasks',
      name: 'tasks again',
      number: 9,
      repository: REPO,
      revision: NEW,
      previousRevision: OLD,
      heads: row!.heads,
    }),
  );
});

const forgejoCommit = (index: number) => ({
  sha: index.toString(16).padStart(40, '0'),
  commit: {
    message: `change ${index}\n\nbody`,
    author: { name: 'Anurag Singh', date: new Date(Date.UTC(2027, 0, 1, 0, index)).toISOString() },
  },
});

test("forgejo lists a range's commits per path, newest first, and caps them", async () => {
  const requests: URL[] = [];
  const own = Array.from({ length: MAX_RANGE + 5 }, (_, index) => forgejoCommit(index)).reverse();
  const forgejo = new ForgejoAncestry('https://git.example', 'token', (async (
    input: string | URL | Request,
    init?: RequestInit,
  ) => {
    const url = new URL(String(input));
    requests.push(url);
    assert.equal(new Headers(init?.headers).get('authorization'), 'token token');
    const path = url.searchParams.get('path');
    const page = Number(url.searchParams.get('page'));
    const limit = Number(url.searchParams.get('limit'));
    if (url.searchParams.get('sha') === SHA_C) {
      return new Response('boom', { status: 500 });
    }
    if (path === 'kubernetes/tasks/app' && url.searchParams.get('sha') === NEWER) {
      return Response.json([forgejoCommit(1), forgejoCommit(400)], {
        headers: { 'x-hasmore': 'false' },
      });
    }
    if (path === 'platform-services/tasks' && url.searchParams.get('sha') === NEWER) {
      return Response.json([forgejoCommit(1)]);
    }
    if (path === 'platform-services/tasks' && url.searchParams.get('sha') === NEW) {
      return Response.json(own.slice((page - 1) * limit, page * limit), {
        headers: { 'x-hasmore': String(page * limit < own.length) },
      });
    }
    return Response.json({ message: 'FileCommitsCount' }, { status: 404 });
  }) as typeof fetch);

  const capped = await forgejo.commits(REPO, OLD, NEW, ['platform-services/tasks']);
  assert.equal(capped.truncated, true);
  assert.equal(capped.commits.length, MAX_RANGE);
  assert.equal(capped.commits[0]!.title, `change ${MAX_RANGE + 4}`);
  assert.equal(capped.commits[0]!.author, 'Anurag Singh');
  assert.equal(requests.length, MAX_RANGE / 50);
  const query = Object.fromEntries(requests[0]!.searchParams);
  assert.equal(requests[0]!.pathname, '/api/v1/repos/anurag/k8s/commits');
  assert.deepEqual(query, {
    sha: NEW,
    not: OLD,
    path: 'platform-services/tasks',
    limit: '50',
    page: '1',
    stat: 'false',
    verification: 'false',
    files: 'false',
  });

  const union = await forgejo.commits(REPO, NEW, NEWER, [
    'kubernetes/tasks/app',
    'platform-services/tasks',
  ]);
  assert.equal(union.truncated, false);
  assert.deepEqual(
    union.commits.map((entry) => entry.title),
    ['change 400', 'change 1'],
  );

  assert.deepEqual(await forgejo.commits(REPO, OLD, NEWER, ['kubernetes/console/app']), {
    commits: [],
    truncated: false,
  });
  assert.deepEqual(await forgejo.commits(REPO, NEW, NEW, ['platform-services/tasks']), {
    commits: [],
    truncated: false,
  });
  requests.length = 0;
  await forgejo.commits(REPO, OLD, NEWER);
  assert.equal(requests.length, 1);
  assert.equal(requests[0]!.searchParams.has('path'), false);
  await assert.rejects(forgejo.commits(REPO, OLD, SHA_C, ['platform-services/tasks']), /500/);
});

test('the migration deletes release data but keeps k8s/releases', { skip }, async () => {
  const url = new URL(process.env.DATABASE_URL!);
  const name = `${url.pathname.slice(1)}_migration`;
  const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query(`drop database if exists "${name}" with (force)`);
  await admin.query(`create database "${name}"`);
  await admin.end();

  url.pathname = `/${name}`;
  const pool = new pg.Pool({ connectionString: url.toString() });
  const folder = mkdtempSync(join(tmpdir(), 'tasks-migrations-'));
  try {
    const source = new URL('../migrations', import.meta.url).pathname;
    cpSync(source, folder, { recursive: true });
    const journal = JSON.parse(readFileSync(join(folder, 'meta/_journal.json'), 'utf8'));
    journal.entries = journal.entries.filter((entry: { idx: number }) => entry.idx <= 16);
    writeFileSync(join(folder, 'meta/_journal.json'), JSON.stringify(journal));
    await runMigrations(drizzle(pool), {
      migrationsFolder: folder,
      migrationsTable: 'tasks_migrations',
      migrationsSchema: 'public',
    });

    await pool.query(`
      insert into tasks_spaces (id, key, name) values
        ('00000000-0000-4000-8000-000000000001', 'k8s', 'Cluster'),
        ('00000000-0000-4000-8000-000000000002', 'other', 'Other');
      insert into tasks_pages (id, space_id, parent_id, position, slug, title, labels, created_by, updated_by) values
        ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', null, 'a0', 'releases', 'Releases', '{release}', 't', 't'),
        ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 'a0', 'releases-tasks', 'tasks releases', '{release}', 't', 't'),
        ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000012', 'a0', 'tasks-2027-01-01-1', 'tasks 2027.01.01-1', '{release}', 't', 't'),
        ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 'a1', 'garage', 'k8s/garage', '{}', 't', 't'),
        ('00000000-0000-4000-8000-000000000015', '00000000-0000-4000-8000-000000000002', null, 'a0', 'notes', 'notes', '{release}', 't', 't');
      insert into tasks_releases (app, name, number, heads, heads_key, page_id) values
        ('tasks', 'tasks 2027.01.01-1', 1, '[]', 'k', '00000000-0000-4000-8000-000000000013');
      insert into tasks_automation_state (key, value) values ('app:tasks', '[]'), ('release:tasks', '{}');
    `);

    await migrate(pool);

    const { rows: pages } = await pool.query('select slug from tasks_pages order by slug');
    assert.deepEqual(
      pages.map((row) => row.slug),
      ['garage', 'notes', 'releases'],
    );
    const { rows: counted } = await pool.query('select count(*)::int as n from tasks_releases');
    assert.equal(counted[0].n, 0);
    const { rows: state } = await pool.query('select key from tasks_automation_state');
    assert.deepEqual(
      state.map((row) => row.key),
      ['app:tasks'],
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
    await pool.end();
  }
});

test("forgejo tells whether a commit touches the app's build paths", async () => {
  const workflow = `on:
  push:
    paths:
      - platform-services/tasks/**
      - "!platform-services/tasks/app.yaml"
      - .forgejo/workflows/app-tasks.yaml
  workflow_dispatch: null
`;
  const files: Record<string, string[]> = {
    [OLD]: ['platform-services/tasks/app.yaml', 'kubernetes/tasks/app/helmrelease.yaml'],
    [NEW]: ['platform-services/tasks/app.yaml', 'platform-services/tasks/src/.hidden/a.ts'],
  };
  let calls = 0;
  const forgejo = new ForgejoAncestry('https://git.example', undefined, (async (
    input: string | URL | Request,
  ) => {
    calls += 1;
    const url = new URL(String(input));
    if (url.pathname.endsWith('/raw/.forgejo/workflows/app-tasks.yaml')) {
      assert.equal(url.searchParams.get('ref'), NEWER);
      return new Response(workflow);
    }
    const found = files[url.pathname.split('/').at(-1)!];
    return found
      ? Response.json({ files: found.map((filename) => ({ filename })) })
      : new Response('boom', { status: url.pathname.includes('/raw/') ? 404 : 500 });
  }) as typeof fetch);

  assert.deepEqual(buildPaths(workflow)?.length, 3);
  assert.equal(await forgejo.rebuilds(REPO, NEWER, 'tasks', OLD), false);
  assert.equal(await forgejo.rebuilds(REPO, NEWER, 'tasks', OLD), false);
  assert.equal(calls, 2);
  assert.equal(await forgejo.rebuilds(REPO, NEWER, 'tasks', NEW), true);
  assert.equal(await forgejo.rebuilds(REPO, NEWER, 'unknown', OLD), true);
  await assert.rejects(forgejo.rebuilds(REPO, NEWER, 'tasks', SHA_C), /500/);
});
