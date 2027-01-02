import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InMemorySpanExporter } from '@opentelemetry/sdk-trace-base';
import { startTracing } from 'subgraph';
import {
  type FluxObject,
  imageValues,
  reconciling,
  sameRepository,
  setterTags,
} from '../src/flux.ts';
import { logQuery, message, nanos, podPattern, streamField } from '../src/logs.ts';
import { parseQuantity } from '../src/prometheus.ts';
import { DIGEST, GRAPH_APP_YAML, READ as ALL, stack } from './stack.ts';

test('image values lines parse into repository tags', () => {
  assert.deepEqual(
    [
      ...imageValues(
        [
          'images:',
          '  a/b:',
          '    tag: v1 # {"$imagepolicy": "x:y:tag"}',
          '    digest: sha256:abc # {"$imagepolicy": "x:y:digest"}',
          '  c:',
          '    tag: v2',
          '  d:',
          '    tag: latest',
          '    digest: ""',
        ].join('\n'),
      ),
    ],
    [
      ['a/b', 'v1'],
      ['c', 'v2'],
      ['d', 'latest'],
    ],
  );
});

test('helm values pin tracked images with image automation setters', () => {
  const values = `image:
  repository: fireflyiii/core
  tag: version-6.7.14 # {"$imagepolicy": "flux-system:firefly-core:tag"}
sidecar:
  tag: "1.2.3" #{"$imagepolicy":"flux-system:firefly-sidecar:tag"}
  digest: sha256:abc # {"$imagepolicy": "flux-system:firefly-sidecar:digest"}
plain:
  tag: latest
whole:
  image: ghcr.io/techarohq/anubis:v1.28.2@sha256:5fcb # {"$imagepolicy": "flux-system:forgejo-anubis"}
  fullOverride: code.forgejo.org/forgejo/forgejo:17.0.2-rootless # {"$imagepolicy": "flux-system:forgejo-forgejo"}
  ported: registry.local:5000/app # {"$imagepolicy": "flux-system:no-tag"}
`;

  assert.deepEqual(
    [...setterTags(values)],
    [
      ['firefly-core', 'version-6.7.14'],
      ['firefly-sidecar', '1.2.3'],
      ['forgejo-anubis', 'v1.28.2'],
      ['forgejo-forgejo', '17.0.2-rootless'],
    ],
  );
});

test('docker hub repositories match with or without their registry', () => {
  assert.ok(sameRepository('docker.io/fireflyiii/core', 'fireflyiii/core'));
  assert.ok(sameRepository('docker.io/library/postgres', 'postgres'));
  assert.ok(sameRepository('index.docker.io/fireflyiii/core', 'fireflyiii/core'));
  assert.ok(!sameRepository('ghcr.io/fireflyiii/core', 'fireflyiii/core'));
});

test('objects being applied are reconciling, failed ones are not', () => {
  const object = (status: string | undefined, observedGeneration = 1): FluxObject => ({
    metadata: { name: 'x', generation: 1 },
    spec: {},
    status: {
      observedGeneration,
      conditions: status ? [{ type: 'Ready', status, message: 'm' }] : [],
    },
  });

  assert.equal(reconciling(object('True')), false, 'ready');
  assert.equal(reconciling(object('Unknown')), true, 'reconciliation in progress');
  assert.equal(reconciling(object(undefined)), true, 'not reconciled yet');
  assert.equal(reconciling(object('True', 0)), true, 'a new generation not yet observed');
  assert.equal(reconciling(object('False')), false, 'failed');
});

