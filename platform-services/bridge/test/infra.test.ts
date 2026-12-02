import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from 'graphql-ws/client';
import { INFRA, PATHS, READ, ROUTER_POD, stack } from './stack.ts';

const ALL = `${READ} ${INFRA}`;

test('nodes show conditions, capacity against requests, usage, pods and their proxmox guest', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{
        kubernetesNodes {
          name roles ready unschedulable internalIp kubeletVersion
          conditions { type healthy reason }
          taints { key value effect }
          capacity { cpu cpuAllocatable cpuRequested memoryRequested pods podsRunning }
          usage { cpu memory memoryTotal disk diskTotal }
          pods { name namespace fluxApp { name } }
          proxmoxGuest { vmid node }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const [node] = body.data.kubernetesNodes;
    assert.equal(node.name, 'k8s-1');
    assert.deepEqual(node.roles, ['control-plane']);
    assert.equal(node.ready, true);
    assert.equal(node.internalIp, '10.0.2.18');
    assert.deepEqual(
      node.conditions.map((c: any) => [c.type, c.healthy]),
      [
        ['MemoryPressure', true],
        ['DiskPressure', false],
        ['EtcdIsVoter', true],
        ['Ready', true],
      ],
    );
    assert.deepEqual(node.taints, [{ key: 'dedicated', value: 'db', effect: 'NoSchedule' }]);
    assert.deepEqual(node.capacity, {
      cpu: 8,
      cpuAllocatable: 7.5,
      cpuRequested: 0.1,
      memoryRequested: 64 * 2 ** 20,
      pods: 110,
      podsRunning: 1,
    });
    assert.deepEqual(node.usage, {
      cpu: 0.4,
      memory: 4294967296,
      memoryTotal: 17179869184,
      disk: 100,
      diskTotal: 1000,
    });
    assert.deepEqual(node.pods, [
      { name: 'router-1', namespace: 'graph', fluxApp: { name: 'graph' } },
    ]);
    assert.deepEqual(node.proxmoxGuest, { vmid: 210, node: 'pve' });
  } finally {
    await s.close();
  }
});

test('claims show their use, the pods and app mounting them, and their longhorn volume', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{
        kubernetesVolumeClaims(namespace: "graph") {
          name storageClass requested capacity used
          pods { name }
          fluxApp { name }
          longhornVolume { name robustness replicaCount replicas { node state failedAt } claim { name } }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const [db, router] = body.data.kubernetesVolumeClaims;
    assert.equal(db.name, 'db-1');
    assert.equal(db.used, null);
    assert.deepEqual(db.fluxApp, { name: 'graph' }, "postgres pods take their cluster's app");
    assert.equal(db.longhornVolume, null);

    assert.equal(router.name, 'router-data');
    assert.equal(router.used, 536870912);
    assert.equal(router.requested, 2 ** 30);
    assert.deepEqual(router.pods, [{ name: 'router-1' }]);
    assert.deepEqual(router.fluxApp, { name: 'graph' });
    assert.deepEqual(router.longhornVolume, {
      name: 'pvc-1',
      robustness: 'degraded',
      replicaCount: 2,
      replicas: [
        { node: 'k8s-1', state: 'running', failedAt: null },
        { node: 'k8s-2', state: 'stopped', failedAt: '2026-11-25T10:00:00Z' },
      ],
      claim: { name: 'router-data' },
    });
  } finally {
    await s.close();
  }
});

test('postgres clusters show instances with lag, poolers, archiving and backups', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{
        cnpgClusters {
          name ready instancesWanted instancesReady primary archiving
          fluxApp { name }
          instances { pod primary healthy replicationLag }
          poolers { name type instancesWanted instancesReady }
          lastBackup { name phase error }
          lastSuccessfulBackupAt
          claims { name }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const [db] = body.data.cnpgClusters;
    assert.equal(db.ready, true);
    assert.deepEqual(db.fluxApp, { name: 'graph' });
    assert.equal(db.archiving, false);
    assert.deepEqual(db.instances, [
      { pod: 'db-1', primary: true, healthy: true, replicationLag: null },
      { pod: 'db-2', primary: false, healthy: true, replicationLag: 3 },
    ]);
    assert.deepEqual(db.poolers, [
      { name: 'db-pooler-rw', type: 'rw', instancesWanted: 2, instancesReady: 0 },
    ]);
    assert.deepEqual(db.lastBackup, {
      name: 'db-new',
      phase: 'failed',
      error: 'bucket unreachable',
    });
    assert.equal(db.lastSuccessfulBackupAt, '2026-11-24T00:05:00Z');
    assert.deepEqual(db.claims, [{ name: 'db-1' }]);
  } finally {
    await s.close();
  }
});

