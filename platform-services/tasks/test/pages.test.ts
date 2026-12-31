import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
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
    await env.pages.createSpace('k8s', 'Cluster', 'k8s');
  }
});

after(async () => {
  if (!skip) {
    await env.close();
  }
});

const create = (title: string, overrides: Record<string, unknown> = {}) =>
  env.pages.createPage(
    { space: 'k8s', title, body: '', labels: [], applications: [], ...overrides },
    me,
  );

test('pages get slugs from titles, unique in their space', { skip }, async () => {
  const garage = await create('Garage: S3 store');
  const again = await create('Garage: S3 store');

  assert.equal(garage.slug, 'garage-s3-store');
  assert.equal(again.slug, 'garage-s3-store-2');
  assert.equal(garage.status, 'active');
  assert.equal(garage.version, 1);
  assert.equal((await env.pages.page('k8s/garage-s3-store'))!.id, garage.id);

  await assert.rejects(create('other', { slug: 'garage-s3-store' }), /already used/);
  await assert.rejects(create('other', { space: 'nope' }), /space nope not found/);
});

test('saving stores a version in storage and refuses a stale base', { skip }, async () => {
  const page = await create('runbook', { body: 'v1 body', message: 'first' });
  assert.equal(env.storage.objects.get(`pages/${page.id}/1.md`), 'v1 body');

  const saved = await env.pages.updatePage(
    'k8s/runbook',
    { baseVersion: 1, body: 'v2 body', message: 'second' },
    agent,
  );
  assert.equal(saved.version, 2);
  assert.equal(saved.body, 'v2 body');
  assert.equal(saved.updatedBy, 'anurag/claude-code');
  assert.equal(env.storage.objects.get(`pages/${page.id}/2.md`), 'v2 body');

  await assert.rejects(
    env.pages.updatePage('k8s/runbook', { baseVersion: 1, body: 'lost' }, me),
    /it is now at version 2/,
  );

  const same = await env.pages.updatePage('k8s/runbook', { baseVersion: 2, body: 'v2 body' }, me);
  assert.equal(same.version, 2);

  const versions = await env.pages.versions(page.id, 10);
  assert.deepEqual(
    versions.map((row) => [row.version, row.author, row.message]),
    [
      [2, 'anurag/claude-code', 'second'],
      [1, 'anurag', 'first'],
    ],
  );
  assert.equal(await env.pages.versionBody(versions[1]!), 'v1 body');
});

test('restoring saves the old content as a new version', { skip }, async () => {
  await create('decision', { body: 'one' });
  await env.pages.updatePage(
    'k8s/decision',
    { baseVersion: 1, title: 'Decision', body: 'two' },
    me,
  );

  const restored = await env.pages.restoreVersion('k8s/decision', 1, 2, me);
  assert.equal(restored.version, 3);
  assert.equal(restored.title, 'decision');
  assert.equal(restored.body, 'one');

  const [latest] = await env.pages.versions(restored.id, 1);
  assert.equal(latest!.message, 'restored version 1');
  await assert.rejects(env.pages.restoreVersion('k8s/decision', 1, 2, me), /now at version 3/);
});

test('the tree orders siblings, moves pages, and refuses cycles', { skip }, async () => {
  const infra = await create('infra');
  const a = await create('a', { parent: 'k8s/infra' });
  const b = await create('b', { parent: 'k8s/infra' });
  const c = await create('c', { parent: 'k8s/infra', after: 'k8s/a' });

  const order = async () => (await env.pages.children(infra.id)).map((page) => page.slug);
  assert.deepEqual(await order(), ['a', 'c', 'b']);

  await env.pages.movePage('k8s/b', undefined, { before: 'k8s/a' }, me);
  assert.deepEqual(await order(), ['b', 'a', 'c']);

  await env.pages.movePage('k8s/c', 'k8s/a', {}, me);
  assert.deepEqual(await order(), ['b', 'a']);
  assert.deepEqual(
    (await env.pages.ancestors((await env.pages.page('k8s/c'))!)).map((page) => page.slug),
    ['infra', 'a'],
  );

  await assert.rejects(env.pages.movePage('k8s/infra', 'k8s/c', {}, me), /under itself/);

  const top = await env.pages.movePage('k8s/c', null, {}, me);
  assert.equal(top.parentId, null);
  assert.ok(a.id && b.id && c.id);
});

test('deleting a page moves its children up', { skip }, async () => {
  await create('top');
  await create('middle', { parent: 'k8s/top' });
  await create('leaf', { parent: 'k8s/middle' });

  assert.equal(await env.pages.deletePage('k8s/middle', me), true);
  const leaf = await env.pages.page('k8s/leaf');
  const top = await env.pages.page('k8s/top');
  assert.equal(leaf!.parentId, top!.id);
  assert.equal(await env.pages.page('k8s/middle'), undefined);
});

test('status, labels and applications change without a version', { skip }, async () => {
  await create('notes');
  const outdated = await env.pages.setStatus('k8s/notes', 'outdated', me);
  assert.equal(outdated.status, 'outdated');

  const meta = await env.pages.setMeta(
    'k8s/notes',
    { labels: ['Runbook'], applications: ['tasks'] },
    me,
  );
  assert.deepEqual(meta.labels, ['runbook']);
  assert.deepEqual(meta.applications, ['tasks']);
  assert.equal(meta.version, 1);

  await assert.rejects(env.pages.setMeta('k8s/notes', { applications: ['nope'] }, me), /nope/);
});