test('a flux app shows each image from build to pods, and where it is stuck', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ fluxApp(name: "graph") {
          id ready revision lastDeployedAt
          helmReleases { name chartVersion }
          workloads { kind name ready desired restarts }
          images { repository desiredTag committedTag selectedTag runningTags lastScanAt stage blocker
            commit { sha title author }
            latestBuild { number status jobs { name logTail(lines: 1) } } }
      } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    const app = body.data.fluxApp;
    assert.equal(app.id, 'flux:app:graph');
    assert.equal(app.ready, true);
    assert.deepEqual(app.helmReleases, [{ name: 'graph-k8s-workload', chartVersion: '1.2.0' }]);
    assert.deepEqual(app.workloads, [
      { kind: 'Deployment', name: 'router', ready: 2, desired: 2, restarts: 1 },
      { kind: 'Job', name: 'supergraph-upload', ready: 0, desired: 0, restarts: 0 },
    ]);

    const curl = app.images.find((i: { repository: string }) => i.repository === 'curlimages/curl');
    assert.equal(curl.latestBuild, null, 'images flux does not release are not built by the app');
    assert.deepEqual(curl.runningTags, ['8.18.0']);
    assert.equal(curl.stage, 'LIVE');

    const image = app.images.find(
      (i: { repository: string }) => i.repository === 'registry.anurag.sh/containers/graph-router',
    );
    assert.equal(image.selectedTag, 'v1.0.69-20740f6');
    assert.equal(image.desiredTag, 'v1.0.69-20740f6', 'what flux applied');
    assert.equal(image.committedTag, 'v1.0.75-204a20c', 'what main has, read from forgejo');
    assert.equal(curl.committedTag, null);
    assert.deepEqual(image.runningTags, ['v1.0.69-20740f6']);
    assert.equal(image.stage, 'SCAN_PENDING');
    assert.match(image.blocker, /after the image repository last scanned at 2026-11-25T13:06:27Z/);
    assert.deepEqual(image.commit, {
      sha: '20740f6aaa',
      title: 'update schemas',
      author: 'Anurag',
    });
    assert.deepEqual(image.latestBuild, {
      number: 2682,
      status: 'success',
      jobs: [{ name: 'release', logTail: 'pushed v1.0.75-204a20c' }],
    });
  } finally {
    await s.close();
  }
});

test('an app built in its own repository reads its image commits there', async () => {
  const query = `{ fluxApp(name: "graph") { buildRepository images { repository commit { sha } } } }`;
  for (const [annotations, repository] of [
    [{}, 'anurag/k8s'],
    [{ 'app.ortzi.cloud/repository': 'anurag/spotify' }, 'anurag/spotify'],
  ] as const) {
    const s = await stack(annotations);
    try {
      const { body } = await s.post(ALL, query);
      assert.equal(body.errors, undefined, JSON.stringify(body.errors));
      assert.equal(body.data.fluxApp.buildRepository, repository);
      assert.ok(
        s.forgejoCalls.some((call) =>
          call.url.includes(`/repos/${repository}/git/commits/20740f6`),
        ),
      );
    } finally {
      await s.close();
    }
  }
});

test('a flux app shows the app.yaml it was applied from, and whether main has moved on', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ graph: fluxApp(name: "graph") {
          paths
          source { path revision url yaml changedOnMain yamlOnMain repository
            resources { name type spec } routes { name gateway hosts } }
        }
        system: fluxApp(name: "flux-system") { source { path } } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.graph.paths, ['platform-services/graph']);
    assert.deepEqual(body.data.graph.source, {
      path: 'platform-services/graph/app.yaml',
      revision: 'dc81672',
      url: 'https://git.example.test/anurag/k8s/src/commit/dc81672/platform-services/graph/app.yaml',
      yaml: GRAPH_APP_YAML,
      changedOnMain: true,
      yamlOnMain: `${GRAPH_APP_YAML}workloads: []\n`,
      repository: 'https://git.anurag.sh/anurag/k8s',
      resources: [
        { name: 'graph', type: 'oidc', spec: { host: 'graph.ortzi.cloud', public: true } },
        {
          name: 'graph',
          type: 'route',
          spec: { gateways: [{ gateway: 'internal-gateway', hosts: ['graph.ortzi.cloud'] }] },
        },
      ],
      routes: [{ name: 'graph', gateway: 'internal-gateway', hosts: ['graph.ortzi.cloud'] }],
    });
    assert.equal(body.data.system.source, null, 'hand-written components have no app.yaml');
  } finally {
    await s.close();
  }
});

