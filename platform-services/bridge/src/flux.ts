export const APP_ANNOTATION = 'event.toolkit.fluxcd.io/app';
export const COMMIT_ANNOTATION = 'event.toolkit.fluxcd.io/commit';
export const APP_PATH_ANNOTATION = 'app.ortzi.cloud/path';
export const APP_REPOSITORY_ANNOTATION = 'app.ortzi.cloud/repository';

export interface Condition {
  type: string;
  status: string;
  message?: string;
  reason?: string;
}

export interface Metadata {
  name: string;
  namespace?: string;
  uid?: string;
  resourceVersion?: string;
  ownerReferences?: { kind: string; name: string }[];
  generation?: number;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}

export interface FluxObject {
  metadata: Metadata;
  spec: {
    suspend?: boolean;
    releaseName?: string;
    targetNamespace?: string;
    image?: string;
    imageRepositoryRef?: { name: string };
    path?: string;
  };
  status?: {
    observedGeneration?: number;
    conditions?: Condition[];
    lastAppliedRevision?: string;
    history?: { chartVersion?: string; lastDeployed?: string }[];
    latestRef?: { name?: string; tag?: string };
    lastScanResult?: { scanTime?: string; latestTags?: string[] };
  };
}

export interface ConfigMap {
  metadata: Metadata;
  data?: Record<string, string>;
}

export interface ContainerResources {
  requests?: Record<string, string>;
  limits?: Record<string, string>;
}

interface PodSpec {
  containers?: { name: string; image: string }[];
  initContainers?: { name: string; image: string }[];
}

export interface Workload {
  kind: string;
  metadata: Metadata;
  spec: {
    replicas?: number;
    selector?: { matchLabels?: Record<string, string> };
    template?: { spec?: PodSpec };
    jobTemplate?: { spec?: { template?: { spec?: PodSpec } } };
  };
  status?: {
    readyReplicas?: number;
    updatedReplicas?: number;
    replicas?: number;
    numberReady?: number;
    desiredNumberScheduled?: number;
    observedGeneration?: number;
  };
}

export interface ContainerStatus {
  name: string;
  image?: string;
  imageID?: string;
  ready?: boolean;
  restartCount?: number;
  state?: { waiting?: { reason?: string }; running?: { startedAt?: string } };
  lastState?: { terminated?: { reason?: string; exitCode?: number; finishedAt?: string } };
}

export interface Pod {
  metadata: Metadata;
  spec?: {
    nodeName?: string;
    containers?: { name: string; image: string; resources?: ContainerResources }[];
    volumes?: { persistentVolumeClaim?: { claimName: string } }[];
  };
  status?: {
    phase?: string;
    startTime?: string;
    conditions?: Condition[];
    containerStatuses?: ContainerStatus[];
  };
}

export interface Image {
  repository: string;
  desiredTag?: string;
  policy?: FluxObject;
  scan?: FluxObject;
}

export interface App {
  name: string;
  kustomization: FluxObject;
  kustomizations: FluxObject[];
  releases: FluxObject[];
  images: Image[];
  // where image automation commits the tags, relative to the repository root
  imageValuesPath?: string;
}

export interface Cluster {
  kustomizations: FluxObject[];
  helmReleases: FluxObject[];
  configMaps: ConfigMap[];
  imagePolicies: FluxObject[];
  imageRepositories: FluxObject[];
}

const belongs = (name: string) => (object: FluxObject) =>
  object.metadata.annotations?.[APP_ANNOTATION] === name;

// image.values.yaml is `images:` then `<repository>:` with indented `tag:` and `digest:` lines
export function imageValues(values: string | undefined): Map<string, string> {
  const tags = new Map<string, string>();
  let repository: string | undefined;
  for (const line of values?.split('\n') ?? []) {
    const tag = /^\s{4,}tag:\s+"?([^\s#"]+)/.exec(line);
    if (tag && repository) {
      tags.set(repository, tag[1]!);
      continue;
    }

    const match = /^\s{1,3}([^\s:#][^\s]*):\s*(#.*)?$/.exec(line);
    if (match) {
      repository = match[1]!;
    }
  }
  return tags;
}

