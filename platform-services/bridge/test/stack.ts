import type { AddressInfo } from 'node:net';
import { Authenticator } from '../src/auth.ts';
import { Forgejo } from '../src/forgejo.ts';
import { Kubernetes, watched } from '../src/kubernetes.ts';
import { Loki } from '../src/loki.ts';
import { Prometheus } from '../src/prometheus.ts';
import { Proxmox, ProxmoxBackupServer } from '../src/proxmox.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { server } from '../src/server.ts';
import { fetcher, JWKS, keypair, passport } from './helpers.ts';
import { FakeKube } from './kube.ts';

export const APP = { annotations: { 'event.toolkit.fluxcd.io/app': 'graph' } };
export const READY = {
  observedGeneration: 1,
  conditions: [{ type: 'Ready', status: 'True' }],
};
export const DIGEST = `sha256:${'a'.repeat(64)}`;

export const PATHS = {
  kustomizations: '/apis/kustomize.toolkit.fluxcd.io/v1/namespaces/flux-system/kustomizations',
  helmReleases: '/apis/helm.toolkit.fluxcd.io/v2/namespaces/flux-system/helmreleases',
  deployments: '/apis/apps/v1/deployments',
  pods: '/api/v1/pods',
  nodes: '/api/v1/nodes',
  volumeClaims: '/api/v1/persistentvolumeclaims',
  longhornVolumes: '/apis/longhorn.io/v1beta2/namespaces/longhorn-system/volumes',
  longhornReplicas: '/apis/longhorn.io/v1beta2/namespaces/longhorn-system/replicas',
  cnpgClusters: '/apis/postgresql.cnpg.io/v1/clusters',
  cnpgPoolers: '/apis/postgresql.cnpg.io/v1/poolers',
  cnpgBackups: '/apis/postgresql.cnpg.io/v1/backups',
  cnpgDatabases: '/apis/postgresql.cnpg.io/v1/databases',
};

export const ROUTER = {
  metadata: {
    name: 'router',
    namespace: 'graph',
    annotations: {
      'meta.helm.sh/release-name': 'graph-k8s-workload',
      'meta.helm.sh/release-namespace': 'graph',
    },
  },
  spec: {
    replicas: 2,
    selector: { matchLabels: { app: 'router' } },
    template: {
      spec: {
        containers: [
          { name: 'router', image: 'registry.anurag.sh/containers/graph-router:v1.0.69-20740f6' },
        ],
      },
    },
  },
  status: { readyReplicas: 2 },
};

export const ROUTER_POD = {
  metadata: {
    name: 'router-1',
    namespace: 'graph',
    labels: { app: 'router' },
    ownerReferences: [{ kind: 'ReplicaSet', name: 'router-6f9c' }],
  },
  spec: {
    nodeName: 'k8s-1',
    volumes: [{ name: 'data', persistentVolumeClaim: { claimName: 'router-data' } }],
    containers: [
      {
        name: 'router',
        image: 'registry.anurag.sh/containers/graph-router:v1.0.69-20740f6',
        resources: { requests: { cpu: '100m', memory: '64Mi' }, limits: { memory: '256Mi' } },
      },
    ],
  },
  status: {
    phase: 'Running',
    startTime: '2026-11-25T13:30:00Z',
    conditions: [{ type: 'Ready', status: 'True' }],
    containerStatuses: [
      {
        name: 'router',
        ready: true,
        restartCount: 1,
        imageID: `registry.anurag.sh/containers/graph-router@${DIGEST}`,
        lastState: {
          terminated: { reason: 'OOMKilled', exitCode: 137, finishedAt: '2026-11-25T13:29:00Z' },
        },
      },
    ],
  },
};