test('databases show their size, connections, cluster and the app that declared them', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{
        all: cnpgDatabases { name database present applied message size connections cluster { name } fluxApp { name } }
        app: cnpgDatabases(app: "graph") { name }
      }`,
    );
    assert.equal(body.errors, undefined);
    assert.deepEqual(body.data.all, [
      {
        name: 'gone',
        database: 'gone',
        present: false,
        applied: false,
        message: 'cluster missing not found',
        size: null,
        connections: null,
        cluster: null,
        fluxApp: null,
      },
      {
        name: 'graph',
        database: 'graph_db',
        present: true,
        applied: true,
        message: null,
        size: 63043263,
        connections: 4,
        cluster: { name: 'db' },
        fluxApp: { name: 'graph' },
      },
    ]);
    assert.deepEqual(body.data.app, [{ name: 'graph' }]);
  } finally {
    await s.close();
  }
});

test('garage buckets show their size from the sidecar metrics', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(ALL, '{ garageBuckets { name bytes objects quotaBytes } }');
    assert.equal(body.errors, undefined);
    assert.deepEqual(body.data.garageBuckets, [
      { name: 'spotify-artwork', bytes: 1562792816, objects: 13348, quotaBytes: null },
    ]);
  } finally {
    await s.close();
  }
});

test('dragonfly caches show their master and each member', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      '{ dragonflyInstances { name primary { pod memory memoryMax clients keys { db keys } } members { pod role } } }',
    );
    assert.equal(body.errors, undefined);
    assert.deepEqual(body.data.dragonflyInstances, [
      {
        name: 'cache',
        primary: {
          pod: 'cache-0',
          memory: 1000,
          memoryMax: 4000,
          clients: 7,
          keys: [
            { db: 'db0', keys: 50 },
            { db: 'db1', keys: 3 },
          ],
        },
        members: [
          { pod: 'cache-0', role: 'master' },
          { pod: 'cache-1', role: 'replica' },
        ],
      },
    ]);
  } finally {
    await s.close();
  }
});

test('proxmox shows quorum, nodes, guests with backups, storage and failed tasks', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      ALL,
      `{
        proxmoxCluster {
          name quorate url
          nodes { name online cpu cpus pveVersion load url }
          guests { id vmid name type template tags lastBackupAt url kubernetesNode { name } }
          storages { name type shared used total content }
          tasks(failedOnly: true) { id type target ok status startedAt }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const cluster = body.data.proxmoxCluster;
    assert.equal(cluster.name, 'home');
    assert.equal(cluster.quorate, true);
    assert.deepEqual(cluster.nodes, [
      {
        name: 'pve',
        online: true,
        cpu: 0.6,
        cpus: 32,
        pveVersion: 'pve-manager/9.1.0',
        load: [1.5, 1.2, 1],
        url: 'https://pve.internal/#v1:0:=node%2Fpve:4:::::::',
      },
      {
        name: 'pve-node-1',
        online: false,
        cpu: null,
        cpus: null,
        pveVersion: null,
        load: null,
        url: 'https://pve.internal/#v1:0:=node%2Fpve-node-1:4:::::::',
      },
    ]);

    assert.deepEqual(
      cluster.guests.map((g: any) => [
        g.vmid,
        g.type,
        g.template,
        g.lastBackupAt,
        g.kubernetesNode,
      ]),
      [
        [100, 'qemu', false, '2025-11-23T12:13:20.000Z', null],
        [210, 'lxc', false, '2025-11-25T16:00:00.000Z', { name: 'k8s-1' }],
        [900, 'qemu', true, null, null],
      ],
    );
    assert.deepEqual(cluster.guests[1].tags, ['k8s', 'lan']);
    assert.equal(cluster.guests[1].url, 'https://pve.internal/#v1:0:=lxc%2F210:4:::::::');

    assert.deepEqual(
      cluster.storages.map((st: any) => [st.name, st.type, st.shared, st.content]),
      [
        ['local-zfs', 'zfspool', false, ['images', 'rootdir']],
        ['pbs', 'pbs', true, ['backup']],
      ],
    );
    assert.deepEqual(cluster.tasks, [
      {
        id: 'UPID:a',
        type: 'vzdump',
        target: '100',
        ok: false,
        status: 'job errors',
        startedAt: '2025-11-24T16:00:00.000Z',
      },
    ]);
  } finally {
    await s.close();
  }
});

test('infra fields need their own scopes', async () => {
  const s = await stack();
  try {
    for (const [query, scope] of [
      ['{ kubernetesNodes { name } }', 'kubernetes:node:read'],
      ['{ kubernetesVolumeClaims { name } }', 'kubernetes:volume:read'],
      ['{ longhornVolumes { name } }', 'longhorn:volume:read'],
      ['{ cnpgClusters { name } }', 'cnpg:cluster:read'],
      ['{ proxmoxCluster { quorate } }', 'proxmox:cluster:read'],
    ] as const) {
      const { body } = await s.post(READ, query);
      assert.match(body.errors[0].message, new RegExp(`missing scope ${scope}`));
    }

    const { body } = await s.post(
      `${READ} kubernetes:node:read`,
      '{ kubernetesNodes { name proxmoxGuest { vmid } } }',
    );
    assert.match(body.errors[0].message, /missing scope proxmox:cluster:read/);
  } finally {
    await s.close();
  }
});

test('a node is pushed again when one of its pods changes', async () => {
  const s = await stack();
  const client = createClient({
    url: `${s.url.replace('http', 'ws')}/v1/graphql/ws`,
    connectionParams: { 'x-graph-passport': s.token(ALL) },
    webSocketImpl: WebSocket,
    retryAttempts: 0,
  });
  try {
    const updates = client.iterate<any>({
      query: 'subscription { kubernetesNodeUpdates(name: "k8s-1") { name pods { name ready } } }',
    });

    const first = await updates.next();
    assert.deepEqual(first.value.data.kubernetesNodeUpdates.pods, [
      { name: 'router-1', ready: true },
    ]);

    s.kube.push(PATHS.pods, 'MODIFIED', {
      ...ROUTER_POD,
      status: { ...ROUTER_POD.status, conditions: [{ type: 'Ready', status: 'False' }] },
    });
    const second = await updates.next();
    assert.deepEqual(second.value.data.kubernetesNodeUpdates.pods, [
      { name: 'router-1', ready: false },
    ]);

    await updates.return?.();
  } finally {
    await client.dispose();
    await s.close();
  }
});
