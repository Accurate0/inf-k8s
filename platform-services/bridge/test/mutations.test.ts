import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READ, stack, WRITE } from './stack.ts';

const BOTH = `${READ} ${WRITE}`;

test('suspend and resume patch every kustomization and helm release of the app', async () => {
  const s = await stack();
  try {
    const suspended = await s.post(BOTH, 'mutation { fluxSuspend(name: "graph") { suspended } }');
    assert.equal(suspended.body.errors, undefined, JSON.stringify(suspended.body.errors));
    assert.equal(suspended.body.data.fluxSuspend.suspended, true);

    const patches = s.kube.requests.filter((r) => r.method === 'PATCH');
    assert.deepEqual(
      patches.map((r) => [r.path.split('/').slice(-2).join('/'), r.contentType, r.body]),
      [
        ['kustomizations/graph', 'application/merge-patch+json', { spec: { suspend: true } }],
        [
          'kustomizations/graph-manifests',
          'application/merge-patch+json',
          { spec: { suspend: true } },
        ],
        [
          'helmreleases/graph-k8s-workload',
          'application/merge-patch+json',
          { spec: { suspend: true } },
        ],
      ],
    );

    const resumed = await s.post(BOTH, 'mutation { fluxResume(name: "graph") { suspended } }');
    assert.equal(resumed.body.data.fluxResume.suspended, false);
    const reconcile = s.kube.requests.filter((r) => r.method === 'PATCH').at(-1)!;
    assert.equal(reconcile.path.split('/').at(-1), 'graph');
    assert.match(
      (reconcile.body as any).metadata.annotations['reconcile.fluxcd.io/requestedAt'],
      /^\d{4}-\d{2}-\d{2}T/,
    );
  } finally {
    await s.close();
  }
});

test('updating images rescans the app and runs the automation that commits its tags', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(BOTH, 'mutation { fluxUpdateImages(name: "graph") { name } }');
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));

    const patches = s.kube.requests.filter((r) => r.method === 'PATCH');
    assert.deepEqual(
      patches.map((r) => r.path.split('/').slice(-2).join('/')),
      ['imagerepositories/graph-graph-router', 'imageupdateautomations/k8s'],
    );
    for (const patch of patches) {
      assert.match(
        (patch.body as any).metadata.annotations['reconcile.fluxcd.io/requestedAt'],
        /^\d{4}-\d{2}-\d{2}T/,
      );
    }
  } finally {
    await s.close();
  }
});

test('flux-system is refused and unknown apps are null', async () => {
  const s = await stack();
  try {
    const refused = await s.post(BOTH, 'mutation { fluxSuspend(name: "flux-system") { name } }');
    assert.equal(refused.body.errors[0].extensions.code, 'FORBIDDEN');

    const missing = await s.post(BOTH, 'mutation { fluxReconcile(name: "nope") { name } }');
    assert.equal(missing.body.data.fluxReconcile, null);
    assert.equal(s.kube.requests.filter((r) => r.method === 'PATCH').length, 0);
  } finally {
    await s.close();
  }
});

test('restart stamps the pod template of rollable workloads only', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      BOTH,
      'mutation { kubernetesRestart(namespace: "graph", kind: "Deployment", name: "router") { name ready } }',
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.kubernetesRestart, { name: 'router', ready: 2 });

    const patch = s.kube.requests.find((r) => r.method === 'PATCH')!;
    assert.equal(patch.path, '/apis/apps/v1/namespaces/graph/deployments/router');
    assert.ok(
      (patch.body as any).spec.template.metadata.annotations['kubectl.kubernetes.io/restartedAt'],
    );

    const job = await s.post(
      BOTH,
      'mutation { kubernetesRestart(namespace: "graph", kind: "Job", name: "supergraph-upload") { name } }',
    );
    assert.equal(job.body.errors[0].extensions.code, 'BAD_USER_INPUT');
  } finally {
    await s.close();
  }
});

test('runs rerun and cancel by their node id', async () => {
  const s = await stack();
  try {
    for (const mutation of ['forgejoWorkflowRerun', 'forgejoWorkflowCancel']) {
      const { body } = await s.post(
        BOTH,
        `mutation { ${mutation}(id: "forgejo:run:anurag/k8s:3703") { number status } }`,
      );
      assert.equal(body.errors, undefined, JSON.stringify(body.errors));
      assert.deepEqual(body.data[mutation], { number: 2682, status: 'success' });
    }
    assert.deepEqual(
      s.forgejoCalls.filter((call) => call.method === 'POST').map((call) => call.url),
      [
        'https://git/api/v1/repos/anurag/k8s/actions/runs/3703/rerun',
        'https://git/api/v1/repos/anurag/k8s/actions/runs/3703/cancel',
      ],
    );

    const bad = await s.post(BOTH, 'mutation { forgejoWorkflowRerun(id: "flux:app:graph") { number } }');
    assert.equal(bad.body.errors[0].extensions.code, 'BAD_USER_INPUT');
  } finally {
    await s.close();
  }
});