test('fields need their scopes', async () => {
  const s = await stack();
  try {
    const noLogs = await s.post(
      'flux:app:read forgejo:run:read',
      '{ fluxApp(name: "graph") { images { latestBuild { jobs { name logTail } } } } }',
    );
    assert.equal(noLogs.body.errors[0].message, 'missing scope forgejo:log:read');
    assert.equal(noLogs.body.errors[0].extensions.code, 'FORBIDDEN');

    // the router only signs a bridge passport for callers its gate admits; fields still check
    const none = await s.post('openid', '{ fluxApps { name } }');
    assert.deepEqual(none.body.data, { fluxApps: null });
    assert.equal(none.body.errors[0].message, 'missing scope flux:app:read');
    assert.equal(none.body.errors[0].extensions.code, 'FORBIDDEN');

    const health = await fetch(`${s.url}/health`);
    assert.equal(health.status, 200);
  } finally {
    await s.close();
  }
});

test('node ids resolve as entities', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ _entities(representations: [{__typename: "FluxApp", id: "flux:app:graph"}, {__typename: "ForgejoCommit", id: "forgejo:commit:anurag/k8s:20740f6"}]) {
          ... on FluxApp { name } ... on ForgejoCommit { title } } }`,
    );
    assert.deepEqual(body.data._entities, [{ name: 'graph' }, { title: 'update schemas' }]);
  } finally {
    await s.close();
  }
});

test("requests continue the caller's trace with operation, field and outbound spans", async () => {
  const exporter = new InMemorySpanExporter();
  const stop = startTracing('bridge', undefined, exporter);
  const s = await stack();
  exporter.reset();
  try {
    const parent = '0af7651916cd43dd8448eb211c80319c';
    await s.post(
      ALL,
      'query Apps { fluxApp(name: "graph") { name workloads { events { reason } } } }',
      {
        traceparent: `00-${parent}-b7ad6b7169203331-01`,
      },
    );

    const spans = exporter.getFinishedSpans();
    const names = spans.map((span) => span.name);
    for (const name of [
      'POST /v1/graphql',
      'graphql.parse',
      'graphql.validate',
      'graphql.Apps',
      'graphql.Query.fluxApp',
      'GET kube/api/v1/namespaces/{namespace}/events',
      'GET router.graph.svc.cluster.local/.well-known/passport.jwks',
    ]) {
      assert.ok(names.includes(name), `${name} in ${names.join(', ')}`);
    }
    const kube = spans.find((span) => span.name.startsWith('GET kube/'))!;
    assert.equal(kube.attributes['http.response.status_code'], 200);
    assert.equal(kube.attributes['server.address'], 'kube');
    assert.ok(spans.every((span) => span.spanContext().traceId === parent));
  } finally {
    await s.close();
    await stop();
  }
});

test('bad requests get graphql-shaped errors', async () => {
  const s = await stack();
  try {
    const notFound = await fetch(`${s.url}/nope`);
    assert.equal(notFound.status, 404);
    assert.equal(((await notFound.json()) as any).errors[0].extensions.code, 'NOT_FOUND');

    const malformed = await fetch(`${s.url}/v1/graphql`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    });
    assert.equal(malformed.status, 400);
    assert.equal(((await malformed.json()) as any).errors[0].extensions.code, 'BAD_REQUEST');

    const missing = await s.post(ALL, '');
    assert.equal(missing.status, 400);
    assert.equal(missing.body.errors[0].message, 'missing query');
  } finally {
    await s.close();
  }
});

test('workloads show their pods, containers, events and logs', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ kubernetesWorkloads(namespace: "graph") {
          name
          events(limit: 5) { type reason count object lastSeenAt }
          pods { name phase node ready restarts startedAt
            containers { name imageDigest ready restarts
              lastTermination { reason exitCode finishedAt }
              logTail(lines: 2)
              registryImage { repository digest } } }
      } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    const router = body.data.kubernetesWorkloads.find((w: { name: string }) => w.name === 'router');
    assert.deepEqual(router.pods, [
      {
        name: 'router-1',
        phase: 'Running',
        node: 'k8s-1',
        ready: true,
        restarts: 1,
        startedAt: '2026-11-25T13:30:00Z',
        containers: [
          {
            name: 'router',
            imageDigest: DIGEST,
            ready: true,
            restarts: 1,
            lastTermination: {
              reason: 'OOMKilled',
              exitCode: 137,
              finishedAt: '2026-11-25T13:29:00Z',
            },
            logTail: 'listening\nserving',
            registryImage: { repository: 'containers/graph-router', digest: DIGEST },
          },
        ],
      },
    ]);
    assert.deepEqual(router.events, [
      {
        type: 'Warning',
        reason: 'BackOff',
        count: 4,
        object: 'pod/router-1',
        lastSeenAt: '2026-11-25T13:29:30Z',
      },
      {
        type: 'Normal',
        reason: 'ScalingReplicaSet',
        count: 1,
        object: 'deployment/router',
        lastSeenAt: '2026-11-25T13:28:00Z',
      },
    ]);

    const noLogs = await s.post(
      'kubernetes:workload:read',
      '{ kubernetesWorkloads(namespace: "graph") { pods { containers { logTail } } } }',
    );
    assert.equal(noLogs.body.errors[0].message, 'missing scope kubernetes:log:read');
  } finally {
    await s.close();
  }
});

test('images link to the registry by repository and by the digests the pods run', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ fluxApp(name: "graph") { images { repository
          registryRepository { id } runningImages { repository digest } } } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.fluxApp.images, [
      { repository: 'curlimages/curl', registryRepository: null, runningImages: null },
      {
        repository: 'registry.anurag.sh/containers/graph-router',
        registryRepository: { id: 'registry:imageRepository:containers/graph-router' },
        runningImages: [{ repository: 'containers/graph-router', digest: DIGEST }],
      },
    ]);
  } finally {
    await s.close();
  }
});

test('entities resolve by their compound keys', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      `${ALL} forgejo:pull:read`,
      `{ _entities(representations: [
          {__typename: "FluxApp", name: "graph"},
          {__typename: "ForgejoCommit", repository: {fullName: "anurag/k8s"}, sha: "20740f6"},
          {__typename: "ForgejoWorkflowRun", repository: {fullName: "anurag/k8s"}, runId: 3703},
          {__typename: "ForgejoRepository", fullName: "anurag/k8s"},
          {__typename: "ForgejoPullRequest", repository: {fullName: "anurag/k8s"}, number: 7}
        ]) {
          ... on FluxApp { id }
          ... on ForgejoCommit { title repository { fullName } }
          ... on ForgejoWorkflowRun { runId number repository { defaultBranch } }
          ... on ForgejoRepository { id url }
          ... on ForgejoPullRequest { id merged }
      } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data._entities, [
      { id: 'flux:app:graph' },
      { title: 'update schemas', repository: { fullName: 'anurag/k8s' } },
      { runId: 3703, number: 2682, repository: { defaultBranch: 'main' } },
      { id: 'forgejo:repository:anurag/k8s', url: 'https://git/anurag/k8s' },
      { id: 'forgejo:pullRequest:anurag/k8s:7', merged: true },
    ]);
  } finally {
    await s.close();
  }
});

