import { trace } from '@opentelemetry/api';
import { GraphQLError } from 'graphql';
import { parse } from 'yaml';
import { type Build, delivery } from './delivery.ts';
import {
  type App,
  appNames,
  appDirs,
  appPath,
  assemble,
  type Cluster,
  commitOf,
  type ConfigMap,
  type ContainerResources,
  type ContainerStatus,
  containerImages,
  type FluxObject,
  health,
  type Image,
  imageDigest,
  imageValues,
  lastDeployed,
  type Metadata,
  objectsOf,
  type Pod,
  podsOf,
  ready,
  readyMessage,
  reconciling,
  replicas,
  revision,
  sameRepository,
  setterTags,
  sourceRepository,
  splitImage,
  tagSha,
  type Workload,
  workloadsFor,
} from './flux.ts';
import type {
  Forgejo,
  ForgejoCommitJson,
  ForgejoJobJson,
  ForgejoPullJson,
  ForgejoRepositoryJson,
  ForgejoRunJson,
} from './forgejo.ts';
import { edgeResolvers, type Lookup } from './edge.ts';
import { graphResolvers } from './graph.ts';
import { infraResolvers } from './infra.ts';
import { type Kubernetes, paths } from './kubernetes.ts';
import { type Logs, podPattern } from './logs.ts';
import { parseQuantity, type Prometheus } from './prometheus.ts';
import type { Proxmox, ProxmoxBackupServer } from './proxmox.ts';
import {
  type AlertRule,
  alertPeriods,
  allAlerts,
  appAlerts,
  type AlertSource,
  type RawRule,
} from './rules.ts';
import type { Context, Resolvers } from './schema.ts';
import { changed, updates } from './updates.ts';

export interface Sources {
  kubernetes: Kubernetes;
  forgejo: Forgejo;
  prometheus: Prometheus;
  logs: Logs;
  proxmox?: Proxmox;
  backups?: ProxmoxBackupServer;
  // the repository in-repo apps are built from, by their app-<name>.yaml workflow
  buildRepository: string;
  // images on this host are in the registry subgraph's ledger
  registryHost?: string;
  debounceMs?: number;
  lookup?: Lookup;
}

interface AppModel {
  __typename: 'FluxApp';
  app: App;
}

// where the app's helm releases and kustomizations put their objects
const appNamespaces = (app: App) =>
  new Set(
    [...app.releases, ...app.kustomizations]
      .map((object) => object.spec.targetNamespace)
      .filter((namespace): namespace is string => Boolean(namespace)),
  );

interface AppYaml {
  repository?: string;
  sources?: { type?: string; values?: string | string[] }[];
  resources?: {
    name?: string;
    type?: string;
    gateways?: { gateway?: string; hosts?: string[] }[];
  }[];
}

interface ExternalSecret {
  metadata: Metadata;
  spec?: {
    refreshInterval?: string;
    secretStoreRef?: { name?: string; kind?: string };
    target?: { name?: string };
  };
  status?: {
    refreshTime?: string;
    conditions?: { type: string; status: string; reason?: string; message?: string }[];
  };
}

interface SourceModel {
  repository: string;
  path: string;
  commit?: string;
  text: string;
  spec: AppYaml;
}

interface ImageModel {
  app: App;
  image: Image;
}

interface WorkloadModel {
  workload: Workload;
  pods: Pod[];
}

interface ContainerModel {
  pod: Pod;
  name: string;
  image: string;
  resources?: ContainerResources;
  status?: ContainerStatus;
}

interface ResourcesModel {
  cpu?: number;
  cpuRequest?: number;
  cpuLimit?: number;
  memory?: number;
  memoryPeak?: number;
  memoryRequest?: number;
  memoryLimit?: number;
}

interface CommitModel {
  __typename: 'ForgejoCommit';
  repository: string;
  json: ForgejoCommitJson;
}

interface RunModel {
  __typename: 'ForgejoWorkflowRun';
  repository: string;
  json: ForgejoRunJson;
}

interface JobModel {
  repository: string;
  json: ForgejoJobJson;
}

interface RepositoryModel {
  __typename: 'ForgejoRepository';
  fullName: string;
}

interface PullModel {
  __typename: 'ForgejoPullRequest';
  repository: string;
  json: ForgejoPullJson;
}

interface ImageRef {
  __typename: 'RegistryImage';
  repository: string;
  digest: string;
}

interface ImageRepositoryRef {
  __typename: 'RegistryImageRepository';
  id: string;
}

interface Representation {
  __typename?: string;
  id?: string;
  name?: string;
  repository?: string | { fullName?: string };
  sha?: string;
  runId?: number;
  fullName?: string;
  number?: number;
  digest?: string;
  commits?: TaskCommit[];
  pullRequests?: TaskPull[];
}

interface TaskCommit {
  repository: { fullName: string };
  sha: string;
}

interface TaskPull {
  repository: { fullName: string };
  number: number;
}

interface TaskModel {
  __typename: 'TasksTask';
  id: string;
  commits?: TaskCommit[];
  pullRequests?: TaskPull[];
}

interface KubeEvent {
  metadata: Metadata & { creationTimestamp?: string };
  type?: string;
  reason?: string;
  message?: string;
  count?: number;
  lastTimestamp?: string;
  eventTime?: string;
  series?: { count?: number; lastObservedTime?: string };
  involvedObject: { kind: string; name: string };
}

const RUN_PAGE = 50;
const PULL_PAGE = 50;
const IMAGE_REPOSITORY_ID = 'registry:imageRepository:';
const BUILD_POLL_MS = 15_000;
const LIVE_BUILD_POLL_MS = 5_000;
const BUILD_ACTIVE = ['running', 'waiting', 'blocked'];
const RESTARTABLE = new Set(['Deployment', 'StatefulSet', 'DaemonSet']);
const FAILED = ['failure', 'cancelled'];

const ALERT_RETENTION_SECONDS = 14 * 24 * 3600;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const userError = (message: string, code = 'BAD_USER_INPUT') =>
  new GraphQLError(message, { extensions: { code } });

const seconds = (name: string, value: string) => {
  const at = Date.parse(value);
  if (Number.isNaN(at)) {
    throw userError(`${name} is not a date and time`);
  }
  return Math.floor(at / 1000);
};

function audit({ principal }: Context, mutation: string, args: Record<string, unknown>) {
  trace.getActiveSpan()?.setAttribute('enduser.id', principal.subject);
  console.log(`${principal.subject} ${mutation} ${JSON.stringify(args)}`);
}

// forgejo:<node>:<owner>/<repo>:<id>
function forgejoKey(id: string): { node: string; repository: string; key: string } | undefined {
  const [service, node, ...rest] = id.split(':');
  const joined = rest.join(':');
  const split = joined.lastIndexOf(':');
  if (service !== 'forgejo' || !node || split < 0) {
    return undefined;
  }
  return { node, repository: joined.slice(0, split), key: joined.slice(split + 1) };
}

const eventSeenAt = (event: KubeEvent) =>
  event.lastTimestamp ??
  event.series?.lastObservedTime ??
  event.eventTime ??
  event.metadata.creationTimestamp;