test('dispatch starts a workflow on the default branch and returns its run', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      BOTH,
      'mutation { forgejoWorkflowRun(repository: "anurag/k8s", workflow: "app-graph.yaml") { runId number } }',
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.forgejoWorkflowRun, { runId: 3703, number: 2682 });
    assert.deepEqual(
      s.forgejoCalls.filter((call) => call.method === 'POST').map((call) => call.url),
      ['https://git/api/v1/repos/anurag/k8s/actions/workflows/app-graph.yaml/dispatches'],
    );
  } finally {
    await s.close();
  }
});

test('mutations need write scopes', async () => {
  const s = await stack();
  try {
    for (const mutation of [
      'fluxReconcile(name: "graph") { name }',
      'fluxUpdateImages(name: "graph") { name }',
      'kubernetesRestart(namespace: "graph", kind: "Deployment", name: "router") { name }',
      'forgejoWorkflowCancel(id: "forgejo:run:anurag/k8s:3703") { number }',
      'forgejoWorkflowRun(repository: "anurag/k8s", workflow: "app-graph.yaml") { number }',
    ]) {
      const { body } = await s.post(READ, `mutation { ${mutation} }`);
      assert.equal(body.errors[0].extensions.code, 'FORBIDDEN', mutation);
    }
    assert.equal(s.kube.requests.filter((r) => r.method === 'PATCH').length, 0);
    assert.equal(s.forgejoCalls.filter((call) => call.method === 'POST').length, 0);
  } finally {
    await s.close();
  }
});

test('queued jobs are the waiting ones for the labels', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      READ,
      'query { forgejoWorkflowQueuedJobs(labels: ["docker", "ubuntu-latest"]) { id name handle runsOn url run { workflow title number } } }',
    );
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.forgejoWorkflowQueuedJobs, [
      {
        id: '9001',
        name: 'build',
        handle: 'h-9001',
        runsOn: ['docker'],
        url: 'https://git/anurag/k8s/actions/runs/2682/jobs/0',
        run: { workflow: 'app-graph.yaml', title: 'graph: me plugin', number: 2682 },
      },
    ]);
  } finally {
    await s.close();
  }
});

test('an empty queue is an empty list, though forgejo sends null', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(READ, 'query { forgejoWorkflowQueuedJobs(labels: ["empty"]) { id } }');
    assert.equal(body.errors, undefined, JSON.stringify(body.errors));
    assert.deepEqual(body.data.forgejoWorkflowQueuedJobs, []);
  } finally {
    await s.close();
  }
});

test('runners register as ephemeral and are deleted by id', async () => {
  const s = await stack();
  const scopes = `${READ} forgejo:runner:write`;
  try {
    const registered = await s.post(
      scopes,
      'mutation { forgejoRunnerRegister(name: "MacBook Pro") { id name uuid token url } }',
    );
    assert.equal(registered.body.errors, undefined, JSON.stringify(registered.body.errors));
    assert.deepEqual(registered.body.data.forgejoRunnerRegister, {
      id: '41',
      name: 'ortzi-ci-macbook-pro',
      uuid: '6f1c1b1e-2f5a-4d63-9a64-0d1f6b7d3e11',
      token: 'runner-token',
      url: 'https://git.example.test',
    });

    const deleted = await s.post(scopes, 'mutation { forgejoRunnerDelete(id: "41") }');
    assert.equal(deleted.body.errors, undefined, JSON.stringify(deleted.body.errors));
    assert.equal(deleted.body.data.forgejoRunnerDelete, true);

    assert.deepEqual(
      s.forgejoCalls.filter((call) => call.method !== 'GET'),
      [
        { method: 'POST', url: 'https://git/api/v1/admin/actions/runners' },
        { method: 'DELETE', url: 'https://git/api/v1/admin/actions/runners/41' },
      ],
    );

    const bad = await s.post(scopes, 'mutation { forgejoRunnerDelete(id: "abc") }');
    assert.equal(bad.body.errors[0].extensions.code, 'BAD_USER_INPUT');
  } finally {
    await s.close();
  }
});

test('runner mutations need forgejo:runner:write', async () => {
  const s = await stack();
  try {
    for (const mutation of [
      'forgejoRunnerRegister(name: "laptop") { token }',
      'forgejoRunnerDelete(id: "41")',
    ]) {
      const { body } = await s.post(BOTH, `mutation { ${mutation} }`);
      assert.equal(body.errors[0].extensions.code, 'FORBIDDEN', mutation);
    }
    assert.equal(s.forgejoCalls.filter((call) => call.method !== 'GET').length, 0);
  } finally {
    await s.close();
  }
});