const lists = () => ({
  [PATHS.kustomizations]: [
    {
      metadata: {
        name: 'graph',
        generation: 1,
        annotations: {
          ...APP.annotations,
          'app.ortzi.cloud/path': 'platform-services/graph/app.yaml',
        },
      },
      spec: {},
      status: { ...READY, lastAppliedRevision: 'main@sha1:dc81672' },
    },
    {
      metadata: { name: 'graph-manifests', generation: 1, ...APP },
      spec: { path: './graph/app' },
      status: READY,
    },
    {
      metadata: {
        name: 'flux-system',
        generation: 1,
        annotations: { 'event.toolkit.fluxcd.io/app': 'flux-system' },
      },
      spec: {},
      status: READY,
    },
  ],
  [PATHS.helmReleases]: [
    {
      metadata: { name: 'graph-k8s-workload', generation: 1, ...APP },
      spec: { releaseName: 'graph-k8s-workload', targetNamespace: 'graph' },
      status: {
        ...READY,
        history: [{ chartVersion: '1.2.0', lastDeployed: '2026-11-25T13:20:00Z' }],
      },
    },
  ],
  '/api/v1/namespaces/flux-system/configmaps': [
    {
      metadata: {
        name: 'graph-image-values',
        labels: { 'kustomize.toolkit.fluxcd.io/name': 'graph-manifests' },
      },
      data: {
        'values.yaml':
          'images:\n  curlimages/curl:\n    tag: 8.18.0\n  registry.anurag.sh/containers/graph-router:\n    tag: v1.0.69-20740f6 # {"$imagepolicy": "flux-system:graph-graph-router:tag"}\n    digest: "" # {"$imagepolicy": "flux-system:graph-graph-router:digest"}\n',
      },
    },
  ],
  '/apis/image.toolkit.fluxcd.io/v1/namespaces/flux-system/imagepolicies': [
    {
      metadata: { name: 'graph-graph-router', ...APP },
      spec: { imageRepositoryRef: { name: 'graph-graph-router' } },
      status: {
        latestRef: {
          name: 'registry.anurag.sh/containers/graph-router',
          tag: 'v1.0.69-20740f6',
        },
      },
    },
  ],
  '/apis/image.toolkit.fluxcd.io/v1/namespaces/flux-system/imageupdateautomations': [
    { metadata: { name: 'k8s', namespace: 'flux-system' }, spec: {} },
  ],
  '/apis/image.toolkit.fluxcd.io/v1/namespaces/flux-system/imagerepositories': [
    {
      metadata: { name: 'graph-graph-router', ...APP },
      spec: { image: 'registry.anurag.sh/containers/graph-router' },
      status: { lastScanResult: { scanTime: '2026-11-25T13:06:27Z' } },
    },
  ],
  [PATHS.deployments]: [ROUTER],
  '/apis/apps/v1/statefulsets': [],
  '/apis/apps/v1/daemonsets': [],
  '/apis/batch/v1/cronjobs': [],
  '/apis/batch/v1/jobs': [
    {
      metadata: {
        name: 'supergraph-upload',
        namespace: 'graph',
        annotations: {
          'meta.helm.sh/release-name': 'graph-k8s-workload',
          'meta.helm.sh/release-namespace': 'graph',
        },
      },
      spec: {
        template: { spec: { containers: [{ name: 'upload', image: 'curlimages/curl:8.18.0' }] } },
      },
    },
  ],
  [PATHS.pods]: [
    ROUTER_POD,
    {
      metadata: {
        name: 'db-1',
        namespace: 'graph',
        labels: { 'cnpg.io/cluster': 'db' },
        ownerReferences: [{ kind: 'Cluster', name: 'db' }],
      },
      spec: {
        nodeName: 'k8s-2',
        volumes: [{ name: 'pgdata', persistentVolumeClaim: { claimName: 'db-1' } }],
      },
      status: { phase: 'Running', conditions: [{ type: 'Ready', status: 'True' }] },
    },
    {
      metadata: { name: 'router-1', namespace: 'other', labels: { app: 'router' } },
      status: { containerStatuses: [{ name: 'router', restartCount: 9 }] },
    },
  ],
  [PATHS.nodes]: [
    {
      metadata: {
        name: 'k8s-1',
        labels: { 'node-role.kubernetes.io/control-plane': 'true' },
        creationTimestamp: '2025-06-01T00:00:00Z',
      },
      spec: { taints: [{ key: 'dedicated', value: 'db', effect: 'NoSchedule' }] },
      status: {
        conditions: [
          { type: 'MemoryPressure', status: 'False' },
          { type: 'DiskPressure', status: 'True', reason: 'KubeletHasDiskPressure' },
          { type: 'EtcdIsVoter', status: 'True', reason: 'MemberNotLearner' },
          { type: 'Ready', status: 'True' },
        ],
        capacity: { cpu: '8', memory: '16Gi', pods: '110' },
        allocatable: { cpu: '7500m', memory: '15Gi', pods: '110' },
        addresses: [
          { type: 'InternalIP', address: '10.0.2.18' },
          { type: 'Hostname', address: 'k8s-1' },
        ],
        nodeInfo: { kubeletVersion: 'v1.37.1+k3s1', osImage: 'Ubuntu', kernelVersion: '7.0' },
      },
    },
  ],
  [PATHS.volumeClaims]: [
    {
      metadata: { name: 'router-data', namespace: 'graph' },
      spec: {
        storageClassName: 'longhorn',
        accessModes: ['ReadWriteOnce'],
        volumeName: 'pvc-1',
        resources: { requests: { storage: '1Gi' } },
      },
      status: { phase: 'Bound', capacity: { storage: '1Gi' } },
    },
    {
      metadata: { name: 'db-1', namespace: 'graph', labels: { 'cnpg.io/cluster': 'db' } },
      spec: { storageClassName: 'local-path', resources: { requests: { storage: '10Gi' } } },
      status: { phase: 'Bound', capacity: { storage: '10Gi' } },
    },
  ],
  [PATHS.longhornVolumes]: [
    {
      metadata: { name: 'pvc-1', namespace: 'longhorn-system' },
      spec: { size: '1073741824', numberOfReplicas: 2, dataLocality: 'best-effort' },
      status: {
        state: 'attached',
        robustness: 'degraded',
        actualSize: 5000,
        currentNodeID: 'k8s-1',
        lastBackupAt: '',
        kubernetesStatus: { namespace: 'graph', pvcName: 'router-data' },
      },
    },
  ],
  [PATHS.longhornReplicas]: [
    {
      metadata: { name: 'pvc-1-r-a', namespace: 'longhorn-system' },
      spec: { volumeName: 'pvc-1', nodeID: 'k8s-1' },
      status: { currentState: 'running' },
    },
    {
      metadata: { name: 'pvc-1-r-b', namespace: 'longhorn-system' },
      spec: { volumeName: 'pvc-1', nodeID: 'k8s-2', failedAt: '2026-11-25T10:00:00Z' },
      status: { currentState: 'stopped' },
    },
  ],
  [PATHS.cnpgClusters]: [
    {
      metadata: {
        name: 'db',
        namespace: 'graph',
        labels: { 'kustomize.toolkit.fluxcd.io/name': 'graph-manifests' },
      },
      spec: { instances: 2 },
      status: {
        phase: 'Cluster in healthy state',
        readyInstances: 2,
        currentPrimary: 'db-1',
        image: 'postgresql:18',
        conditions: [
          { type: 'Ready', status: 'True', reason: 'ClusterIsReady' },
          { type: 'ContinuousArchiving', status: 'False', reason: 'ArchiveFailing' },
        ],
        instancesStatus: { healthy: ['db-1', 'db-2'] },
      },
    },
  ],
  [PATHS.cnpgPoolers]: [
    {
      metadata: { name: 'db-pooler-rw', namespace: 'graph' },
      spec: { cluster: { name: 'db' }, type: 'rw', instances: 2 },
    },
  ],
  [PATHS.cnpgDatabases]: [
    {
      metadata: { name: 'graph', namespace: 'graph' },
      spec: { name: 'graph_db', owner: 'graph_db', cluster: { name: 'db' } },
      status: { applied: true },
    },
    {
      metadata: { name: 'gone', namespace: 'graph' },
      spec: { name: 'gone', owner: 'gone', ensure: 'absent', cluster: { name: 'missing' } },
      status: { applied: false, message: 'cluster missing not found' },
    },
  ],
  [PATHS.cnpgBackups]: [
    {
      metadata: { name: 'db-old', namespace: 'graph' },
      spec: { cluster: { name: 'db' }, method: 'plugin' },
      status: {
        phase: 'completed',
        startedAt: '2026-11-24T00:00:00Z',
        stoppedAt: '2026-11-24T00:05:00Z',
      },
    },
    {
      metadata: { name: 'db-new', namespace: 'graph' },
      spec: { cluster: { name: 'db' }, method: 'plugin' },
      status: { phase: 'failed', startedAt: '2026-11-25T00:00:00Z', error: 'bucket unreachable' },
    },
  ],
  '/apis/apps/v1/namespaces/graph/replicasets': [
    {
      metadata: {
        name: 'router-6f9c',
        namespace: 'graph',
        ownerReferences: [{ kind: 'Deployment', name: 'router' }],
      },
    },
  ],
  '/api/v1/namespaces/graph/events': [
    {
      metadata: { name: 'e1', namespace: 'graph', creationTimestamp: '2026-11-25T13:00:00Z' },
      type: 'Normal',
      reason: 'ScalingReplicaSet',
      message: 'Scaled up replica set router-6f9c to 2',
      count: 1,
      lastTimestamp: '2026-11-25T13:28:00Z',
      involvedObject: { kind: 'Deployment', name: 'router' },
    },
    {
      metadata: { name: 'e2', namespace: 'graph' },
      type: 'Warning',
      reason: 'BackOff',
      message: 'Back-off restarting failed container',
      series: { count: 4, lastObservedTime: '2026-11-25T13:29:30Z' },
      involvedObject: { kind: 'Pod', name: 'router-1' },
    },
    {
      metadata: { name: 'e3', namespace: 'graph' },
      type: 'Normal',
      reason: 'Pulled',
      count: 1,
      lastTimestamp: '2026-11-25T13:29:00Z',
      involvedObject: { kind: 'Pod', name: 'someone-else' },
    },
  ],
});

