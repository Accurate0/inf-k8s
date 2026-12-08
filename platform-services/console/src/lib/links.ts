export const FORGEJO = 'https://git.anurag.sh';
export const K8S_REPOSITORY = 'anurag/k8s';
export const FLUX_UI = 'https://flux.ortzi.cloud';
export const GRAFANA = 'https://grafana.ortzi.cloud';
export const PROMETHEUS = 'https://prometheus.ortzi.cloud';
export const ALERTMANAGER = 'https://alertmanager.ortzi.cloud';
export const REGISTRY = 'https://registry.anurag.sh';
export const KANIDM = 'https://idm.anurag.sh';
export const VAULT = 'https://vault.ortzi.cloud';
export const GARAGE_UI = 'https://garage.ortzi.cloud';

export const forgejoCommit = (sha: string, repository = K8S_REPOSITORY) =>
  `${FORGEJO}/${repository}/commit/${sha}`;

export const forgejoCompare = (from: string, to = 'main', repository = K8S_REPOSITORY) =>
  `${FORGEJO}/${repository}/compare/${from}...${to}`;

export const forgejoDir = (path: string, repository = K8S_REPOSITORY) =>
  `${FORGEJO}/${repository}/src/branch/main/${path}`;

export const forgejoActions = (workflow: string, repository = K8S_REPOSITORY) =>
  `${FORGEJO}/${repository}/actions?workflow=${encodeURIComponent(workflow)}`;

export const garageBucket = (bucket: string) =>
  `${GARAGE_UI}/buckets/${encodeURIComponent(bucket)}/objects`;

export const fluxKustomization = (name: string) =>
  `${FLUX_UI}/resource/Kustomization/flux-system/${encodeURIComponent(name)}`;

export const fluxHelmRelease = (name: string) =>
  `${FLUX_UI}/resource/HelmRelease/flux-system/${encodeURIComponent(name)}`;

// harbor's ui loads a project through its api, which takes the project's name as well as its id
export function registryRepository(repository: string): string | null {
  const host = new URL(REGISTRY).host;
  if (!repository.startsWith(`${host}/`)) {
    return null;
  }
  const [project, ...rest] = repository.slice(host.length + 1).split('/');
  if (!project || !rest.length) {
    return null;
  }
  return `${REGISTRY}/harbor/projects/${encodeURIComponent(project)}/repositories/${encodeURIComponent(rest.join('/'))}`;
}

const explore = (query: string, datasource: { type: string; uid: string }) =>
  `${GRAFANA}/explore?schemaVersion=1&panes=${encodeURIComponent(
    JSON.stringify({
      a: {
        datasource: datasource.uid,
        queries: [{ refId: 'A', expr: query, datasource }],
        range: { from: 'now-1h', to: 'now' },
      },
    }),
  )}`;

const LOGS = { type: 'victoriametrics-logs-datasource', uid: 'logs' };
const METRICS = { type: 'prometheus', uid: 'prometheus' };

export const grafanaLogs = (namespace: string, pod?: string) =>
  explore(
    `kubernetes.pod_namespace:=${JSON.stringify(namespace)}${
      pod ? ` kubernetes.pod_name:${JSON.stringify(pod)}*` : ''
    }`,
    LOGS,
  );

export const grafanaLogQuery = (expr: string) => explore(expr, LOGS);

export const prometheusQuery = (expr: string) =>
  `${PROMETHEUS}/vmui/#/?g0.expr=${encodeURIComponent(expr)}`;

export const grafanaMetrics = (namespace: string, pod?: string) =>
  explore(
    `sum by (pod) (rate(container_cpu_usage_seconds_total{namespace="${namespace}"${
      pod ? `, pod=~"${pod}.*"` : ''
    }}[5m]))`,
    METRICS,
  );

// k8s-secrets reads kv/<namespace>/<name>, or kv/<namespace> when the secret is named after it
export function secretPaths(
  namespace: string,
  resource: { name: string; spec: unknown },
): { label: string; path: string }[] {
  const spec = (resource.spec ?? {}) as { generate?: Record<string, unknown> };
  const stored = resource.name === namespace ? namespace : `${namespace}/${resource.name}`;
  return [
    { label: `kv/${stored}`, path: stored },
    ...(spec.generate
      ? [
          {
            label: `kv/${namespace}/generated/${resource.name}`,
            path: `${namespace}/generated/${resource.name}`,
          },
        ]
      : []),
  ];
}

// openbao's ui is vault 1.14's: kv v2 secrets open at /secrets/<mount>/show/<path>
export const openbaoSecret = (path: string) =>
  `${VAULT}/ui/vault/secrets/kv/show/${path.split('/').map(encodeURIComponent).join('/')}`;

export function registryArtifact(repository: string, digest: string): string | null {
  const href = registryRepository(repository);
  return href && `${href}/artifacts-tab/artifacts/${digest}`;
}

export function registryImage(image: string): string | null {
  const [ref = image, digest] = image.split('@');
  const repository = ref.replace(/:[^/:]+$/, '');
  return digest ? registryArtifact(repository, digest) : registryRepository(repository);
}