export function resolvers(sources: Sources): Resolvers {
  const { kubernetes, forgejo, prometheus, logs } = sources;
  const registryHost = sources.registryHost ?? 'registry.anurag.sh';
  const debounceMs = sources.debounceMs ?? 1_000;

  const cluster = async (): Promise<Cluster> => {
    const [kustomizations, helmReleases, configMaps, imagePolicies, imageRepositories] =
      await Promise.all([
        kubernetes.list<FluxObject>(paths.kustomizations),
        kubernetes.list<FluxObject>(paths.helmReleases),
        kubernetes.list<ConfigMap>(paths.configMaps),
        kubernetes.list<FluxObject>(paths.imagePolicies),
        kubernetes.list<FluxObject>(paths.imageRepositories),
      ]);
    return {
      kustomizations,
      helmReleases,
      configMaps,
      imagePolicies,
      imageRepositories,
    };
  };

  const workloads = async (namespace?: string): Promise<Workload[]> => {
    const lists = await Promise.all(
      paths.workloads.map(async ({ kind, path }) =>
        (await kubernetes.list<Workload>(path))
          .filter((workload) => !namespace || workload.metadata.namespace === namespace)
          .map((workload) => ({ ...workload, kind })),
      ),
    );
    return lists.flat();
  };

  const withPods = async (list: Workload[]): Promise<WorkloadModel[]> => {
    const pods = await kubernetes.list<Pod>(paths.pods);
    return list.map((workload) => ({ workload, pods: podsOf(workload, pods) }));
  };

  const appWorkloads = async (app: App) => withPods(workloadsFor(app, await workloads()));

  const containers = (pod: Pod): ContainerModel[] =>
    (pod.spec?.containers ?? []).map(({ name, image, resources }) => ({
      pod,
      name,
      image,
      resources,
      status: pod.status?.containerStatuses?.find((status) => status.name === name),
    }));

  const containerResources = async ({
    pod,
    name,
    resources,
  }: ContainerModel): Promise<ResourcesModel> => {
    const usage = (await prometheus.namespaceUsage(pod.metadata.namespace ?? 'default')).get(
      `${pod.metadata.name}/${name}`,
    );
    return {
      ...usage,
      cpuRequest: parseQuantity(resources?.requests?.cpu),
      cpuLimit: parseQuantity(resources?.limits?.cpu),
      memoryRequest: parseQuantity(resources?.requests?.memory),
      memoryLimit: parseQuantity(resources?.limits?.memory),
    };
  };

  const summed = (list: ResourcesModel[]): ResourcesModel | null => {
    const total: ResourcesModel = {};
    for (const resources of list) {
      for (const [key, value] of Object.entries(resources) as [keyof ResourcesModel, number?][]) {
        if (value !== undefined) {
          total[key] = (total[key] ?? 0) + value;
        }
      }
    }
    return Object.keys(total).length ? total : null;
  };

  const registryPath = (repository: string) =>
    repository.startsWith(`${registryHost}/`)
      ? repository.slice(registryHost.length + 1)
      : undefined;

  const registryImage = (image: string, digest: string | undefined) => {
    const repository = registryPath(splitImage(image).repository);
    return repository && digest ? { repository, digest } : null;
  };

  const runsImage = (pod: Pod, repository: string, digest: string) =>
    containers(pod).some((container) => {
      const found = registryImage(container.image, imageDigest(container.status));
      return found?.repository === repository && found.digest === digest;
    });

  const imageWorkloads = async ({ repository, digest }: ImageRef) =>
    (await withPods(await workloads())).filter(({ pods }) =>
      pods.some((pod) => runsImage(pod, repository, digest)),
    );

  const allApps = async () => {
    const state = await cluster();
    return appNames(state).flatMap((name) => {
      const found = assemble(name, state);
      return found ? [found] : [];
    });
  };

  const alertRules = async (): Promise<{ source: AlertSource; rules: RawRule[] }[]> => {
    // vmalert evaluates the log rules too, and tags each rule with its datasource
    const rules = await prometheus.alertRules();
    return [
      { source: 'PROMETHEUS', rules: rules.filter((rule) => rule.datasourceType !== 'vlogs') },
      { source: 'LOKI', rules: rules.filter((rule) => rule.datasourceType === 'vlogs') },
    ];
  };

  // the declaring app by the rule's app label, and each alert's app by the namespace it fired in
  const attribute = (rules: AlertRule[], apps: App[]) => {
    const byName = new Map(apps.map((found) => [found.name, found]));
    const byNamespace = new Map<string, App>();
    for (const found of apps) {
      for (const namespace of appNamespaces(found)) {
        if (!byNamespace.has(namespace)) {
          byNamespace.set(namespace, found);
        }
      }
    }

    const model = (found?: App) => (found ? app(found) : null);

    return rules.map((rule) => ({
      ...rule,
      fluxApp: model(rule.app ? byName.get(rule.app) : undefined),
      instances: rule.instances.map((instance) => ({
        ...instance,
        fluxApp: model(instance.namespace ? byNamespace.get(instance.namespace) : undefined),
      })),
    }));
  };

  // the app whose kustomizations applied an object, by the label flux stamps on it
  const appByKustomization = (apps: App[], object: { metadata: Metadata }) => {
    const name = object.metadata.labels?.['kustomize.toolkit.fluxcd.io/name'];
    const found = name
      ? apps.find((candidate) =>
          [candidate.kustomization, ...candidate.kustomizations].some(
            (ks) => ks.metadata.name === name,
          ),
        )
      : undefined;
    return found ? app(found) : null;
  };

  const kustomizationApp = async (object: { metadata: Metadata }) =>
    appByKustomization(await allApps(), object);

  // flux labels what each helm release and kustomization applies with its owner's name
  const objectApp = async (object: { metadata: Metadata }) => {
    const labels = object.metadata.labels ?? {};
    const release = labels['helm.toolkit.fluxcd.io/name'];
    const kustomization = labels['kustomize.toolkit.fluxcd.io/name'];
    const found = (await allApps()).find(
      (candidate) =>
        (release !== undefined &&
          candidate.releases.some((owned) => owned.metadata.name === release)) ||
        (kustomization !== undefined &&
          [candidate.kustomization, ...candidate.kustomizations].some(
            (owned) => owned.metadata.name === kustomization,
          )),
    );
    return found ? app(found) : null;
  };

  const workloadApp = async (workload: Workload) => {
    const found = (await allApps()).find(
      (candidate) => workloadsFor(candidate, [workload]).length > 0,
    );
    return found ? app(found) : null;
  };

  // every pod's app, rebuilt at most once a second since one query asks for it per pod;
  // postgres pods belong to a cnpg cluster rather than a workload, so they take the cluster's app
  let podIndex: { at: number; value: Promise<Map<string, AppModel>> } | undefined;
  const podApp = async (pod: Pod) => {
    if (!podIndex || Date.now() - podIndex.at > 1_000) {
      const value = (async () => {
        const [apps, all, list, clusters] = await Promise.all([
          allApps(),
          workloads(),
          kubernetes.list<Pod>(paths.pods),
          kubernetes.list<{ metadata: Metadata }>(paths.cnpgClusters).catch(() => []),
        ]);
        const index = new Map<string, AppModel>();
        for (const found of apps) {
          for (const workload of workloadsFor(found, all)) {
            for (const owned of podsOf(workload, list)) {
              index.set(owned.metadata.uid ?? owned.metadata.name, app(found));
            }
          }
        }

        for (const cluster of clusters) {
          const owner = appByKustomization(apps, cluster);
          if (!owner) {
            continue;
          }
          for (const owned of list) {
            if (
              owned.metadata.namespace === cluster.metadata.namespace &&
              owned.metadata.ownerReferences?.some(
                (ref) => ref.kind === 'Cluster' && ref.name === cluster.metadata.name,
              )
            ) {
              index.set(owned.metadata.uid ?? owned.metadata.name, owner);
            }
          }
        }
        return index;
      })();
      podIndex = { at: Date.now(), value };
      value.catch(() => (podIndex = undefined));
    }
    return (await podIndex.value).get(pod.metadata.uid ?? pod.metadata.name) ?? null;
  };

  const imageApps = async ({ repository, digest }: ImageRef) => {
    const [apps, all, pods] = await Promise.all([
      allApps(),
      workloads(),
      kubernetes.list<Pod>(paths.pods),
    ]);
    return apps
      .filter((candidate) =>
        workloadsFor(candidate, all).some((workload) =>
          podsOf(workload, pods).some((pod) => runsImage(pod, repository, digest)),
        ),
      )
      .map(app);
  };

  const runningTags = async ({ app, image }: ImageModel) =>
    [
      ...new Set(
        workloadsFor(app, await workloads())
          .flatMap(containerImages)
          .map(splitImage)
          .filter((parsed) => sameRepository(parsed.repository, image.repository) && parsed.tag)
          .map((parsed) => parsed.tag!),
      ),
    ].sort();

  const latestBuild = async (app: App): Promise<RunModel | undefined> => {
    const workflow = `app-${app.name}.yaml`;
    const json = (await forgejo.runs(sources.buildRepository, RUN_PAGE)).find(
      (run) => run.workflow_id === workflow && (run.prettyref ?? 'main') === 'main',
    );
    return (
      json && {
        __typename: 'ForgejoWorkflowRun',
        repository: sources.buildRepository,
        json,
      }
    );
  };

  const commit = async (repository: string, sha: string): Promise<CommitModel | undefined> => {
    const json = await forgejo.commit(repository, sha);
    return json && { __typename: 'ForgejoCommit', repository, json };
  };

  const repositoryRef = (fullName: string): RepositoryModel => ({
    __typename: 'ForgejoRepository',
    fullName,
  });

  const repositoryOf = async (fullName: string) =>
    (await forgejo.repository(fullName)) ? repositoryRef(fullName) : null;

  const repositoryJson = async (fullName: string): Promise<ForgejoRepositoryJson> => {
    const json = await forgejo.repository(fullName);
    if (!json) {
      throw userError(`no repository ${fullName}`, 'NOT_FOUND');
    }
    return json;
  };

  const pull =
    (repository: string) =>
    (json: ForgejoPullJson): PullModel => ({
      __typename: 'ForgejoPullRequest',
      repository,
      json,
    });

  const pullOf = async (repository: string, number: number) => {
    const json = await forgejo.pull(repository, number);
    return json ? pull(repository)(json) : null;
  };

  const runsOf = async (repository: string, sha: string) =>
    (await forgejo.runsAt(repository, sha, RUN_PAGE)).map(run(repository));

  const run =
    (repository: string) =>
    (json: ForgejoRunJson): RunModel => ({
      __typename: 'ForgejoWorkflowRun',
      repository,
      json,
    });

  const stages = new WeakMap<
    ImageModel,
    ReturnType<typeof delivery> | Promise<ReturnType<typeof delivery>>
  >();
  const stageOf = (model: ImageModel) => {
    let result = stages.get(model);
    if (!result) {
      result = (async () => {
        const build = model.image.policy ? await latestBuild(model.app) : undefined;
        const failedJob =
          build && FAILED.includes(build.json.status)
            ? (await forgejo.jobs(build.repository, build.json.id)).find((job) =>
                FAILED.includes(job.status),
              )?.name
            : undefined;
        const buildInfo: Build | undefined = build && {
          number: build.json.index_in_repo,
          sha: build.json.commit_sha,
          status: build.json.status,
          stoppedAt: build.json.stopped ?? undefined,
          failedJob,
        };
        const models = await appWorkloads(model.app);
        return delivery({
          selectedTag: model.image.policy?.status?.latestRef?.tag,
          committedTag: await committedOf(model),
          desiredTag: await desiredOf(model),
          runningTags: await runningTags(model),
          lastScanAt: model.image.scan?.status?.lastScanResult?.scanTime,
          build: buildInfo,
          workloads: models.map(({ workload, pods }) => ({
            name: `${workload.kind.toLowerCase()}/${workload.metadata.name}`,
            ...replicas(workload),
            ...health(pods),
          })),
        });
      })();
      stages.set(model, result);
    }
    return result;
  };

  const buildRepositoryOf = (target: App) => sourceRepository(target) ?? sources.buildRepository;

  const app = (value: App): AppModel => ({ __typename: 'FluxApp', app: value });

  const defaultBranch = async (repository: string) =>
    (await forgejo.repository(repository))?.default_branch ?? 'main';

  // tracked third-party images pin their tag with a setter in the helm values app.yaml names
  const valuesTags = async (target: App, ref?: string): Promise<Map<string, string>> => {
    const source = await appSource(target);
    if (!source) {
      return new Map();
    }
    const dir = source.path.replace(/app\.yaml$/, '');
    const files = (source.spec.sources ?? [])
      .filter((s) => s.type === 'helm')
      .flatMap((s) => (Array.isArray(s.values) ? s.values : s.values ? [s.values] : []));
    const texts = await Promise.all(
      files.map((file) =>
        forgejo.file(source.repository, `${dir}${file}`, ref ?? source.commit ?? 'main'),
      ),
    );
    return new Map(texts.flatMap((text) => (text ? [...setterTags(text)] : [])));
  };

  // read from main rather than the applied configmap, so a commit flux hasn't applied yet still counts
  const committedOf = async ({ app, image }: ImageModel) => {
    if (!app.imageValuesPath) {
      const policy = image.policy?.metadata.name;
      return policy
        ? (await valuesTags(app, await defaultBranch(sources.buildRepository))).get(policy)
        : undefined;
    }
    const text = await forgejo
      .file(
        sources.buildRepository,
        app.imageValuesPath,
        await defaultBranch(sources.buildRepository),
      )
      .catch(() => undefined);
    return text ? imageValues(text).get(image.repository) : undefined;
  };

  const desiredOf = async ({ app, image }: ImageModel) => {
    if (image.desiredTag) {
      return image.desiredTag;
    }
    const policy = image.policy?.metadata.name;
    return policy ? (await valuesTags(app)).get(policy) : undefined;
  };

  const appSource = async (target: App): Promise<SourceModel | null> => {
    const path = appPath(target);
    if (!path) {
      return null;
    }

    const repository = sources.buildRepository;
    const commit = commitOf(revision(target));
    const text = await forgejo.file(repository, path, commit ?? (await defaultBranch(repository)));
    if (text === undefined) {
      return null;
    }

    let spec: AppYaml = {};
    try {
      spec = (parse(text) as AppYaml | null) ?? {};
    } catch {
      // the yaml text is still worth showing when it doesn't parse
    }
    return { repository, path, commit, text, spec };
  };

  // commits to the app's own directory and its manifests, newest first; flux has applied those
  // committed no later than the commit stamped on the app, which hand-written apps don't carry
  const appHistory = async (target: App, limit: number) => {
    const repository = sources.buildRepository;
    const branch = await defaultBranch(repository);
    const { own, manifests } = appDirs(target);

    const [ownCommits, manifestCommits] = await Promise.all([
      own ? forgejo.commits(repository, branch, own, limit) : [],
      manifests ? forgejo.commits(repository, branch, manifests, limit) : [],
    ]);

    const applied = commitOf(revision(target));
    const appliedAt = applied
      ? (await forgejo.commit(repository, applied))?.commit.committer?.date
      : undefined;

    const changes = new Map<string, { json: ForgejoCommitJson; kind: string }>();
    for (const json of manifestCommits) {
      const title = json.commit.message.split('\n')[0] ?? '';
      changes.set(json.sha, { json, kind: /^deploy\b/.test(title) ? 'deploy' : 'manifest' });
    }
    for (const json of ownCommits) {
      changes.set(json.sha, { json, kind: 'source' });
    }

    const at = (json: ForgejoCommitJson) => json.commit.committer?.date ?? json.commit.author?.date;

    return [...changes.values()]
      .sort((a, b) => (at(b.json) ?? '').localeCompare(at(a.json) ?? ''))
      .slice(0, limit)
      .map(({ json, kind }) => {
        const committedAt = at(json);
        return {
          sha: json.sha,
          title: json.commit.message.split('\n')[0] ?? '',
          author: json.commit.author?.name ?? null,
          committedAt: committedAt ?? null,
          url: json.html_url ?? `${forgejo.publicUrl}/${repository}/commit/${json.sha}`,
          kind,
          live:
            appliedAt && committedAt
              ? new Date(committedAt).getTime() <= new Date(appliedAt).getTime()
              : null,
        };
      });
  };

  // an app built from its own repository has that repository's forgejo twin, a github mirror of it;
  // one built here gets the open pull requests that touch its directory
  const appPulls = async (target: App) => {
    const source = await appSource(target);
    const external = source?.spec.repository;

    if (external) {
      const name = external.replace(/\/+$/, '').split('/').pop();
      const owner = sources.buildRepository.split('/')[0];
      const repository = `${owner}/${name}`;
      if (!name || !(await forgejo.repository(repository))) {
        return [];
      }

      return (await forgejo.pulls(repository, 'open', PULL_PAGE)).map(pull(repository));
    }

    const own = appPath(target)?.replace(/\/[^/]+$/, '');
    if (!own) {
      return [];
    }

    const repository = sources.buildRepository;
    const open = await forgejo.pulls(repository, 'open', PULL_PAGE);
    const touching = await Promise.all(
      open.map(async (json) =>
        (await forgejo.pullFiles(repository, json.number)).some((file) =>
          file.startsWith(`${own}/`),
        ),
      ),
    );
    return open.filter((_, index) => touching[index]).map(pull(repository));
  };

  // flux labels what each helm release and kustomization applies with its owner's name
  const appSecrets = async (target: App) => {
    const releases = new Set(target.releases.map((release) => release.metadata.name));
    const kustomizations = new Set(
      [target.kustomization, ...target.kustomizations].map((ks) => ks.metadata.name),
    );

    return (await kubernetes.list<ExternalSecret>(paths.externalSecrets))
      .filter((secret) => {
        const labels = secret.metadata.labels ?? {};
        const release = labels['helm.toolkit.fluxcd.io/name'];
        const kustomization = labels['kustomize.toolkit.fluxcd.io/name'];
        return (
          (release !== undefined && releases.has(release)) ||
          (kustomization !== undefined && kustomizations.has(kustomization))
        );
      })
      .sort((a, b) => a.metadata.name.localeCompare(b.metadata.name))
      .map((secret) => {
        const ready = secret.status?.conditions?.find((c) => c.type === 'Ready');
        return {
          name: secret.metadata.name,
          namespace: secret.metadata.namespace ?? 'default',
          secretName: secret.spec?.target?.name ?? secret.metadata.name,
          store: secret.spec?.secretStoreRef?.name ?? null,
          storeKind: secret.spec?.secretStoreRef?.kind ?? null,
          ready: ready?.status === 'True',
          reason: ready?.reason ?? null,
          message: ready?.message ?? null,
          refreshedAt: secret.status?.refreshTime ?? null,
          refreshInterval: secret.spec?.refreshInterval ?? null,
        };
      });
  };

  const findApp = async (name: string) => {
    const found = assemble(name, await cluster());
    return found ? app(found) : null;
  };

  const changeable = async (name: string) => {
    if (name === 'flux-system') {
      throw userError('flux-system is not changed through the graph', 'FORBIDDEN');
    }
    return assemble(name, await cluster());
  };

  // the k8s automation pushes main-labelled policies to main; each app's own opens a pull request
  const automationsFor = (target: App) =>
    new Set(
      target.images.flatMap(({ policy }) =>
        policy
          ? [
              policy.metadata.labels?.['image-automation.ortzi.cloud/push'] === 'pull-request'
                ? `${target.name}-images`
                : 'k8s',
            ]
          : [],
      ),
    );

  const updateImages = async (target: App) => {
    const stamp = {
      metadata: { annotations: { 'reconcile.fluxcd.io/requestedAt': new Date().toISOString() } },
    };
    for (const { scan } of target.images) {
      if (scan) {
        await kubernetes.patch(paths.imageRepository(scan.metadata.name), stamp);
      }
    }
    for (const name of automationsFor(target)) {
      await kubernetes.patch(paths.imageUpdateAutomation(name), stamp);
    }
  };

  const requestReconcile = (target: App) =>
    kubernetes.patch(paths.fluxObject('kustomizations', target.name), {
      metadata: { annotations: { 'reconcile.fluxcd.io/requestedAt': new Date().toISOString() } },
    });

  // as `ortzi app autosync`: every kustomization and helm release of the app
  const setSuspended = async (target: App, suspend: boolean) => {
    for (const ks of [target.kustomization, ...target.kustomizations]) {
      await kubernetes.patch(paths.fluxObject('kustomizations', ks.metadata.name), {
        spec: { suspend },
      });
    }
    for (const release of target.releases) {
      await kubernetes.patch(paths.fluxObject('helmreleases', release.metadata.name), {
        spec: { suspend },
      });
    }
  };

  const runById = async (id: string) => {
    const parsed = forgejoKey(id);
    if (parsed?.node !== 'run' || !/^\d+$/.test(parsed.key)) {
      throw userError(`${id} is not a ForgejoWorkflowRun id`);
    }
    return { repository: parsed.repository, run: Number(parsed.key) };
  };

  const freshRun = async (repository: string, id: number) => {
    const json = await forgejo.run(repository, id);
    return json ? run(repository)(json) : null;
  };

  const commitRuns = async ({ repository, sha }: TaskCommit): Promise<RunModel[]> => {
    const found = await commit(repository.fullName, sha);
    return found ? runsOf(repository.fullName, found.json.sha) : [];
  };

  const pullRuns = async ({ repository, number }: TaskPull): Promise<RunModel[]> => {
    const found = await forgejo.pull(repository.fullName, number);
    return found ? runsOf(repository.fullName, found.head.sha) : [];
  };

  const taskRuns = async ({ commits = [], pullRequests = [] }: TaskModel): Promise<RunModel[]> => {
    const found = await Promise.all([
      ...commits.map((target) => commitRuns(target).catch((): RunModel[] => [])),
      ...pullRequests.map((target) => pullRuns(target).catch((): RunModel[] => [])),
    ]);

    const unique = new Map<string, RunModel>();
    for (const model of found.flat()) {
      unique.set(`${model.repository}:${model.json.id}`, model);
    }

    const at = ({ json }: RunModel) => json.started ?? '';
    return [...unique.values()].sort((a, b) => at(b).localeCompare(at(a)) || b.json.id - a.json.id);
  };

  const appFingerprint = async (target: App) => {
    const models = await appWorkloads(target);
    const build = target.images.some((image) => image.policy)
      ? await latestBuild(target)
      : undefined;
    const active = !!build && BUILD_ACTIVE.includes(build.json.status);
    const jobs = active ? await forgejo.jobs(build.repository, build.json.id) : [];
    const fingerprint = JSON.stringify([
      objectsOf(target).map((object) => object.metadata.resourceVersion),
      target.images.map((image) => [
        image.desiredTag,
        image.policy?.metadata.resourceVersion,
        image.scan?.metadata.resourceVersion,
      ]),
      models.map(({ workload, pods }) => [
        workload.metadata.resourceVersion,
        pods.map((pod) => pod.metadata.resourceVersion),
      ]),
      build && [build.json.id, build.json.status],
      jobs.map((job) => [job.id, job.status]),
    ]);
    return { fingerprint, active };
  };

  const entity = async (representation: Representation) => {
    const { __typename: type, id = '' } = representation;
    const owner =
      typeof representation.repository === 'object'
        ? representation.repository.fullName
        : undefined;
    const [service, node, ...rest] = id.split(':');
    const key = rest.join(':');
    const parsed = forgejoKey(id);

    switch (type) {
      case 'FluxApp':
        if (representation.name !== undefined) {
          return findApp(representation.name);
        }
        return service === 'flux' && node === 'app' ? findApp(key) : null;
      case 'ForgejoCommit':
        if (owner !== undefined && representation.sha !== undefined) {
          return (await commit(owner, representation.sha)) ?? null;
        }
        return parsed?.node === 'commit'
          ? ((await commit(parsed.repository, parsed.key)) ?? null)
          : null;
      case 'ForgejoWorkflowRun':
        if (owner !== undefined && representation.runId !== undefined) {
          return freshRun(owner, representation.runId);
        }
        return parsed?.node === 'run' ? freshRun(parsed.repository, Number(parsed.key)) : null;
      case 'ForgejoRepository':
        if (representation.fullName !== undefined) {
          return repositoryRef(representation.fullName);
        }
        return service === 'forgejo' && node === 'repository' && key ? repositoryOf(key) : null;
      case 'ForgejoPullRequest':
        if (owner !== undefined && representation.number !== undefined) {
          return pullOf(owner, representation.number);
        }
        return parsed?.node === 'pullRequest' && /^\d+$/.test(parsed.key)
          ? pullOf(parsed.repository, Number(parsed.key))
          : null;
      case 'RegistryImage':
        return typeof representation.repository === 'string' && representation.digest !== undefined
          ? {
              __typename: type,
              repository: representation.repository,
              digest: representation.digest,
            }
          : null;
      case 'RegistryImageRepository':
        return id.startsWith(IMAGE_REPOSITORY_ID) ? { __typename: type, id } : null;
      case 'TasksTask':
        return id
          ? {
              __typename: type,
              id,
              commits: representation.commits ?? [],
              pullRequests: representation.pullRequests ?? [],
            }
          : null;
      default:
        return null;
    }
  };

  const base: Resolvers = {
    Query: {
      fluxApps: async () => {
        const state = await cluster();
        return appNames(state).flatMap((name) => {
          const found = assemble(name, state);
          return found ? [app(found)] : [];
        });
      },
      fluxApp: (_, { name }: { name: string }) => findApp(name),
      fluxAppAlerts: async (_, { active }: { active: boolean }) => {
        const [rules, apps] = await Promise.all([alertRules(), allApps()]);
        return attribute(allAlerts(rules, active), apps);
      },
      fluxAppAlertHistory: async (
        _,
        args: { app?: string | null; since: string; until?: string | null },
      ) => {
        const now = Math.floor(Date.now() / 1000);
        const end = Math.min(args.until ? seconds('until', args.until) : now, now);
        const start = Math.max(seconds('since', args.since), now - ALERT_RETENTION_SECONDS);
        if (start >= end) {
          return [];
        }

        const [{ step, series }, apps] = await Promise.all([
          prometheus.firing(start, end),
          allApps(),
        ]);
        const named = (name?: string | null) =>
          name ? apps.find((found) => found.name === name) : undefined;
        const deploysTo = (namespace: string | undefined, found?: App) =>
          Boolean(namespace && found && appNamespaces(found).has(namespace));

        const wanted = named(args.app);
        const mine = args.app
          ? series.filter(
              (alert) =>
                alert.app === args.app || (!named(alert.app) && deploysTo(alert.namespace, wanted)),
            )
          : series;

        return alertPeriods(mine, start, end, step).map((period) => {
          const owner =
            wanted ?? named(period.app) ?? apps.find((found) => deploysTo(period.namespace, found));
          return { ...period, fluxApp: owner ? app(owner) : null };
        });
      },
      kubernetesWorkloads: async (_, { namespace }: { namespace: string }) =>
        withPods(await workloads(namespace)),
      forgejoCommit: (_, { repository, sha }: { repository: string; sha: string }) =>
        commit(repository, sha),
      forgejoWorkflowRuns: async (
        _,
        { repository, workflow, limit }: { repository: string; workflow?: string; limit: number },
      ) =>
        (await forgejo.runs(repository, RUN_PAGE))
          .filter((json) => !workflow || json.workflow_id === workflow)
          .slice(0, clamp(limit, 1, RUN_PAGE))
          .map(run(repository)),
      forgejoRepository: (_, { fullName }: { fullName: string }) => repositoryOf(fullName),
      forgejoPullRequest: (_, { repository, number }: { repository: string; number: number }) =>
        pullOf(repository, number),
      forgejoWorkflowQueuedJobs: async (_, { labels }: { labels?: string[] | null }) =>
        (await forgejo.queuedJobs(labels ?? [])).map((job) => ({
          id: String(job.id),
          name: job.name,
          handle: job.handle || null,
          runsOn: job.runs_on ?? [],
          url: job.html_url ?? null,
          runId: job.run_id,
          // owner/repo from https://host/owner/repo/actions/runs/...
          repository: /^https?:\/\/[^/]+\/([^/]+\/[^/]+)\/actions\//.exec(job.html_url ?? '')?.[1],
        })),
      _entities: (_, { representations }: { representations: Representation[] }) =>
        Promise.all(representations.map(entity)),
      _service: () => ({ sdl: '' }),
    },

    Mutation: {
      fluxReconcile: async (_, args: { name: string }, context: Context) => {
        audit(context, 'fluxReconcile', args);
        const found = await changeable(args.name);
        if (!found) {
          return null;
        }
        await requestReconcile(found);
        return findApp(args.name);
      },
      fluxUpdateImages: async (_, args: { name: string }, context: Context) => {
        audit(context, 'fluxUpdateImages', args);
        const found = await changeable(args.name);
        if (!found) {
          return null;
        }
        await updateImages(found);
        return findApp(args.name);
      },
      fluxSuspend: async (_, args: { name: string }, context: Context) => {
        audit(context, 'fluxSuspend', args);
        const found = await changeable(args.name);
        if (!found) {
          return null;
        }
        await setSuspended(found, true);
        return findApp(args.name);
      },
      fluxResume: async (_, args: { name: string }, context: Context) => {
        audit(context, 'fluxResume', args);
        const found = await changeable(args.name);
        if (!found) {
          return null;
        }
        await setSuspended(found, false);
        await requestReconcile(found);
        return findApp(args.name);
      },
      kubernetesRestart: async (
        _,
        args: { namespace: string; kind: string; name: string },
        context: Context,
      ) => {
        audit(context, 'kubernetesRestart', args);
        const path = paths.workload(args.namespace, args.kind, args.name);
        if (!path || !RESTARTABLE.has(args.kind)) {
          throw userError(`only ${[...RESTARTABLE].join(', ')} restart`);
        }
        await kubernetes.patch(path, {
          spec: {
            template: {
              metadata: {
                annotations: { 'kubectl.kubernetes.io/restartedAt': new Date().toISOString() },
              },
            },
          },
        });
        const found = (await workloads(args.namespace)).find(
          (workload) => workload.kind === args.kind && workload.metadata.name === args.name,
        );
        return found ? (await withPods([found]))[0] : null;
      },
      forgejoWorkflowRerun: async (_, args: { id: string }, context: Context) => {
        audit(context, 'forgejoWorkflowRerun', args);
        const { repository, run: id } = await runById(args.id);
        await forgejo.act(repository, id, 'rerun');
        return freshRun(repository, id);
      },
      forgejoWorkflowCancel: async (_, args: { id: string }, context: Context) => {
        audit(context, 'forgejoWorkflowCancel', args);
        const { repository, run: id } = await runById(args.id);
        await forgejo.act(repository, id, 'cancel');
        return freshRun(repository, id);
      },
      forgejoWorkflowRun: async (
        _,
        args: { repository: string; workflow: string; ref?: string | null },
        context: Context,
      ) => {
        audit(context, 'forgejoWorkflowRun', args);
        const ref = args.ref ?? (await forgejo.repository(args.repository))?.default_branch;
        if (!ref) {
          throw userError(`${args.repository} not found`);
        }
        const id = await forgejo.dispatch(args.repository, args.workflow, ref);
        return freshRun(args.repository, id);
      },
      forgejoRunnerRegister: async (_, args: { name: string }, context: Context) => {
        audit(context, 'forgejoRunnerRegister', args);
        const suffix = args.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').slice(0, 48);
        if (!/[a-z0-9]/.test(suffix)) {
          throw userError('name needs a letter or digit');
        }
        const name = `ortzi-ci-${suffix}`;
        const runner = await forgejo.registerRunner(
          name,
          `ephemeral runner from ortzi ci run, for ${context.principal.subject}`,
        );
        return {
          id: String(runner.id),
          name,
          uuid: runner.uuid,
          token: runner.token,
          url: forgejo.publicUrl,
        };
      },
      forgejoRunnerDelete: async (_, args: { id: string }, context: Context) => {
        audit(context, 'forgejoRunnerDelete', args);
        const id = Number(args.id);
        if (!Number.isSafeInteger(id) || id <= 0) {
          throw userError(`${args.id} is not a runner id`);
        }
        await forgejo.deleteRunner(id);
        return true;
      },
    },

    Subscription: {
      fluxAppUpdates: (_, { name }: { name: string }) => {
        const fresh = changed<AppModel>();
        let building = false;
        return updates(
          async () => {
            const found = assemble(name, await cluster());
            if (!found) {
              return [];
            }
            const { fingerprint, active } = await appFingerprint(found);
            building = active;
            return fresh([{ key: name, fingerprint, value: app(found) }]);
          },
          {
            source: kubernetes.changes,
            debounceMs,
            intervalMs: () => (building ? LIVE_BUILD_POLL_MS : BUILD_POLL_MS),
          },
        );
      },
      kubernetesWorkloadUpdates: (_, { namespace }: { namespace: string }) => {
        const fresh = changed<WorkloadModel>();
        return updates(
          async () =>
            fresh(
              (await withPods(await workloads(namespace))).map((model) => ({
                key: `${model.workload.kind}/${model.workload.metadata.name}`,
                fingerprint: [
                  model.workload.metadata.resourceVersion,
                  ...model.pods.map((pod) => pod.metadata.resourceVersion),
                ].join(),
                value: model,
              })),
            ),
          { source: kubernetes.changes, debounceMs },
        );
      },
    },

    FluxApp: {
      id: ({ app }: AppModel) => `flux:app:${app.name}`,
      name: ({ app }: AppModel) => app.name,
      ready: ({ app }: AppModel) => objectsOf(app).every(ready),
      message: ({ app }: AppModel) => {
        const stuck = objectsOf(app).find((object) => !ready(object));
        return stuck ? (readyMessage(stuck) ?? 'not reconciled yet') : null;
      },
      reconciling: ({ app }: AppModel) => {
        const pending = objectsOf(app).filter((object) => !ready(object));
        return pending.length > 0 && pending.every(reconciling);
      },
      suspended: ({ app }: AppModel) => app.kustomization.spec.suspend === true,
      revision: ({ app }: AppModel) => revision(app) ?? null,
      buildRepository: ({ app }: AppModel) => buildRepositoryOf(app),
      paths: ({ app }: AppModel) => {
        const { own, manifests } = appDirs(app);
        return [...new Set([own, manifests].filter((path): path is string => Boolean(path)))];
      },
      lastDeployedAt: ({ app }: AppModel) => lastDeployed(app) ?? null,
      helmReleases: ({ app }: AppModel) => app.releases,
      images: ({ app }: AppModel): ImageModel[] => app.images.map((image) => ({ app, image })),
      workloads: ({ app }: AppModel) => appWorkloads(app),
      source: ({ app }: AppModel) => appSource(app),
      history: ({ app }: AppModel, { limit }: { limit: number }) =>
        appHistory(app, clamp(limit, 1, 100)),
      secrets: ({ app }: AppModel) => appSecrets(app),
      pullRequests: ({ app }: AppModel) => appPulls(app),
      alerts: async ({ app }: AppModel, { active }: { active: boolean }) =>
        attribute(appAlerts(await alertRules(), app.name, appNamespaces(app), active), [app]),
      slos: ({ app }: AppModel) => prometheus.slos(app.name, appNamespaces(app)),
    },

    FluxAppSource: {
      path: (source: SourceModel) => source.path,
      revision: (source: SourceModel) => source.commit ?? null,
      url: async (source: SourceModel) => {
        const ref = source.commit
          ? `commit/${source.commit}`
          : `branch/${await defaultBranch(source.repository)}`;
        return `${forgejo.publicUrl}/${source.repository}/src/${ref}/${source.path}`;
      },
      yaml: (source: SourceModel) => source.text,
      yamlOnMain: async (source: SourceModel) => {
        if (!source.commit) {
          return null;
        }
        const branch = await defaultBranch(source.repository);
        const main = await forgejo.file(source.repository, source.path, branch);
        return main !== undefined && main !== source.text ? main : null;
      },
      changedOnMain: async (source: SourceModel) => {
        if (!source.commit) {
          return null;
        }
        const branch = await defaultBranch(source.repository);
        return (await forgejo.file(source.repository, source.path, branch)) !== source.text;
      },
      repository: (source: SourceModel) => source.spec.repository ?? null,
      resources: (source: SourceModel) =>
        (source.spec.resources ?? []).map(({ name, type, ...spec }) => ({
          name: name ?? '',
          type: type ?? '',
          spec,
        })),
      routes: (source: SourceModel) =>
        (source.spec.resources ?? [])
          .filter((resource) => resource.type === 'route')
          .flatMap((resource) =>
            (resource.gateways ?? []).map((gateway) => ({
              name: resource.name ?? '',
              gateway: gateway.gateway ?? '',
              hosts: gateway.hosts ?? [],
            })),
          ),
    },

    FluxHelmRelease: {
      name: (release: FluxObject) => release.metadata.name,
      ready: (release: FluxObject) => ready(release),
      reconciling: (release: FluxObject) => reconciling(release),
      message: (release: FluxObject) => readyMessage(release) ?? null,
      chartVersion: (release: FluxObject) => release.status?.history?.[0]?.chartVersion ?? null,
      lastDeployedAt: (release: FluxObject) => release.status?.history?.[0]?.lastDeployed ?? null,
    },

    FluxImage: {
      repository: ({ image }: ImageModel) => image.repository,
      desiredTag: async (model: ImageModel) => (await desiredOf(model)) ?? null,
      committedTag: async (model: ImageModel) => (await committedOf(model)) ?? null,
      selectedTag: ({ image }: ImageModel) => image.policy?.status?.latestRef?.tag ?? null,
      lastScanAt: ({ image }: ImageModel) => image.scan?.status?.lastScanResult?.scanTime ?? null,
      runningTags: (model: ImageModel) => runningTags(model),
      commit: async ({ app, image }: ImageModel) => {
        const sha = tagSha(image.policy?.status?.latestRef?.tag);
        return sha ? ((await commit(buildRepositoryOf(app), sha)) ?? null) : null;
      },
      latestBuild: async ({ app, image }: ImageModel) =>
        image.policy ? ((await latestBuild(app)) ?? null) : null,
      stage: async (model: ImageModel) => (await stageOf(model)).stage,
      blocker: async (model: ImageModel) => (await stageOf(model)).blocker ?? null,
      registryRepository: ({ image }: ImageModel) => {
        const path = registryPath(image.repository);
        return path ? { id: `registry:imageRepository:${path}` } : null;
      },
      runningImages: async ({ app, image }: ImageModel) => {
        const path = registryPath(image.repository);
        if (!path) {
          return null;
        }
        const digests = (await appWorkloads(app))
          .flatMap(({ pods }) => pods.flatMap(containers))
          .filter((container) =>
            sameRepository(splitImage(container.image).repository, image.repository),
          )
          .map((container) => imageDigest(container.status))
          .filter((digest): digest is string => Boolean(digest));
        return [...new Set(digests)].sort().map((digest) => ({ repository: path, digest }));
      },
    },

    KubernetesWorkload: {
      kind: ({ workload }: WorkloadModel) => workload.kind,
      name: ({ workload }: WorkloadModel) => workload.metadata.name,
      namespace: ({ workload }: WorkloadModel) => workload.metadata.namespace ?? 'default',
      ready: ({ workload }: WorkloadModel) => replicas(workload).ready,
      desired: ({ workload }: WorkloadModel) => replicas(workload).desired,
      images: ({ workload }: WorkloadModel) => containerImages(workload),
      restarts: ({ pods }: WorkloadModel) => health(pods).restarts,
      usageHistory: ({ workload }: WorkloadModel, { hours }: { hours: number }) =>
        prometheus.workloadHistory(
          workload.metadata.namespace ?? 'default',
          workload.kind,
          workload.metadata.name,
          clamp(hours, 1, 24 * 7),
        ),
      waitingReason: ({ pods }: WorkloadModel) => health(pods).waitingReason ?? null,
      pods: ({ pods }: WorkloadModel) =>
        [...pods].sort((a, b) => a.metadata.name.localeCompare(b.metadata.name)),
      events: async ({ workload, pods }: WorkloadModel, { limit }: { limit: number }) => {
        const namespace = workload.metadata.namespace ?? 'default';
        const [events, replicaSets] = await Promise.all([
          kubernetes.list<KubeEvent>(paths.events(namespace)),
          workload.kind === 'Deployment'
            ? kubernetes.list<{ metadata: Metadata }>(paths.replicaSets(namespace))
            : [],
        ]);
        const owned = replicaSets.filter((rs) =>
          rs.metadata.ownerReferences?.some(
            (owner) => owner.kind === 'Deployment' && owner.name === workload.metadata.name,
          ),
        );
        const involved = new Set([
          `${workload.kind}/${workload.metadata.name}`,
          ...owned.map((rs) => `ReplicaSet/${rs.metadata.name}`),
          ...pods.map((pod) => `Pod/${pod.metadata.name}`),
        ]);
        return events
          .filter(({ involvedObject }) =>
            involved.has(`${involvedObject.kind}/${involvedObject.name}`),
          )
          .sort((a, b) => (eventSeenAt(b) ?? '').localeCompare(eventSeenAt(a) ?? ''))
          .slice(0, clamp(limit, 1, 100));
      },
      resources: async ({ pods }: WorkloadModel) =>
        summed(await Promise.all(pods.flatMap(containers).map(containerResources))),
      logs: (
        { workload }: WorkloadModel,
        args: {
          contains?: string | null;
          matches?: string | null;
          container?: string | null;
          sinceMinutes: number;
          limit: number;
        },
      ) =>
        logs.search({
          ...args,
          namespace: workload.metadata.namespace ?? 'default',
          podPattern: podPattern(workload.kind, workload.metadata.name),
        }),
    },

    KubernetesPod: {
      name: (pod: Pod) => pod.metadata.name,
      phase: (pod: Pod) => pod.status?.phase ?? null,
      node: (pod: Pod) => pod.spec?.nodeName ?? null,
      ready: (pod: Pod) =>
        pod.status?.conditions?.some((c) => c.type === 'Ready' && c.status === 'True') ?? false,
      restarts: (pod: Pod) => health([pod]).restarts,
      startedAt: (pod: Pod) => pod.status?.startTime ?? null,
      containers: (pod: Pod) => containers(pod),
    },

    KubernetesContainer: {
      name: ({ name }: ContainerModel) => name,
      image: ({ image }: ContainerModel) => image,
      imageDigest: ({ status }: ContainerModel) => imageDigest(status) ?? null,
      ready: ({ status }: ContainerModel) => status?.ready ?? false,
      restarts: ({ status }: ContainerModel) => status?.restartCount ?? 0,
      waitingReason: ({ status }: ContainerModel) => status?.state?.waiting?.reason ?? null,
      lastTermination: ({ status }: ContainerModel) => status?.lastState?.terminated ?? null,
      logTail: async (
        { pod, name }: ContainerModel,
        { lines, previous }: { lines: number; previous: boolean },
      ) => {
        const query = new URLSearchParams({
          container: name,
          tailLines: String(clamp(lines, 1, 500)),
          previous: String(previous),
        });
        const log = await kubernetes.text(
          `${paths.log(pod.metadata.namespace ?? 'default', pod.metadata.name)}?${query}`,
        );
        return log?.replace(/\s+$/, '') ?? null;
      },
      registryImage: ({ image, status }: ContainerModel) =>
        registryImage(image, imageDigest(status)),
      resources: containerResources,
    },

    KubernetesTermination: {
      reason: (terminated: { reason?: string }) => terminated.reason ?? null,
      exitCode: (terminated: { exitCode?: number }) => terminated.exitCode ?? null,
      finishedAt: (terminated: { finishedAt?: string }) => terminated.finishedAt ?? null,
    },

    KubernetesEvent: {
      type: (event: KubeEvent) => event.type ?? 'Normal',
      reason: (event: KubeEvent) => event.reason ?? null,
      message: (event: KubeEvent) => event.message ?? null,
      count: (event: KubeEvent) => event.count ?? event.series?.count ?? 1,
      object: ({ involvedObject }: KubeEvent) =>
        `${involvedObject.kind.toLowerCase()}/${involvedObject.name}`,
      lastSeenAt: (event: KubeEvent) => eventSeenAt(event) ?? null,
    },

    ForgejoCommit: {
      id: ({ repository, json }: CommitModel) => `forgejo:commit:${repository}:${json.sha}`,
      repository: ({ repository }: CommitModel) => repositoryRef(repository),
      sha: ({ json }: CommitModel) => json.sha,
      title: ({ json }: CommitModel) => json.commit.message.split('\n')[0] ?? null,
      author: ({ json }: CommitModel) => json.commit.author?.name ?? null,
      committedAt: ({ json }: CommitModel) => json.commit.author?.date ?? null,
      url: ({ repository, json }: CommitModel) =>
        json.html_url ?? `${forgejo.publicUrl}/${repository}/commit/${json.sha}`,
      workflowRuns: ({ repository, json }: CommitModel) => runsOf(repository, json.sha),
    },

    TasksTask: {
      workflowRuns: (task: TaskModel) => taskRuns(task),
    },

    ForgejoWorkflowQueuedJob: {
      run: (job: { repository?: string; runId: number }) =>
        job.repository ? freshRun(job.repository, job.runId) : null,
    },

    ForgejoWorkflowRun: {
      id: ({ repository, json }: RunModel) => `forgejo:run:${repository}:${json.id}`,
      repository: ({ repository }: RunModel) => repositoryRef(repository),
      runId: ({ json }: RunModel) => json.id,
      number: ({ json }: RunModel) => json.index_in_repo,
      workflow: ({ json }: RunModel) => json.workflow_id,
      sha: ({ json }: RunModel) => json.commit_sha,
      status: ({ json }: RunModel) => json.status,
      title: ({ json }: RunModel) => json.title,
      startedAt: ({ json }: RunModel) => json.started ?? null,
      stoppedAt: ({ json }: RunModel) => json.stopped ?? null,
      url: ({ json }: RunModel) => json.html_url,
      jobs: async ({ repository, json }: RunModel): Promise<JobModel[]> =>
        (await forgejo.jobs(repository, json.id)).map((job) => ({
          repository,
          json: job,
        })),
    },

    ForgejoWorkflowJob: {
      id: ({ json }: JobModel) => String(json.id),
      name: ({ json }: JobModel) => json.name,
      status: ({ json }: JobModel) => json.status,
      url: ({ json }: JobModel) => json.html_url,
      logTail: ({ repository, json }: JobModel, { lines }: { lines: number }) =>
        forgejo.logTail(repository, json.id, lines),
    },

    ForgejoRepository: {
      id: ({ fullName }: RepositoryModel) => `forgejo:repository:${fullName}`,
      fullName: ({ fullName }: RepositoryModel) => fullName,
      url: async ({ fullName }: RepositoryModel) => (await repositoryJson(fullName)).html_url,
      defaultBranch: async ({ fullName }: RepositoryModel) =>
        (await repositoryJson(fullName)).default_branch,
      description: async ({ fullName }: RepositoryModel) =>
        (await repositoryJson(fullName)).description || null,
      commit: async ({ fullName }: RepositoryModel, { sha }: { sha: string }) =>
        (await commit(fullName, sha)) ?? null,
      workflowRuns: async (
        { fullName }: RepositoryModel,
        { workflow, limit }: { workflow?: string; limit: number },
      ) =>
        (await forgejo.runs(fullName, RUN_PAGE))
          .filter((candidate) => !workflow || candidate.workflow_id === workflow)
          .slice(0, clamp(limit, 1, RUN_PAGE))
          .map(run(fullName)),
      pullRequests: async (
        { fullName }: RepositoryModel,
        { state, limit }: { state: string; limit: number },
      ) =>
        (await forgejo.pulls(fullName, state.toLowerCase(), clamp(limit, 1, PULL_PAGE))).map(
          pull(fullName),
        ),
    },

    ForgejoPullRequest: {
      id: ({ repository, json }: PullModel) => `forgejo:pullRequest:${repository}:${json.number}`,
      repository: ({ repository }: PullModel) => repositoryRef(repository),
      number: ({ json }: PullModel) => json.number,
      title: ({ json }: PullModel) => json.title,
      state: ({ json }: PullModel) => json.state,
      merged: ({ json }: PullModel) => json.merged ?? Boolean(json.merged_at),
      mergedAt: ({ json }: PullModel) => json.merged_at ?? null,
      author: ({ json }: PullModel) => json.user?.login ?? null,
      url: ({ json }: PullModel) => json.html_url,
      headRef: ({ json }: PullModel) => json.head.ref ?? null,
      headSha: ({ json }: PullModel) => json.head.sha,
      labels: ({ json }: PullModel) => (json.labels ?? []).map((label) => label.name),
      head: async ({ repository, json }: PullModel) =>
        (await commit(repository, json.head.sha)) ?? null,
      workflowRuns: ({ repository, json }: PullModel) => runsOf(repository, json.head.sha),
      statuses: async ({ repository, json }: PullModel) =>
        (await forgejo.statuses(repository, json.head.sha)).map((status) => ({
          context: status.context,
          state: status.status,
          description: status.description || null,
          url: status.target_url || null,
        })),
    },

    RegistryImage: {
      workloads: (ref: ImageRef) => imageWorkloads(ref),
      fluxApps: (ref: ImageRef) => imageApps(ref),
    },

    RegistryImageRepository: {
      fluxApps: async ({ id }: ImageRepositoryRef) => {
        const path = id.slice(IMAGE_REPOSITORY_ID.length);
        return (await allApps())
          .filter((candidate) =>
            candidate.images.some((image) => registryPath(image.repository) === path),
          )
          .map(app);
      },
    },
  };

  const infra = infraResolvers({
    kubernetes,
    prometheus,
    proxmox: sources.proxmox,
    backups: sources.backups,
    podApp,
    kustomizationApp,
    appNamed: findApp,
    debounceMs,
  });

  const graph = graphResolvers({
    kubernetes,
    prometheus,
    forgejo,
    buildRepository: sources.buildRepository,
    appNamed: findApp,
    workloads: () => workloads(),
    workloadApp,
  });

  const edge = edgeResolvers({ kubernetes, prometheus, logs, objectApp, lookup: sources.lookup });

  const merged: Resolvers = { ...base };
  for (const part of [infra, graph, edge]) {
    for (const [type, fields] of Object.entries(part)) {
      merged[type] = { ...merged[type], ...fields };
    }
  }
  return merged;
}