const texts = {
  '/api/v1/namespaces/graph/pods/router-1/log?container=router&tailLines=2&previous=false':
    'listening\nserving\n',
};

export const GRAPH_APP_YAML = `name: graph
repository: https://git.anurag.sh/anurag/k8s
resources:
  - {name: graph, type: oidc, host: graph.ortzi.cloud, public: true}
  - name: graph
    type: route
    gateways:
      - {gateway: internal-gateway, hosts: [graph.ortzi.cloud]}
`;

export const FORGEJO_ROUTES = {
  '/raw/platform-services/graph/app.yaml?ref=dc81672': GRAPH_APP_YAML,
  '/raw/platform-services/graph/app.yaml?ref=main': `${GRAPH_APP_YAML}workloads: []\n`,
  '/raw/kubernetes/graph/app/image.values.yaml?ref=main':
    'images:\n  registry.anurag.sh/containers/graph-router:\n    tag: v1.0.75-204a20c # {"$imagepolicy": "flux-system:graph-graph-router:tag"}\n',
  '/actions/runs?page=1&limit=50': {
    workflow_runs: [
      {
        id: 3703,
        index_in_repo: 2682,
        workflow_id: 'app-graph.yaml',
        commit_sha: '204a20cbb3b0bf88',
        status: 'success',
        title: 'graph: me plugin',
        stopped: '2026-11-25T13:08:00Z',
        html_url: 'https://git/runs/2682',
        prettyref: 'main',
      },
    ],
  },
  '/actions/runs/3703': {
    id: 3703,
    index_in_repo: 2682,
    workflow_id: 'app-graph.yaml',
    commit_sha: '204a20cbb3b0bf88',
    status: 'success',
    title: 'graph: me plugin',
    html_url: 'https://git/runs/2682',
  },
  '/actions/runs/3703/rerun': {},
  '/actions/runs/3703/cancel': {},
  '/actions/runs/3703/jobs': [
    {
      id: 6108,
      name: 'release',
      status: 'success',
      html_url: 'https://git/jobs/2',
    },
  ],
  '/actions/jobs/6108/logs': 'line 1\nline 2\npushed v1.0.75-204a20c\n',
  '/repos/anurag/k8s': {
    full_name: 'anurag/k8s',
    html_url: 'https://git/anurag/k8s',
    default_branch: 'main',
    description: 'cluster',
  },
  '/pulls?state=open&sort=recentupdate&page=1&limit=20': [
    {
      number: 7,
      title: 'graph joins',
      state: 'open',
      html_url: 'https://git/anurag/k8s/pulls/7',
      user: { login: 'anurag' },
      head: { sha: '204a20cbb3b0bf88', ref: 'joins' },
    },
  ],
  '/pulls/7': {
    number: 7,
    title: 'graph joins',
    state: 'closed',
    merged: true,
    merged_at: '2026-11-30T10:00:00Z',
    html_url: 'https://git/anurag/k8s/pulls/7',
    user: { login: 'anurag' },
    head: { sha: '204a20cbb3b0bf88', ref: 'joins' },
  },
  '/git/commits/20740f6': {
    sha: '20740f6aaa',
    commit: {
      message: 'update schemas\n\nbody',
      author: { name: 'Anurag', date: '2026-11-25T11:05:00Z' },
    },
  },
};