export function assemble(name: string, cluster: Cluster): App | undefined {
  const own = cluster.kustomizations.filter(belongs(name));
  const kustomization = own.find((ks) => ks.metadata.name === name);
  if (!kustomization) {
    return undefined;
  }

  const values = cluster.configMaps.find((cm) => cm.metadata.name === `${name}-image-values`);
  const desired = imageValues(values?.data?.['values.yaml']);
  // the configmap is generated beside image.values.yaml in the kustomization that applies it
  const valuesOwner = own.find(
    (ks) => ks.metadata.name === values?.metadata.labels?.['kustomize.toolkit.fluxcd.io/name'],
  );
  const valuesDir = valuesOwner?.spec.path?.replace(/^\.?\/+/, '').replace(/\/+$/, '');
  const scans = cluster.imageRepositories.filter(belongs(name));
  const policies = cluster.imagePolicies.filter(belongs(name));
  const repositories = new Set([
    ...desired.keys(),
    ...scans.map((scan) => scan.spec.image).filter((image): image is string => Boolean(image)),
  ]);

  return {
    name,
    kustomization,
    kustomizations: own.filter((ks) => ks !== kustomization),
    releases: cluster.helmReleases.filter(belongs(name)),
    imageValuesPath: valuesDir ? `kubernetes/${valuesDir}/image.values.yaml` : undefined,
    images: [...repositories].sort().map((repository) => {
      const scan = scans.find((candidate) => candidate.spec.image === repository);
      return {
        repository,
        desiredTag: desired.get(repository),
        scan,
        policy: policies.find(
          (policy) =>
            policy.spec.imageRepositoryRef?.name === scan?.metadata.name ||
            policy.status?.latestRef?.name === repository,
        ),
      };
    }),
  };
}

export const appNames = (cluster: Cluster) =>
  cluster.kustomizations
    .filter((ks) => ks.metadata.annotations?.[APP_ANNOTATION] === ks.metadata.name)
    .map((ks) => ks.metadata.name)
    .sort();

export function ready(object: FluxObject): boolean {
  const condition = object.status?.conditions?.find((c) => c.type === 'Ready');
  return (
    object.status?.observedGeneration === object.metadata.generation && condition?.status === 'True'
  );
}

// flux holds Ready at Unknown while it applies, and only sets False when an attempt fails
export function reconciling(object: FluxObject): boolean {
  if (ready(object)) {
    return false;
  }
  const condition = object.status?.conditions?.find((c) => c.type === 'Ready');
  return condition?.status !== 'False';
}

export const readyMessage = (object: FluxObject) =>
  object.status?.conditions?.find((c) => c.type === 'Ready')?.message;

export const objectsOf = (app: App) => [app.kustomization, ...app.kustomizations, ...app.releases];

export const revision = (app: App) =>
  app.kustomization.metadata.annotations?.[COMMIT_ANNOTATION] ??
  app.kustomization.status?.lastAppliedRevision;

export const appPath = (app: App) => app.kustomization.metadata.annotations?.[APP_PATH_ANNOTATION];

export const sourceRepository = (app: App) =>
  app.kustomization.metadata.annotations?.[APP_REPOSITORY_ANNOTATION];

