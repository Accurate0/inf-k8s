import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { buildSchema } from 'graphql';
import { type AppState, DeployNotifier, liveHeads, liveState, schemaApps } from '../src/deploys.ts';

const IMAGE = 'registry.anurag.sh/containers/tasks';
const SHA = '0132e744c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6';

const app = (overrides: Partial<AppState> = {}): AppState => ({
  name: 'tasks',
  ready: true,
  reconciling: false,
  suspended: false,
  revision: SHA,
  paths: ['platform-services/tasks', 'kubernetes/tasks/app'],
  buildRepository: 'anurag/k8s',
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
    { repository: 'anurag/k8s', sha: '204a20c', image: IMAGE },
  ]);
  assert.deepEqual(liveHeads(app({ revision: 'main@sha1:abcdef1' }), 'anurag/k8s')?.[1], {
    repository: 'anurag/k8s',
    sha: 'abcdef1',
  });
});

test('a live state carries the applied commit and the directories that change the app', () => {
  assert.deepEqual(liveState(app({ revision: `main@sha1:${SHA}` }), 'anurag/k8s'), {
    app: 'tasks',
    heads: [
      { repository: 'anurag/k8s', sha: SHA },
      { repository: 'anurag/k8s', sha: '204a20c', image: IMAGE },
    ],
    revision: SHA,
    paths: ['kubernetes/tasks/app', 'platform-services/tasks'],
  });
  assert.deepEqual(liveState(app({ revision: 'sha256:deadbeef' }), 'anurag/k8s'), {
    app: 'tasks',
    heads: [{ repository: 'anurag/k8s', sha: '204a20c', image: IMAGE }],
    paths: ['kubernetes/tasks/app', 'platform-services/tasks'],
  });
  assert.equal(liveState(app({ ready: false }), 'anurag/k8s'), undefined);
});

test('an app built in its own repository reports each image there', () => {
  const image = (name: string, tag: string) => ({
    repository: `registry.anurag.sh/containers/${name}`,
    selectedTag: tag,
    runningTags: [tag],
    stage: 'LIVE',
  });
  const own = app({
    buildRepository: 'anurag/spotify',
    images: [
      image('spotify-web', 'v1.0.9-58bfa97'),
      image('spotify', 'v1.0.9-58bfa97'),
      image('spotify-jobs', 'v1.0.7-96e2d15'),
    ],
  });

  const head = (name: string, sha: string) => ({
    repository: 'anurag/spotify',
    sha,
    image: `registry.anurag.sh/containers/${name}`,
  });
  assert.deepEqual(liveHeads(own, 'anurag/k8s'), [
    { repository: 'anurag/k8s', sha: SHA },
    head('spotify', '58bfa97'),
    head('spotify-web', '58bfa97'),
    head('spotify-jobs', '96e2d15'),
  ]);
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
    names: async () => [],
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
  assert.deepEqual(posts[1]!.body, {
    app: 'tasks',
    heads: [
      { repository: 'anurag/k8s', sha: SHA },
      { repository: 'anurag/k8s', sha: '204a20c', image: IMAGE },
    ],
    revision: SHA,
    paths: ['kubernetes/tasks/app', 'platform-services/tasks'],
  });

  states = [app({ revision: 'b'.repeat(40) }), app({ name: 'console' })];
  assert.equal(await notifier.check(), 2);
  assert.equal(posts.length, 4);

  states = [app({ revision: 'b'.repeat(40), paths: ['platform-services/tasks'] })];
  assert.equal(await notifier.check(), 1);
  assert.deepEqual((posts[4]!.body as { paths: string[] }).paths, ['platform-services/tasks']);
  assert.equal(await notifier.check(), 0);
});

test('the notifier sends the app list when it changes, and again after a failure', async () => {
  const bodies: unknown[] = [];
  let status = 500;
  let names = ['console', 'tasks'];

  const notifier = new DeployNotifier({
    url: 'http://api.tasks.svc/v1/hooks/bridge',
    token: 'secret',
    buildRepository: 'anurag/k8s',
    apps: async () => [],
    names: async () => names,
    fetcher: (async (_input: string | URL | Request, init?: RequestInit) => {
      bodies.push(JSON.parse(String(init?.body)));
      return new Response(null, { status });
    }) as typeof fetch,
  });

  await notifier.check();
  status = 200;
  await notifier.check();
  await notifier.check();
  names = ['tasks'];
  await notifier.check();
  assert.deepEqual(bodies, [
    { applications: ['console', 'tasks'] },
    { applications: ['console', 'tasks'] },
    { applications: ['tasks'] },
  ]);
});

test('apps whose fields fail are skipped, the rest still come back', async () => {
  const schema = buildSchema(`
    type Image { repository: String! selectedTag: String runningTags: [String!]! stage: String }
    type App { name: String! ready: Boolean! reconciling: Boolean! suspended: Boolean! revision: String paths: [String!]! buildRepository: String! images: [Image!]! }
    type Query { fluxApps: [App!]! }
  `);
  const image = (stage: () => string | null) => ({
    repository: 'registry.anurag.sh/containers/x',
    selectedTag: 'v1',
    runningTags: ['v1'],
    stage,
  });
  schema.getQueryType()!.getFields().fluxApps!.resolve = () => [
    {
      name: 'good',
      ready: true,
      reconciling: false,
      suspended: false,
      revision: `main@sha1:${SHA}`,
      paths: ['good'],
      buildRepository: 'anurag/good',
      images: [image(() => 'LIVE')],
    },
    {
      name: 'broken',
      ready: true,
      reconciling: false,
      suspended: false,
      revision: `main@sha1:${SHA}`,
      paths: ['broken'],
      buildRepository: 'anurag/k8s',
      images: [
        image(() => {
          throw new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
        }),
      ],
    },
  ];

  const logged: string[] = [];
  const original = console.error;
  console.error = (message: string) => logged.push(message);
  try {
    const apps = await schemaApps(schema)();
    assert.deepEqual(
      apps.map((one) => one.name),
      ['good'],
    );
    assert.deepEqual(apps[0]!.paths, ['good']);
  } finally {
    console.error = original;
  }
  assert.equal(logged.length, 1);
  assert.match(logged[0]!, /skipped 1 apps: images\.0\.stage: fetch failed \(ECONNRESET\) ×1/);
});