test('tasks gather the runs of their linked commits and pull request heads, once each', async () => {
  const s = await stack();
  try {
    const query = `{ _entities(representations: [{
        __typename: "TasksTask",
        id: "tasks:task:1",
        commits: [
          {repository: {fullName: "anurag/k8s"}, sha: "20740f6"},
          {repository: {fullName: "anurag/k8s"}, sha: "204a20c"},
          {repository: {fullName: "anurag/k8s"}, sha: "deadbee"}
        ],
        pullRequests: [{repository: {fullName: "anurag/k8s"}, number: 7}]
      }]) { ... on TasksTask { id workflowRuns { runId workflow sha status } } } }`;

    const { body } = await s.post(`${ALL} forgejo:pull:read`, query);
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data._entities, [
      {
        id: 'tasks:task:1',
        workflowRuns: [
          { runId: 3703, workflow: 'app-graph.yaml', sha: '204a20cbb3b0bf88', status: 'success' },
          {
            runId: 1201,
            workflow: 'deploy-cluster.yaml',
            sha: '204a20cbb3b0bf88',
            status: 'failure',
          },
        ],
      },
    ]);

    const noPulls = await s.post(ALL, query);
    assert.equal(
      noPulls.body.errors[0].message,
      'missing scope forgejo:run:read forgejo:pull:read',
    );
  } finally {
    await s.close();
  }
});