const sample = (pod: string, container: string, value: string) => ({
  metric: { namespace: 'graph', pod, container },
  value: [1764077400, value],
});

// answers by what the query asks for, and records every query it was sent
export function monitoring() {
  const queries: string[] = [];
  const respond = (body: unknown) =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

  const fetcher = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    const query = url.searchParams.get('query') ?? '';
    queries.push(query);

    if (url.pathname === '/loki/api/v1/query_range') {
      return respond({
        data: {
          resultType: 'streams',
          result: [
            {
              stream: { namespace: 'graph', pod: 'router-6f9c-x2k4q', container: 'router' },
              values: [
                ['1764077100000000000', 'error: old pod'],
                ['1764077000000000000', 'error: oldest'],
              ],
            },
            {
              stream: { namespace: 'graph', pod: 'router-1', container: 'router' },
              values: [['1764077200000000000', 'error: newest']],
            },
          ],
        },
      });
    }

    const node = (value: string) => [
      { metric: { instance: '10.0.2.18:9100', nodename: 'k8s-1' }, value: [1764077400, value] },
    ];
    if (query.includes('node_uname_info')) {
      const result = query.includes('idle')
        ? node('0.4')
        : query.includes('MemAvailable')
          ? node('4294967296')
          : query.includes('MemTotal')
            ? node('17179869184')
            : query.includes('avail_bytes')
              ? node('100')
              : node('1000');
      return respond({ data: { resultType: 'vector', result } });
    }
    if (query.includes('kubelet_volume_stats_used_bytes')) {
      return respond({
        data: {
          resultType: 'vector',
          result: [
            {
              metric: { namespace: 'graph', persistentvolumeclaim: 'router-data' },
              value: [1764077400, '536870912'],
            },
          ],
        },
      });
    }
    if (query.includes('cnpg_pg_database_size_bytes') || query.includes('cnpg_backends_total')) {
      const value = query.includes('size') ? '63043263' : '4';
      return respond({
        data: {
          resultType: 'vector',
          result: [{ metric: { datname: 'graph_db' }, value: [1764077400, value] }],
        },
      });
    }
    if (query.includes('garage_bucket_')) {
      const value =
        query.includes('bytes)') && !query.includes('quota')
          ? '1562792816'
          : query.includes('objects')
            ? '13348'
            : '';
      return respond({
        data: {
          resultType: 'vector',
          result: value ? [{ metric: { bucket: 'spotify-artwork' }, value: [1, value] }] : [],
        },
      });
    }
    if (query.includes('dragonfly_')) {
      const pod = (name: string, role: string, extra: Record<string, string> = {}) => ({
        app: 'cache',
        pod: name,
        role,
        ...extra,
      });
      const result = query.includes('memory_used')
        ? [
            { metric: pod('cache-0', 'master'), value: [1, '1000'] },
            { metric: pod('cache-1', 'replica'), value: [1, '900'] },
          ]
        : query.includes('memory_max')
          ? [{ metric: pod('cache-0', 'master'), value: [1, '4000'] }]
          : query.includes('connected_clients')
            ? [{ metric: pod('cache-0', 'master'), value: [1, '7'] }]
            : [
                { metric: pod('cache-0', 'master', { db: 'db1' }), value: [1, '3'] },
                { metric: pod('cache-0', 'master', { db: 'db0' }), value: [1, '50'] },
              ];
      return respond({ data: { resultType: 'vector', result } });
    }
    if (query.includes('cnpg_pg_replication_lag')) {
      return respond({
        data: {
          resultType: 'vector',
          result: [{ metric: { namespace: 'graph', pod: 'db-2' }, value: [1764077400, '3'] }],
        },
      });
    }

    const result = query.includes('cpu')
      ? [sample('router-1', 'router', '0.25')]
      : query.includes('max_over_time')
        ? [sample('router-1', 'router', '201326592')]
        : [sample('router-1', 'router', '134217728'), sample('router-1', 'POD', '1')];
    return respond({ data: { resultType: 'vector', result } });
  }) as typeof fetch;

  return { queries, fetcher };
}

