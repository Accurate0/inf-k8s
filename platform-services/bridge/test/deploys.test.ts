import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { type AppState, DeployNotifier, liveHeads } from '../src/deploys.ts';

const SHA = '0132e744c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6';

const app = (overrides: Partial<AppState> = {}): AppState => ({
  name: 'tasks',
  ready: true,
  reconciling: false,
  suspended: false,
  revision: SHA,
  images: [
    {
      repository: 'registry.anurag.sh/containers/tasks',
      selectedTag: 'v1.0.12-204a20c',
      runningTags: ['v1.0.12-204a20c'],
      stage: 'LIVE',
    },
    { repository: 'docker.io/library/redis', selectedTag: null, runningTags: ['7'], stage: null },
  ],
  ...overrides,
});

test('a ready app with every build running reports its revision and image commits', () => {
  assert.deepEqual(liveHeads(app(), 'anurag/k8s'), [
    { repository: 'anurag/k8s', sha: SHA },
    { repository: 'anurag/k8s', sha: '204a20c' },
  ]);
  assert.deepEqual(liveHeads(app({ revision: 'main@sha1:abcdef1' }), 'anurag/k8s')?.[1], {
    repository: 'anurag/k8s',
    sha: 'abcdef1',
  });
});

test('apps still moving are not live', () => {
  assert.equal(liveHeads(app({ ready: false }), 'anurag/k8s'), undefined);
  assert.equal(liveHeads(app({ reconciling: true }), 'anurag/k8s'), undefined);
  assert.equal(liveHeads(app({ suspended: true }), 'anurag/k8s'), undefined);
  const rolling = app();
  rolling.images[0]!.stage = 'ROLLING_OUT';
  assert.equal(liveHeads(rolling, 'anurag/k8s'), undefined);
  assert.equal(
    liveHeads(app({ revision: 'sha256:deadbeef', images: [] }), 'anurag/k8s'),
    undefined,
  );
});

test('the notifier posts each live state once and retries failures', async () => {
  const posts: { authorization: string | null; body: unknown }[] = [];
  let status = 500;
  let states = [app(), app({ name: 'console', ready: false })];

  const notifier = new DeployNotifier({
    url: 'http://api.tasks.svc/v1/hooks/bridge',
    token: 'secret',
    buildRepository: 'anurag/k8s',
    apps: async () => states,
    changes: new EventEmitter(),
    fetcher: (async (_input: string | URL | Request, init?: RequestInit) => {
      posts.push({
        authorization: new Headers(init?.headers).get('authorization'),
        body: JSON.parse(String(init?.body)),
      });
      return new Response(null, { status });
    }) as typeof fetch,
  });

  assert.equal(await notifier.check(), 0);
  status = 202;
  assert.equal(await notifier.check(), 1);
  assert.equal(await notifier.check(), 0);
  assert.equal(posts.length, 2);
  assert.equal(posts[1]!.authorization, 'Bearer secret');
  assert.deepEqual((posts[1]!.body as { app: string }).app, 'tasks');

  states = [app({ revision: 'b'.repeat(40) }), app({ name: 'console' })];
  assert.equal(await notifier.check(), 2);
  assert.equal(posts.length, 4);
});