test('repositories list pull requests, and pull requests their head runs', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      `${ALL} forgejo:pull:read`,
      `{ forgejoRepository(fullName: "anurag/k8s") { fullName description
          pullRequests { number title author headRef workflowRuns { runId status } } } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.forgejoRepository, {
      fullName: 'anurag/k8s',
      description: 'cluster',
      pullRequests: [
        {
          number: 7,
          title: 'graph joins',
          author: 'anurag',
          headRef: 'joins',
          workflowRuns: [
            { runId: 3703, status: 'success' },
            { runId: 1201, status: 'failure' },
          ],
        },
      ],
    });

    const missing = await s.post(ALL, '{ forgejoRepository(fullName: "anurag/nope") { id } }');
    assert.deepEqual(missing.body.data, { forgejoRepository: null });

    const noPulls = await s.post(
      ALL,
      '{ forgejoPullRequest(repository: "anurag/k8s", number: 7) { id } }',
    );
    assert.equal(noPulls.body.errors[0].message, 'missing scope forgejo:pull:read');
  } finally {
    await s.close();
  }
});

test('registry images show the workloads and apps running them', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ _entities(representations: [
          {__typename: "RegistryImage", repository: "containers/graph-router", digest: "${DIGEST}"},
          {__typename: "RegistryImage", repository: "containers/graph-router", digest: "sha256:other"},
          {__typename: "RegistryImageRepository", id: "registry:imageRepository:containers/graph-router"}
        ]) {
          ... on RegistryImage { workloads { kind name namespace } fluxApps { name } }
          ... on RegistryImageRepository { fluxApps { name } }
      } }`,
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data._entities, [
      {
        workloads: [{ kind: 'Deployment', name: 'router', namespace: 'graph' }],
        fluxApps: [{ name: 'graph' }],
      },
      { workloads: [], fluxApps: [] },
      { fluxApps: [{ name: 'graph' }] },
    ]);
  } finally {
    await s.close();
  }
});

test('responses report the rest calls made, and the reads served from memory, per connection', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      '{ forgejoRepository(fullName: "anurag/k8s") { fullName } }',
    );
    const found = body.extensions.diagnostics.connections;
    assert.deepEqual(
      found.map(({ name, calls, errors }: any) => ({ name, calls, errors })),
      [
        { name: 'jwks', calls: 1, errors: 0 },
        { name: 'forgejo', calls: 1, errors: 0 },
      ],
    );
    assert.ok(found.every((c: any) => c.startMs >= 0 && c.durationMs >= 0));

    const cached = await s.post(ALL, '{ fluxApp(name: "graph") { name } }');
    const memory = cached.body.extensions.diagnostics.connections;
    assert.deepEqual(
      memory.map(({ name, calls, errors }: any) => ({ name, calls, errors })),
      [{ name: 'kubernetes', calls: 0, errors: 0 }],
    );
    assert.ok(memory[0].cached > 0);
    assert.equal(memory[0].durationMs, 0);
  } finally {
    await s.close();
  }
});

test('quantities parse into cores and bytes', () => {
  assert.equal(parseQuantity('250m'), 0.25);
  assert.equal(parseQuantity('2'), 2);
  assert.equal(parseQuantity('128Mi'), 134217728);
  assert.equal(parseQuantity('1G'), 1e9);
  assert.equal(parseQuantity('1.5Gi'), 1.5 * 2 ** 30);
  assert.equal(parseQuantity(undefined), undefined);
  assert.equal(parseQuantity('lots'), undefined);
});