export const PVE_ROUTES = {
  '/api2/json/cluster/status': {
    data: [
      { type: 'cluster', name: 'home', quorate: 1, version: 7 },
      { type: 'node', name: 'pve', online: 1, ip: '10.0.2.249' },
      { type: 'node', name: 'pve-node-1', online: 0, ip: '10.0.2.250' },
    ],
  },
  '/api2/json/cluster/resources': {
    data: [
      {
        id: 'node/pve',
        type: 'node',
        node: 'pve',
        status: 'online',
        cpu: 0.6,
        maxcpu: 32,
        mem: 8,
        maxmem: 64,
        uptime: 100,
      },
      { id: 'node/pve-node-1', type: 'node', node: 'pve-node-1', status: 'offline' },
      {
        id: 'lxc/210',
        type: 'lxc',
        vmid: 210,
        name: 'k8s-1',
        node: 'pve',
        status: 'running',
        tags: 'k8s;lan',
        maxcpu: 8,
      },
      { id: 'qemu/100', type: 'qemu', vmid: 100, name: 'unraid', node: 'pve', status: 'running' },
      {
        id: 'qemu/900',
        type: 'qemu',
        vmid: 900,
        name: 'tmpl',
        node: 'pve',
        status: 'stopped',
        template: 1,
      },
      {
        id: 'storage/pve/pbs',
        type: 'storage',
        node: 'pve',
        storage: 'pbs',
        plugintype: 'pbs',
        status: 'available',
        shared: 1,
        content: 'backup',
        disk: 10,
        maxdisk: 100,
      },
      {
        id: 'storage/pve/local-zfs',
        type: 'storage',
        node: 'pve',
        storage: 'local-zfs',
        plugintype: 'zfspool',
        status: 'available',
        shared: 0,
        content: 'images,rootdir',
      },
    ],
  },
  '/api2/json/nodes/pve/status': {
    data: {
      pveversion: 'pve-manager/9.1.0',
      kversion: 'Linux 7.0',
      loadavg: ['1.5', '1.2', '1.0'],
      cpuinfo: { model: 'EPYC' },
    },
  },
  '/api2/json/cluster/tasks': {
    data: [
      {
        upid: 'UPID:a',
        node: 'pve',
        type: 'vzdump',
        id: '100',
        user: 'root@pam',
        starttime: 1764000000,
        endtime: 1764000100,
        status: 'job errors',
      },
      {
        upid: 'UPID:b',
        node: 'pve',
        type: 'qmstart',
        id: '210',
        user: 'root@pam',
        starttime: 1764000200,
        endtime: 1764000210,
        status: 'OK',
      },
      { upid: 'UPID:c', node: 'pve', type: 'vncproxy', user: 'root@pam', starttime: 1764000300 },
    ],
  },
};

