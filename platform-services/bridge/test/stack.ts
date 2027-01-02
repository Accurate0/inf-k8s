import type { AddressInfo } from 'node:net';
import { Authenticator } from '../src/auth.ts';
import { Forgejo } from '../src/forgejo.ts';
import { Kubernetes, watched } from '../src/kubernetes.ts';
import { Logs } from '../src/logs.ts';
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

const lists = (annotations: Record<string, string> = {}) => ({
  [PATHS.kustomizations]: [
    {
      metadata: {
        name: 'graph',
        generation: 1,
        annotations: {
          ...APP.annotations,
          'app.ortzi.cloud/path': 'platform-services/graph/app.yaml',
          ...annotations,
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
  '/api/v1/namespaces/graph/configmaps': [
    {
      metadata: { name: 'graph-router', namespace: 'graph' },
      data: {
        'supergraph.graphql': SUPERGRAPH_V2,
        'persisted-documents.json': PERSISTED,
        'scopes.json': SCOPES_JSON,
      },
    },
  ],
  ...EDGE_LISTS,
});

export const SUPERGRAPH_V1 = `
enum join__Graph {
  BRIDGE @join__graph(name: "bridge", url: "http://router.graph.svc.cluster.local/v1/graphql")
  WAF @join__graph(name: "waf", url: "http://api.waf-manager.svc.cluster.local/v1/graphql")
}
type Query @join__type(graph: BRIDGE) @join__type(graph: WAF) {
  fluxApps: [FluxApp!] @join__field(graph: BRIDGE) @policy(policies: [["flux:app:read"]])
  wafBlocks: [String!] @join__field(graph: WAF)
}
type FluxApp @join__type(graph: BRIDGE, key: "name") {
  name: String!
  ready: Boolean!
}
`;

export const SUPERGRAPH_V2 = `
enum join__Graph {
  BRIDGE @join__graph(name: "bridge", url: "http://router.graph.svc.cluster.local/v1/graphql")
  WAF @join__graph(name: "waf", url: "http://api.waf-manager.svc.cluster.local/v1/graphql")
}
type Query @join__type(graph: BRIDGE) @join__type(graph: WAF) {
  """Every app."""
  fluxApps(limit: Int = 5): [FluxApp!] @join__field(graph: BRIDGE) @policy(policies: [["flux:app:read"]])
  wafBlocks: [String!] @join__field(graph: WAF) @deprecated(reason: "use wafIp")
  secret: String @inaccessible
}
type Mutation @join__type(graph: WAF) {
  wafCreateBlock(ip: String!): Boolean @join__field(graph: WAF) @policy(policies: [["waf:block:write"]])
}
type FluxApp @join__type(graph: BRIDGE, key: "name") @join__type(graph: WAF, key: "name") {
  name: String!
  ready: Boolean! @join__field(graph: BRIDGE)
  blocked: Int @join__field(graph: WAF) @join__field(graph: BRIDGE, external: true)
}
enum WafDecision @join__type(graph: WAF) { BLOCK ALLOW }
`;

export const SCOPES_JSON = JSON.stringify({
  scopes: [
    {
      name: 'flux:app:read',
      description: 'read flux apps',
      subgraph: 'bridge',
      groups: ['platform_admins'],
      clients: ['console', 'graph'],
      fields: ['Query.fluxApps'],
    },
    {
      name: 'waf:block:write',
      subgraph: 'waf',
      groups: ['waf_admins'],
      clients: ['console'],
      fields: ['Mutation.wafCreateBlock'],
    },
  ],
});

export const PERSISTED = JSON.stringify({
  abc123: 'query AppsQuery {\n  fluxApps {\n    name\n  }\n}',
});

const CERT = (name: string, secretName: string, dnsNames: string[], notAfter: string) => ({
  metadata: { name, namespace: 'envoy-gateway-system' },
  spec: { secretName, dnsNames, issuerRef: { name: 'letsencrypt-prod', kind: 'ClusterIssuer' } },
  status: {
    notAfter,
    renewalTime: '2026-12-20T00:00:00Z',
    conditions: [{ type: 'Ready', status: 'True' }],
  },
});

const ACCEPTED = (gateway: string) => ({
  parentRef: { name: gateway, namespace: 'envoy-gateway-system' },
  conditions: [{ type: 'Accepted', status: 'True' }],
});

export const EDGE_LISTS = {
  '/apis/gateway.networking.k8s.io/v1/gateways': [
    {
      metadata: {
        name: 'internal-gateway',
        namespace: 'envoy-gateway-system',
        annotations: { 'external-dns.kubernetes.io/target': 'ortzi.cloud' },
      },
      spec: {
        listeners: [
          {
            name: 'wildcard-ortzi-https',
            hostname: '*.ortzi.cloud',
            port: 8443,
            protocol: 'HTTPS',
            tls: { certificateRefs: [{ name: 'wildcard-ortzi-tls' }] },
          },
          {
            name: 'ortzi-https',
            hostname: 'ortzi.cloud',
            port: 8443,
            protocol: 'HTTPS',
            tls: { certificateRefs: [{ name: 'ortzi-tls' }] },
          },
        ],
      },
      status: { addresses: [{ value: '100.64.0.1' }] },
    },
    {
      metadata: {
        name: 'lan-gateway',
        namespace: 'envoy-gateway-system',
        annotations: { 'external-dns.kubernetes.io/target': '10.0.2.18,2402::d2' },
      },
      spec: { listeners: [{ name: 'http', hostname: '*.internal', port: 80, protocol: 'HTTP' }] },
      status: { addresses: [{ value: '10.43.188.111' }] },
    },
  ],
  '/apis/gateway.networking.k8s.io/v1/httproutes': [
    {
      metadata: {
        name: 'graph',
        namespace: 'graph',
        labels: { 'helm.toolkit.fluxcd.io/name': 'graph-k8s-workload' },
        annotations: {
          'external-dns.kubernetes.io/managed': 'true',
          'external-dns.kubernetes.io/cloudflare-proxied': 'false',
        },
      },
      spec: {
        parentRefs: [{ name: 'internal-gateway', namespace: 'envoy-gateway-system' }],
        hostnames: ['graph.ortzi.cloud'],
        rules: [
          {
            matches: [{ path: { type: 'PathPrefix', value: '/v1/graphql' } }],
            backendRefs: [{ name: 'router', port: 80 }],
          },
        ],
      },
      status: { parents: [ACCEPTED('internal-gateway')] },
    },
    {
      metadata: {
        name: 'console',
        namespace: 'console',
        annotations: {
          'external-dns.kubernetes.io/managed': 'true',
          'external-dns.kubernetes.io/cloudflare-proxied': 'false',
        },
      },
      spec: {
        parentRefs: [{ name: 'internal-gateway', namespace: 'envoy-gateway-system' }],
        hostnames: ['ortzi.cloud'],
        rules: [{ backendRefs: [{ name: 'console', port: 80 }] }],
      },
      status: {
        parents: [
          {
            parentRef: { name: 'internal-gateway', namespace: 'envoy-gateway-system' },
            conditions: [
              { type: 'Accepted', status: 'True' },
              { type: 'ResolvedRefs', status: 'False', message: 'service console not found' },
            ],
          },
        ],
      },
    },
    {
      metadata: {
        name: 'home',
        namespace: 'home',
        annotations: { 'external-dns.kubernetes.io/managed-unifi': 'true' },
      },
      spec: {
        parentRefs: [{ name: 'lan-gateway', namespace: 'envoy-gateway-system' }],
        hostnames: ['home.internal'],
        rules: [
          {
            matches: [{ path: { type: 'Exact', value: '/login' } }],
            backendRefs: [{ kind: 'Backend', name: 'assistant', port: 8123 }],
          },
        ],
      },
      status: { parents: [ACCEPTED('lan-gateway')] },
    },
    {
      metadata: { name: 'grafana', namespace: 'monitoring' },
      spec: {
        parentRefs: [{ name: 'internal-gateway', namespace: 'envoy-gateway-system' }],
        hostnames: ['grafana.ortzi.cloud'],
        rules: [{ backendRefs: [{ name: 'grafana', port: 80 }] }],
      },
      status: {
        parents: [
          ACCEPTED('internal-gateway'),
          {
            parentRef: { name: 'shared-gateway', namespace: 'envoy-gateway-system' },
            conditions: [{ type: 'Accepted', status: 'False', message: 'no listener' }],
          },
        ],
      },
    },
  ],
  '/apis/gateway.envoyproxy.io/v1alpha1/securitypolicies': [
    {
      metadata: { name: 'graph-oidc', namespace: 'graph' },
      spec: { targetRefs: [{ kind: 'HTTPRoute', name: 'graph' }], oidc: {}, jwt: {} },
    },
    {
      metadata: { name: 'tailscale-client-ip', namespace: 'envoy-gateway-system' },
      spec: { targetRefs: [{ kind: 'Gateway', name: 'internal-gateway' }], authorization: {} },
    },
    {
      metadata: { name: 'elsewhere', namespace: 'other' },
      spec: { targetRefs: [{ kind: 'HTTPRoute', name: 'graph' }], oidc: {} },
    },
  ],
  '/apis/cert-manager.io/v1/certificates': [
    CERT('ortzi-tls', 'ortzi-tls', ['ortzi.cloud'], '2027-01-27T09:42:53Z'),
    CERT('wildcard-ortzi-tls', 'wildcard-ortzi-tls', ['*.ortzi.cloud'], '2027-01-20T00:00:00Z'),
  ],
};

export const DNS: Record<string, string[]> = {
  'graph.ortzi.cloud': ['100.64.0.1'],
  'grafana.ortzi.cloud': ['100.64.0.1'],
  'ortzi.cloud': ['100.64.0.1'],
  'home.internal': ['10.0.2.99'],
};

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
  'path=platform-services%2Fgraph%2Fsupergraph%2Fsupergraph.graphql&limit=3&stat=false&verification=false&files=false':
    [
      {
        sha: 'c2c2c2c',
        html_url: 'https://git/commit/c2c2c2c',
        commit: {
          message: 'graph: waf blocks',
          author: { name: 'Anurag', date: '2026-12-02T00:00:00Z' },
        },
      },
      {
        sha: 'b1b1b1b',
        html_url: 'https://git/commit/b1b1b1b',
        commit: {
          message: 'graph: first',
          author: { name: 'Anurag', date: '2026-12-01T00:00:00Z' },
        },
      },
    ],
  '/raw/platform-services/graph/supergraph/supergraph.graphql?ref=c2c2c2c': SUPERGRAPH_V2,
  '/raw/platform-services/graph/supergraph/supergraph.graphql?ref=b1b1b1b': SUPERGRAPH_V1,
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
  '/actions/runs?head_sha=204a20cbb3b0bf88&limit=50': {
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
      {
        id: 1201,
        index_in_repo: 950,
        workflow_id: 'deploy-cluster.yaml',
        commit_sha: '204a20cbb3b0bf88',
        status: 'failure',
        title: 'graph: me plugin',
        stopped: '2026-11-25T13:02:00Z',
        html_url: 'https://git/runs/950',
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
  '/admin/actions/runners/jobs?labels=docker%2Cubuntu-latest': [
    {
      id: 9001,
      name: 'build',
      handle: 'h-9001',
      run_id: 3703,
      repo_id: 1,
      runs_on: ['docker'],
      status: 'waiting',
      html_url: 'https://git/anurag/k8s/actions/runs/2682/jobs/0',
    },
    {
      id: 9002,
      name: 'test',
      handle: 'h-9002',
      run_id: 3703,
      repo_id: 1,
      runs_on: ['docker'],
      status: 'running',
    },
  ],
  '/admin/actions/runners/jobs?labels=empty': 'null',
  '/admin/actions/runners': {
    id: 41,
    uuid: '6f1c1b1e-2f5a-4d63-9a64-0d1f6b7d3e11',
    token: 'runner-token',
  },
  '/admin/actions/runners/41': {},
  '/actions/workflows/app-graph.yaml/dispatches': { id: 3703, run_number: 2682, jobs: ['run'] },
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
  '/git/commits/204a20c': {
    sha: '204a20cbb3b0bf88',
    commit: {
      message: 'graph: me plugin',
      author: { name: 'Anurag', date: '2026-11-25T13:00:00Z' },
    },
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

const PROMETHEUS_RULES = [
  {
    name: 'graph',
    rules: [
      {
        type: 'alerting',
        name: 'router-down',
        query: 'absent(up{namespace="graph", job="router"} == 1)',
        duration: 120,
        labels: { app: 'graph', namespace: 'graph', severity: 'critical' },
        annotations: { summary: 'graph router has no scrapeable replicas' },
        alerts: [],
        health: 'ok',
        lastError: '',
        lastEvaluation: '2026-12-05T18:00:00Z',
        state: 'inactive',
      },
    ],
  },
  {
    name: 'kubernetes-apps',
    rules: [
      {
        type: 'alerting',
        name: 'KubePodCrashLooping',
        query: 'kube_pod_container_status_waiting_reason > 0',
        duration: 900,
        labels: { severity: 'warning' },
        annotations: {},
        alerts: [
          {
            labels: { alertname: 'KubePodCrashLooping', namespace: 'graph', pod: 'router-1' },
            annotations: { summary: 'Pod is crash looping.' },
            state: 'firing',
            activeAt: '2026-12-05T17:00:00Z',
            value: '1e+00',
          },
          {
            labels: { alertname: 'KubePodCrashLooping', namespace: 'graph', pod: 'router-2' },
            annotations: { summary: 'Pod is crash looping.' },
            state: 'pending',
            activeAt: '2026-12-05T17:30:00Z',
            value: '1e+00',
          },
          {
            labels: { alertname: 'KubePodCrashLooping', namespace: 'spotify', pod: 'web-1' },
            annotations: { summary: 'Pod is crash looping.' },
            state: 'firing',
            activeAt: '2026-12-05T17:00:00Z',
            value: '1e+00',
          },
        ],
        health: 'ok',
        state: 'firing',
      },
      {
        type: 'alerting',
        name: 'KubeJobFailed',
        query: 'kube_job_failed > 0',
        duration: 900,
        labels: { severity: 'warning' },
        annotations: { description: 'Job {{ $labels.namespace }}/{{ $labels.job_name }} failed.' },
        alerts: [
          {
            labels: { alertname: 'KubeJobFailed', namespace: 'graph', job_name: 'upload-1' },
            annotations: { description: 'Job graph/upload-1 failed.' },
            state: 'pending',
            activeAt: '2026-12-05T17:50:00Z',
            value: '1e+00',
          },
        ],
        health: 'ok',
        state: 'inactive',
      },
    ],
  },
];

const LOG_RULES = [
  {
    name: 'graph-graph-logs',
    type: 'vlogs',
    rules: [
      {
        type: 'alerting',
        datasourceType: 'vlogs',
        name: 'router-panics',
        query:
          '_time:5m kubernetes.pod_namespace:="graph" kubernetes.container_name:="router" "panicked" | stats count() panics | filter panics:>0',
        duration: 0,
        labels: { app: 'graph', namespace: 'graph', severity: 'warning' },
        annotations: { summary: 'graph router panicked' },
        alerts: [
          {
            labels: {
              alertname: 'router-panics',
              app: 'graph',
              namespace: 'graph',
              severity: 'warning',
            },
            annotations: { summary: 'graph router panicked' },
            state: 'firing',
            activeAt: '2026-12-05T18:11:31Z',
            value: '1',
          },
        ],
        health: 'ok',
        lastEvaluation: '2026-12-05T18:12:00Z',
        state: 'firing',
      },
    ],
  },
];

// one proxy with an ssh and https frontend, and an https backend with one server down
function haproxy(path: string, query: string) {
  if (path === '/api/v1/query_range') {
    return {
      resultType: 'matrix',
      result: [
        {
          metric: {},
          values: [
            [1764077400, '2'],
            [1764077460, '3'],
          ],
        },
      ],
    };
  }

  const series: [string, Record<string, string>, string][] = [
    ['up{', {}, '1'],
    ['haproxy_process_node', { node: 'k8s-proxy-1' }, '1'],
    ['haproxy_process_build_info', { version: '3.2.25' }, '1'],
    ['haproxy_process_uptime_seconds', {}, '3600'],
    ['haproxy_process_current_connections', {}, '13'],
    ['haproxy_frontend_status', { proxy: 'external-https', state: 'UP' }, '1'],
    ['haproxy_frontend_status', { proxy: 'external-ssh', state: 'UP' }, '1'],
    ['haproxy_frontend_current_sessions', { proxy: 'external-https' }, '11'],
    ['haproxy_frontend_limit_sessions', { proxy: 'external-https' }, '4000'],
    ['haproxy_frontend_denied_connections_total', { proxy: 'external-ssh' }, '51'],
    ['haproxy_frontend_requests_denied_total', { proxy: 'external-https' }, '324'],
    ['haproxy_backend_status', { proxy: 'k8s-envoy-gateway-https', state: 'UP' }, '1'],
    [
      'haproxy_server_status',
      { proxy: 'k8s-envoy-gateway-https', server: 'k8s-1', state: 'UP' },
      '1',
    ],
    [
      'haproxy_server_status',
      { proxy: 'k8s-envoy-gateway-https', server: 'k8s-2', state: 'DOWN' },
      '1',
    ],
    [
      'haproxy_server_check_status',
      { proxy: 'k8s-envoy-gateway-https', server: 'k8s-2', state: 'L4CON' },
      '1',
    ],
    ['haproxy_server_current_sessions', { proxy: 'k8s-envoy-gateway-https', server: 'k8s-1' }, '5'],
  ];
  return {
    resultType: 'vector',
    result: series
      .filter(([name]) => query.includes(name))
      .map(([, metric, value]) => ({ metric, value: [1764077400, value] })),
  };
}

// answers by what the query asks for, and records every query it was sent
export function monitoring() {
  const queries: string[] = [];
  const respond = (body: unknown) =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

  const fetcher = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    const query = url.searchParams.get('query') ?? '';
    queries.push(query);

    if (url.pathname === '/api/v1/rules' && url.searchParams.get('type') === 'record') {
      return respond({
        data: {
          groups: [
            {
              rules: [
                {
                  type: 'recording',
                  name: 'slo:sli_error:ratio_rate14d',
                  query: 'sum(rate(slo:raw_latency[14d]))',
                  labels: { app: 'graph', namespace: 'graph', slo: 'router-latency' },
                },
              ],
            },
          ],
        },
      });
    }

    if (url.pathname === '/api/v1/rules') {
      return respond({ data: { groups: [...PROMETHEUS_RULES, ...LOG_RULES] } });
    }

    if (url.pathname === '/select/logsql/query' && query.includes('edge-proxy')) {
      const rows = [
        {
          reason: 'not_tls',
          client_ip: '203.0.113.7',
          sni: '',
          frontend: 'external-https',
          hits: '12',
        },
        {
          reason: 'rate_limit',
          client_ip: '198.51.100.2',
          sni: '',
          frontend: 'external-ssh',
          hits: '3',
        },
      ];
      return new Response(rows.map((row) => JSON.stringify(row)).join('\n'));
    }

    if (url.pathname === '/select/logsql/query') {
      const entries = [
        { _time: '2025-11-25T13:25:00Z', pod: 'router-6f9c-x2k4q', line: 'error: oldest' },
        { _time: '2025-11-25T13:26:40.000000001Z', pod: 'router-1', line: 'error: newest' },
        { _time: '2025-11-25T13:25:00.5Z', pod: 'router-6f9c-x2k4q', line: 'error: old pod' },
      ];
      return new Response(
        entries
          .map(({ _time, pod, line }) =>
            JSON.stringify({
              _time,
              _msg: line,
              _stream: `{kubernetes.container_name="router",kubernetes.pod_name="${pod}",kubernetes.pod_namespace="graph"}`,
            }),
          )
          .join('\n'),
      );
    }

    if (query.includes('ALERTS{')) {
      const start = Number(url.searchParams.get('start'));
      const firing = (metric: Record<string, string>, minutes: number[]) => ({
        metric,
        values: minutes.map((minute) => [start + minute * 60, '1']),
      });
      return respond({
        data: {
          resultType: 'matrix',
          result: [
            firing({ alertname: 'router-down', app: 'graph', namespace: 'graph' }, [10, 11, 12]),
            firing({ alertname: 'KubeJobFailed', namespace: 'graph', severity: 'warning' }, [0, 1]),
            firing({ alertname: 'KubeJobFailed', namespace: 'spotify' }, [30]),
          ],
        },
      });
    }

    if (query.includes('haproxy')) {
      return respond({ data: haproxy(url.pathname, query) });
    }

    if (query.includes('slo:')) {
      if (url.pathname === '/api/v1/query_range') {
        return respond({
          data: {
            resultType: 'matrix',
            result: [
              {
                metric: {},
                values: [
                  [1764077400, '0.9'],
                  [1764081000, '0.8'],
                ],
              },
            ],
          },
        });
      }

      const slo = (name: string, namespace = 'graph') => ({ app: 'graph', namespace, slo: name });
      const result = query.includes('objective')
        ? [
            { metric: { ...slo('router-latency'), window: '14d' }, value: [1, '0.99'] },
            { metric: { ...slo('router-availability'), window: '7d' }, value: [1, '0.999'] },
            { metric: { ...slo('elsewhere', 'other'), window: '7d' }, value: [1, '0.99'] },
          ]
        : query.includes('7d|14d')
          ? [
              { metric: slo('router-availability'), value: [1, '0.0005'] },
              { metric: slo('elsewhere', 'other'), value: [1, '0.5'] },
            ]
          : query.includes('rate1h')
            ? [
                { metric: slo('router-availability'), value: [1, '0.002'] },
                { metric: slo('router-latency'), value: [1, '0.01'] },
              ]
            : [{ metric: slo('router-availability'), value: [1, '0.001'] }];
      return respond({ data: { resultType: 'vector', result } });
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
    const vector = (result: { metric: Record<string, string>; value: string }[]) =>
      respond({
        data: {
          resultType: 'vector',
          result: result.map(({ metric, value }) => ({ metric, value: [1764077400, value] })),
        },
      });
    if (query.includes('http_server_request_duration_seconds')) {
      const p95 = query.includes('histogram_quantile');
      if (query.includes('graphql_operation_name')) {
        return vector([
          { metric: { graphql_operation_name: 'AppsQuery' }, value: p95 ? '0.05' : '0.5' },
          { metric: { graphql_operation_name: 'LogsTabQuery' }, value: p95 ? '0.2' : '0.1' },
        ]);
      }
      if (query.includes('429')) {
        return vector([]);
      }
      return vector([{ metric: {}, value: p95 ? '0.12' : '3' }]);
    }
    if (query.includes('http_client_request_duration_seconds')) {
      const value = query.includes('histogram_quantile')
        ? '0.03'
        : query.includes('error')
          ? '0.01'
          : '2';
      return vector([{ metric: { subgraph_name: 'bridge' }, value }]);
    }
    if (query.includes('hive_router_supergraph_process')) {
      return vector([{ metric: {}, value: '1' }]);
    }
    if (query.includes('hive_router_graphql_errors_total')) {
      return vector([
        { metric: { code: 'FORBIDDEN' }, value: '0.2' },
        { metric: { code: 'NONE' }, value: '0' },
      ]);
    }
    if (query.includes('envoy_cluster_upstream')) {
      const value = query.includes('histogram_quantile')
        ? 'NaN'
        : query.includes('rq_xx')
          ? '0.5'
          : '4';
      return vector([{ metric: { route: 'graph/graph' }, value }]);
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

export async function stack(annotations?: Record<string, string>) {
  const key = keypair('graph-1');
  const kube = new FakeKube(lists(annotations), texts);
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
      logs: new Logs('https://logs', metrics.fetcher),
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
      lookup: async (hostname: string) => DNS[hostname] ?? [],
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