test("log queries match each controller's pod names and escape filters", () => {
  assert.equal(podPattern('Deployment', 'a.b'), 'a\\.b-[a-z0-9]{6,10}-[a-z0-9]{5}');
  assert.equal(podPattern('StatefulSet', 'garage'), 'garage-[0-9]+');
  assert.equal(podPattern('CronJob', 'sync'), 'sync-[0-9]+-[a-z0-9]{5}');
  assert.equal(podPattern('DaemonSet', 'alloy'), 'alloy-[a-z0-9]{5}');

  const pattern = podPattern('Deployment', 'router');
  assert.ok(new RegExp(`^${pattern}$`).test('router-6f9c7d8b4-x2k4q'));
  assert.ok(!new RegExp(`^${pattern}$`).test('router-canary-6f9c7d8b4-x2k4q'));

  const query = logQuery(
    {
      namespace: 'graph',
      podPattern: 'router-[0-9]+',
      container: 'router',
      contains: 'say "hi".',
      matches: 'a\\d',
      sinceMinutes: 60,
      limit: 10,
    },
    10,
  );
  assert.ok(
    query.startsWith(
      '_time:60m kubernetes.pod_namespace:="graph" kubernetes.pod_name:~"^(?:router-[0-9]+)$" kubernetes.container_name:="router" | ',
    ),
  );
  assert.ok(
    query.includes(
      '| filter (!_msg:"missing _msg field" _msg:~"say \\"hi\\"\\\\.") or (_msg:"missing _msg field" packed:~"say \\"hi\\"\\\\.") |',
    ),
  );
  assert.ok(query.includes('packed:~"a\\\\d")'));
  assert.ok(query.endsWith('| delete packed | sort by (_time desc) | limit 10'));
  assert.ok(
    !logQuery({ namespace: 'graph', podPattern: 'x', sinceMinutes: 5, limit: 1 }, 1).includes(
      'pack_json',
    ),
  );

  assert.equal(
    streamField(
      '{kubernetes.container_name="router",kubernetes.pod_name="router-1",kubernetes.pod_namespace="graph"}',
      'pod_name',
    ),
    'router-1',
  );
  assert.equal(streamField('{}', 'pod_name'), '');

  assert.equal(nanos('2025-11-25T13:25:00Z'), 1764077100000000000n);
  assert.equal(nanos('2025-11-25T13:25:00.5Z'), 1764077100500000000n);
  assert.equal(nanos('2025-11-25T13:25:00.000000001Z'), 1764077100000000001n);

  assert.equal(message({ _msg: 'hello', level: 'info' }), 'hello');
  assert.equal(
    message({
      _msg: 'missing _msg field; see https://docs.victoriametrics.com/victorialogs/keyconcepts/#message-field',
      _time: '2025-11-25T13:25:00Z',
      'kubernetes.pod_name': 'router-1',
      output_stream: 'stdout',
      level: 'INFO',
      status_code: '200',
    }),
    '{"level":"INFO","status_code":"200"}',
  );
});