export const PBS_ROUTES = {
  '/api2/json/admin/datastore/local/groups': {
    data: [
      { 'backup-type': 'ct', 'backup-id': '210', 'last-backup': 1764000000 },
      { 'backup-type': 'vm', 'backup-id': '100', 'last-backup': 1763900000 },
      { 'backup-type': 'host', 'backup-id': 'pve', 'last-backup': 1764090000 },
    ],
  },
  '/api2/json/admin/datastore/offsite/groups': {
    data: [{ 'backup-type': 'ct', 'backup-id': '210', 'last-backup': 1764086400 }],
  },
};

export const INFRA =
  'kubernetes:node:read kubernetes:volume:read longhorn:volume:read cnpg:cluster:read proxmox:cluster:read';

export const READ =
  'flux:app:read forgejo:run:read forgejo:log:read kubernetes:workload:read kubernetes:log:read';
export const WRITE = 'flux:app:write kubernetes:workload:write forgejo:run:write';

export async function stack() {
  const key = keypair('graph-1');
  const kube = new FakeKube(lists(), texts);
  const forgejoCalls: { method: string; url: string }[] = [];
  const forgejoFetch = fetcher(FORGEJO_ROUTES);
  const kubernetes = new Kubernetes({
    url: 'https://kube',
    token: async () => 't',
    fetcher: kube.fetcher,
  });
  await kubernetes.watch(watched);
  const metrics = monitoring();

  const schema = executableSchema(
    resolvers({
      kubernetes,
      forgejo: new Forgejo('https://git', 't', 'https://git.example.test', (async (
        input: string | URL | Request,
        init?: RequestInit,
      ) => {
        forgejoCalls.push({ method: init?.method ?? 'GET', url: String(input) });
        return forgejoFetch(input, init);
      }) as typeof fetch),
      prometheus: new Prometheus('https://prometheus', metrics.fetcher),
      loki: new Loki('https://loki', metrics.fetcher),
      proxmox: new Proxmox('https://pve:8006', {
        tokenId: 'console@pve!bridge',
        tokenSecret: 's',
        publicUrl: 'https://pve.internal',
        fetcher: fetcher(PVE_ROUTES),
      }),
      backups: new ProxmoxBackupServer('https://pbs:8007', {
        tokenId: 'console@pbs!bridge',
        tokenSecret: 's',
        datastores: ['local', 'offsite'],
        fetcher: fetcher(PBS_ROUTES),
      }),
      buildRepository: 'anurag/k8s',
      debounceMs: 10,
    }),
  );
  const auth = new Authenticator(
    { audience: 'bridge', jwks: JWKS },
    fetcher({ '/.well-known/passport.jwks': { keys: [key.jwk] } }),
  );
  const app = server(schema, auth);
  await app.listen({ port: 0, host: '127.0.0.1' });
  const url = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;

  const token = (scope: string) => key.token(passport(scope.split(' ')));

  const post = async (
    scope: string,
    query: string,
    extra: Record<string, string> = {},
    variables?: Record<string, unknown>,
  ) => {
    const response = await fetch(`${url}/v1/graphql`, {
      method: 'POST',
      headers: {
        ...extra,
        'content-type': 'application/json',
        'x-graph-passport': token(scope),
      },
      body: JSON.stringify({ query, variables }),
    });
    return { status: response.status, body: (await response.json()) as any };
  };

  return {
    url,
    kube,
    forgejoCalls,
    queries: metrics.queries,
    token,
    post,
    close: async () => {
      kubernetes.stop();
      await app.close();
    },
  };
}