test('tasks and pages link both ways', { skip }, async () => {
  await create('garage');
  const task = await env.store.createTask(
    {
      board: 'k8s',
      title: 'fix garage',
      body: '',
      priority: 'medium',
      labels: [],
      applications: [],
      assignees: [],
      blockedBy: [],
      type: 'task',
    },
    me,
  );

  await env.pages.link('k8s-1', 'k8s/garage', me);
  await env.pages.link('k8s-1', 'k8s/garage', me);
  assert.deepEqual(
    (await env.pages.pagesOf(task.id)).map((page) => page.slug),
    ['garage'],
  );
  const page = await env.pages.page('k8s/garage');
  assert.deepEqual(
    (await env.pages.tasksOf(page!.id)).map((view) => view.number),
    [1],
  );

  await env.pages.unlink('k8s-1', 'k8s/garage', me);
  assert.deepEqual(await env.pages.pagesOf(task.id), []);
});

test('pages relate both ways, once, and never to themselves', { skip }, async () => {
  await create('garage');
  await create('registry');
  await create('unraid');
  const slugs = async (path: string) => {
    const page = await env.pages.page(path);
    return (await env.pages.relatedOf(page!.id)).map((related) => related.slug);
  };

  await env.pages.relate('k8s/registry', 'k8s/garage', me);
  await env.pages.relate('k8s/garage', 'k8s/registry', me);
  await env.pages.relate('k8s/garage', 'k8s/unraid', me);
  assert.deepEqual(await slugs('k8s/garage'), ['registry', 'unraid']);
  assert.deepEqual(await slugs('k8s/registry'), ['garage']);

  await assert.rejects(env.pages.relate('k8s/garage', 'k8s/garage', me), /itself/);

  await env.pages.unrelate('k8s/unraid', 'k8s/garage', me);
  assert.deepEqual(await slugs('k8s/garage'), ['registry']);
});

test('saving links the pages and tasks a page mentions', { skip }, async () => {
  await create('registry');
  await env.store.createTask(
    {
      board: 'k8s',
      title: 'fix garage',
      body: '',
      priority: 'medium',
      labels: [],
      applications: [],
      assignees: [],
      blockedBy: [],
      type: 'task',
    },
    me,
  );
  const page = await create('garage', {
    body: 'see [registry](/pages/k8s/registry), k8s-1, k8s-99 and k8s-proxy-1',
  });

  assert.deepEqual(
    (await env.pages.relatedOf(page.id)).map((related) => related.slug),
    ['registry'],
  );
  assert.deepEqual(
    (await env.pages.tasksOf(page.id)).map((task) => task.number),
    [1],
  );
  await create('garage notes', {
    parent: 'k8s/garage',
    body: 'part of [garage](/pages/k8s/garage)',
  });
  await create('index', { body: '- [garage](/pages/k8s/garage)' });
  await env.pages.movePage('k8s/garage', 'k8s/index', {}, me);
  await env.pages.updatePage(
    'k8s/index',
    { baseVersion: 1, body: '- [garage](/pages/k8s/garage) and more' },
    me,
  );
  assert.deepEqual(
    (await env.pages.relatedOf(page.id)).map((related) => related.slug),
    ['registry'],
  );
});

test('page search ranks, filters, and finds legacy refs', { skip }, async () => {
  await create('garage notes', { slug: 'old-garage', body: 'garage nfs stale handle recovery' });
  await create('garage runbook', { slug: 'garage', body: 'garage nfs stale handle recovery' });
  await create('unraid', { body: 'shfs crash leaves a stale handle on the nfs export' });
  await env.pages.setStatus('k8s/old-garage', 'obsolete', me);
  await env.db.execute(
    (await import('drizzle-orm'))
      .sql`update tasks_pages set legacy_ref = 'k8s-242' where slug = 'unraid'`,
  );

  const found = await env.pages.search('garage stale handle', {}, 10);
  assert.deepEqual(
    found.hits.map((hit) => hit.view.slug),
    ['garage', 'old-garage'],
  );

  const active = await env.pages.search('stale handle', { status: ['active'] }, 10);
  assert.deepEqual(active.hits.map((hit) => hit.view.slug).sort(), ['garage', 'unraid']);

  const byRef = await env.pages.search('k8s-242', {}, 10);
  assert.equal(byRef.hits[0]!.view.slug, 'unraid');
  assert.equal(byRef.hits[0]!.matches[0]!.field, 'ref');
  assert.equal((await env.pages.page('k8s-242'))!.slug, 'unraid');
});

test('backfill uploads versions written without an object', { skip }, async () => {
  const page = await create('migrated', { body: 'from a task' });
  env.storage.objects.clear();
  await env.db.execute(
    (await import('drizzle-orm'))
      .sql`update tasks_page_versions set object_key = null where page_id = ${page.id}`,
  );

  assert.equal(await env.pages.backfill(), 1);
  assert.equal(env.storage.objects.get(`pages/${page.id}/1.md`), 'from a task');
  assert.equal(await env.pages.backfill(), 0);
});