export const appDirs = (app: App) => {
  const own = appPath(app)?.replace(/\/[^/]+$/, '');
  const manifests = app.kustomization.spec.path?.replace(/^\.\//, '').replace(/\/+$/, '');
  return { own, manifests: manifests ? `kubernetes/${manifests}` : undefined };
};

// a stamped sha, or a git source's `main@sha1:<sha>`; oci digests aren't commits
export const commitOf = (revision: string | undefined) =>
  /^(?:.*@sha1:)?([0-9a-f]{7,40})$/.exec(revision ?? '')?.[1];

export const lastDeployed = (app: App) =>
  app.releases
    .map((release) => release.status?.history?.[0]?.lastDeployed)
    .filter((at): at is string => Boolean(at))
    .sort()
    .at(-1);

// helm stamps its release on what it installs except hooks; flux labels what it applies
export function workloadsFor(app: App, workloads: Workload[]): Workload[] {
  const releases = new Set(
    app.releases.map((r) => `${r.spec.targetNamespace}/${r.spec.releaseName ?? r.metadata.name}`),
  );
  const helmReleases = new Set(
    app.releases.map((r) => `${r.metadata.namespace}/${r.metadata.name}`),
  );
  const kustomizations = new Set(
    [app.kustomization, ...app.kustomizations].map((ks) => ks.metadata.name),
  );

  return workloads.filter(({ metadata }) => {
    const release = metadata.annotations?.['meta.helm.sh/release-name'];
    const namespace = metadata.annotations?.['meta.helm.sh/release-namespace'];
    const hr = metadata.labels?.['helm.toolkit.fluxcd.io/name'];
    const hrNamespace = metadata.labels?.['helm.toolkit.fluxcd.io/namespace'];
    const ks = metadata.labels?.['kustomize.toolkit.fluxcd.io/name'];
    return (
      (release && releases.has(`${namespace}/${release}`)) ||
      (hr && helmReleases.has(`${hrNamespace}/${hr}`)) ||
      (ks && kustomizations.has(ks))
    );
  });
}

export function containerImages(workload: Workload): string[] {
  const pod = workload.spec.template?.spec ?? workload.spec.jobTemplate?.spec?.template?.spec;
  return [...(pod?.containers ?? []), ...(pod?.initContainers ?? [])].map((c) => c.image);
}

export function splitImage(image: string): {
  repository: string;
  tag?: string;
} {
  const at = image.split('@')[0]!;
  const colon = at.lastIndexOf(':');
  return colon > at.lastIndexOf('/')
    ? { repository: at.slice(0, colon), tag: at.slice(colon + 1) }
    : { repository: at };
}

export function replicas(workload: Workload): {
  ready: number;
  desired: number;
} {
  const status = workload.status ?? {};
  if (workload.kind === 'DaemonSet') {
    return {
      ready: status.numberReady ?? 0,
      desired: status.desiredNumberScheduled ?? 0,
    };
  }
  if (workload.kind === 'CronJob' || workload.kind === 'Job') {
    return { ready: 0, desired: 0 };
  }
  return {
    ready: status.readyReplicas ?? 0,
    desired: workload.spec.replicas ?? 1,
  };
}

const selects = (selector: Record<string, string> | undefined, pod: Pod) =>
  selector !== undefined &&
  Object.entries(selector).every(([key, value]) => pod.metadata.labels?.[key] === value);

export function podsOf(workload: Workload, pods: Pod[]): Pod[] {
  const namespace = workload.metadata.namespace ?? 'default';
  return pods.filter(
    (pod) =>
      (pod.metadata.namespace ?? 'default') === namespace &&
      selects(workload.spec.selector?.matchLabels, pod),
  );
}

// imageID is `<repository>@sha256:…`, sometimes behind a docker-pullable:// prefix
export const imageDigest = (status: ContainerStatus | undefined) =>
  /@(sha256:[0-9a-f]{64})$/.exec(status?.imageID ?? '')?.[1];

export function health(pods: Pod[]): {
  restarts: number;
  waitingReason?: string;
} {
  const statuses = pods.flatMap((pod) => pod.status?.containerStatuses ?? []);
  return {
    restarts: statuses.reduce((sum, status) => sum + (status.restartCount ?? 0), 0),
    waitingReason: statuses.map((status) => status.state?.waiting?.reason).find(Boolean),
  };
}

// docker hub images are named with or without docker.io/ (and library/ for official ones)
const canonical = (repository: string) =>
  repository.replace(/^(index\.)?docker\.io\//, '').replace(/^library\//, '');

export const sameRepository = (a: string, b: string) => canonical(a) === canonical(b);

// `tag: version-6.7.14 # {"$imagepolicy": "flux-system:firefly-core:tag"}`, as image automation's setters mark them
// setters pin either a tag (`ns:policy:tag`) or a whole image reference (`ns:policy`, image:tag@digest)
export function setterTags(text: string): Map<string, string> {
  const tags = new Map<string, string>();
  const setter =
    /:\s*"?([^\s"#]+)"?\s*#\s*\{\s*"\$imagepolicy"\s*:\s*"[^":]+:([^":]+)(:tag)?"\s*\}/;
  for (const line of text.split('\n')) {
    const match = setter.exec(line);
    if (!match) {
      continue;
    }

    const [, value, policy, tagOnly] = match;
    const tag = tagOnly ? value : referenceTag(value!);
    if (tag) {
      tags.set(policy!, tag);
    }
  }
  return tags;
}

// the tag of `registry:port/repo:tag@sha256:…`; a colon before the last slash is a port
export function referenceTag(reference: string): string | undefined {
  const name = reference.split('@')[0]!;
  const last = name.slice(name.lastIndexOf('/') + 1);
  const colon = last.indexOf(':');
  return colon >= 0 ? last.slice(colon + 1) : undefined;
}

// v1.0.<n>-<sha7>, as `ortzi app version` tags releases
export const tagSha = (tag: string | undefined) => /-([0-9a-f]{7})$/.exec(tag ?? '')?.[1];