test('containers and workloads report usage against requests and limits', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ kubernetesWorkloads(namespace: "graph") {
          name
          resources { cpu cpuRequest cpuLimit memory memoryPeak memoryRequest memoryLimit }
          pods { containers { name resources { cpu memory memoryLimit } } }
        } }`,
    );
    assert.equal(body.errors, undefined);

    const [router, upload] = [...body.data.kubernetesWorkloads].sort((a: any, b: any) =>
      a.name.localeCompare(b.name),
    );
    assert.deepEqual(router.resources, {
      cpu: 0.25,
      cpuRequest: 0.1,
      cpuLimit: null,
      memory: 134217728,
      memoryPeak: 201326592,
      memoryRequest: 67108864,
      memoryLimit: 268435456,
    });
    assert.deepEqual(router.pods[0].containers, [
      { name: 'router', resources: { cpu: 0.25, memory: 134217728, memoryLimit: 268435456 } },
    ]);
    assert.equal(upload.resources, null);

    assert.equal(s.queries.length, 3);
    assert.ok(s.queries.every((query) => query.includes('namespace="graph"')));
  } finally {
    await s.close();
  }
});

test('workload logs search victorialogs newest first, including pods that are gone', async () => {
  const s = await stack();
  try {
    const query = `{ kubernetesWorkloads(namespace: "graph") {
        name
        logs(contains: "error", limit: 2) { at pod container line }
      } }`;
    const { body } = await s.post(ALL, query);
    assert.equal(body.errors, undefined);

    const router = body.data.kubernetesWorkloads.find((w: any) => w.name === 'router');
    assert.deepEqual(router.logs, [
      {
        at: '2025-11-25T13:26:40.000Z',
        pod: 'router-1',
        container: 'router',
        line: 'error: newest',
      },
      {
        at: '2025-11-25T13:25:00.500Z',
        pod: 'router-6f9c-x2k4q',
        container: 'router',
        line: 'error: old pod',
      },
    ]);
    assert.ok(
      s.queries.some(
        (sent) =>
          sent.startsWith(
            '_time:60m kubernetes.pod_namespace:="graph" kubernetes.pod_name:~"^(?:router-[a-z0-9]{6,10}-[a-z0-9]{5})$" | ',
          ) && sent.includes('_msg:~"error"'),
      ),
    );

    const denied = await s.post(
      'kubernetes:workload:read',
      '{ kubernetesWorkloads(namespace: "graph") { logs { line } } }',
    );
    assert.ok(denied.body.errors?.length);
  } finally {
    await s.close();
  }
});

test('app slos read objectives and error ratios from the recording rules in its namespaces', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ fluxApp(name: "graph") {
        slos { name namespace target window errorRatio budgetRemaining burnRate1h burnRate6h history { at value } }
      } }`,
    );
    assert.equal(body.errors, undefined);

    const [availability, latency, ...rest] = body.data.fluxApp.slos;
    assert.equal(rest.length, 0);

    assert.equal(availability.name, 'router-availability');
    assert.equal(availability.target, 99.9);
    assert.equal(availability.window, '7d');
    assert.equal(availability.errorRatio, 0.0005);
    assert.ok(Math.abs(availability.budgetRemaining - 0.5) < 1e-9);
    assert.ok(Math.abs(availability.burnRate1h - 2) < 1e-9);
    assert.ok(Math.abs(availability.burnRate6h - 1) < 1e-9);
    assert.deepEqual(
      availability.history.map((p: { value: number }) => p.value),
      [0.9, 0.8],
    );

    assert.equal(latency.name, 'router-latency');
    assert.equal(latency.window, '14d');
    assert.equal(latency.errorRatio, null);
    assert.equal(latency.budgetRemaining, null);
    assert.ok(Math.abs(latency.burnRate1h - 1) < 1e-9);
    assert.equal(latency.burnRate6h, null);

    assert.ok(s.queries.some((q) => q.startsWith('1 - (sum(rate(slo:raw_latency[14d]))) / ')));
    assert.ok(
      s.queries.some((q) =>
        q.startsWith(
          '1 - (slo:sli_error:ratio_rate7d{app="graph",namespace="graph",slo="router-availability"}) / ',
        ),
      ),
    );
  } finally {
    await s.close();
  }
});

test('app alerts list declared rules and platform alerts active in its namespace, firing first', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{ fluxApp(name: "graph") {
        alerts {
          name source declared state severity summary description query forSeconds healthy lastEvaluatedAt
          instances { state activeAt labels { name value } }
        }
        active: alerts(active: true) { name }
      } }`,
    );
    assert.equal(body.errors, undefined);

    const alerts = body.data.fluxApp.alerts;
    assert.deepEqual(
      alerts.map((a: any) => [a.name, a.source, a.declared, a.state]),
      [
        ['router-panics', 'LOKI', true, 'FIRING'],
        ['KubePodCrashLooping', 'PROMETHEUS', false, 'FIRING'],
        ['KubeJobFailed', 'PROMETHEUS', false, 'PENDING'],
        ['router-down', 'PROMETHEUS', true, 'INACTIVE'],
      ],
    );

    assert.deepEqual(
      body.data.fluxApp.active.map((a: any) => a.name),
      ['router-panics', 'KubePodCrashLooping', 'KubeJobFailed'],
    );

    const crash = alerts[1];
    assert.equal(crash.summary, 'Pod is crash looping.');
    assert.equal(crash.severity, 'warning');
    assert.deepEqual(
      crash.instances.map((i: any) => i.labels.find((l: any) => l.name === 'pod').value),
      ['router-1', 'router-2'],
    );

    const failed = alerts.find((a: any) => a.name === 'KubeJobFailed');
    assert.equal(failed.state, 'PENDING');
    assert.equal(failed.description, 'Job graph/upload-1 failed.');

    const down = alerts[3];
    assert.equal(down.forSeconds, 120);
    assert.equal(down.summary, 'graph router has no scrapeable replicas');
    assert.equal(down.lastEvaluatedAt, '2026-12-05T18:00:00.000Z');
    assert.deepEqual(down.instances, []);
  } finally {
    await s.close();
  }
});

test('cluster alerts list active rules everywhere, attributed to the apps they concern', async () => {
  const s = await stack();
  try {
    const query = `query ($active: Boolean!) {
      fluxAppAlerts(active: $active) {
        name source declared state
        fluxApp { name }
        instances { state namespace fluxApp { name } }
      }
    }`;

    const { body } = await s.post(ALL, query, {}, { active: true });
    assert.equal(body.errors, undefined);

    const alerts = body.data.fluxAppAlerts;
    assert.deepEqual(
      alerts.map((a: any) => [a.name, a.declared, a.state, a.fluxApp?.name ?? null]),
      [
        ['router-panics', true, 'FIRING', 'graph'],
        ['KubePodCrashLooping', false, 'FIRING', null],
        ['KubeJobFailed', false, 'PENDING', null],
      ],
    );
    assert.deepEqual(
      alerts[1].instances.map((i: any) => [i.namespace, i.fluxApp?.name ?? null]),
      [
        ['graph', 'graph'],
        ['spotify', null],
        ['graph', 'graph'],
      ],
    );

    const all = await s.post(ALL, query, {}, { active: false });
    assert.deepEqual(
      all.body.data.fluxAppAlerts.map((a: any) => a.name),
      ['router-panics', 'KubePodCrashLooping', 'KubeJobFailed', 'router-down'],
    );

    const denied = await s.post('kubernetes:workload:read', query, {}, { active: true });
    assert.ok(denied.body.errors?.length);
  } finally {
    await s.close();
  }
});

test('alert history lists firing periods in the window, narrowed to one app', async () => {
  const s = await stack();
  try {
    const query = `query ($app: String, $since: DateTime!, $until: DateTime) {
      fluxAppAlertHistory(app: $app, since: $since, until: $until) {
        name severity firedAt resolvedAt fluxApp { name }
      }
    }`;
    const since = Math.floor(Date.now() / 1000) * 1000 - 3_600_000;
    const at = (minutes: number) => new Date(since + minutes * 60_000).toISOString();
    const row = (a: any) => [a.name, a.firedAt, a.resolvedAt, a.fluxApp?.name ?? null];

    const all = await s.post(ALL, query, {}, { since: at(0), until: at(50) });
    assert.equal(all.body.errors, undefined);
    assert.deepEqual(all.body.data.fluxAppAlertHistory.map(row), [
      ['KubeJobFailed', at(30), at(30), null],
      ['router-down', at(10), at(12), 'graph'],
      ['KubeJobFailed', null, at(1), 'graph'],
    ]);

    const graph = await s.post(ALL, query, {}, { app: 'graph', since: at(0), until: at(50) });
    assert.deepEqual(
      graph.body.data.fluxAppAlertHistory.map((a: any) => a.name),
      ['router-down', 'KubeJobFailed'],
    );

    const empty = await s.post(ALL, query, {}, { since: at(50), until: at(0) });
    assert.deepEqual(empty.body.data.fluxAppAlertHistory, []);

    const invalid = await s.post(ALL, query, {}, { since: 'yesterday' });
    assert.equal(invalid.body.errors[0].extensions.code, 'BAD_USER_INPUT');

    const denied = await s.post('kubernetes:workload:read', query, {}, { since: at(0) });
    assert.ok(denied.body.errors?.length);
  } finally {
    await s.close();
  }
});
