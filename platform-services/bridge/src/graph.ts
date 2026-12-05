import type { Workload } from './flux.ts';
import type { Forgejo, ForgejoCommitJson } from './forgejo.ts';
import type { Kubernetes } from './kubernetes.ts';
import type { GraphTraffic, Prometheus, Traffic } from './prometheus.ts';
import type { Resolvers } from './schema.ts';
import {
  coordinates,
  diff,
  type PersistedOperation,
  parseSupergraph,
  persistedOperations,
  type Supergraph,
  type SupergraphField,
  type SupergraphType,
} from './supergraph.ts';

const NAMESPACE = 'graph';
const CONFIG_MAP = 'graph-router';
const SUPERGRAPH_PATH = 'platform-services/graph/supergraph/supergraph.graphql';
const ROOTS = ['Query', 'Mutation', 'Subscription'];
const CHANGE_CACHE = 64;

export interface GraphSources {
  kubernetes: Kubernetes;
  prometheus: Prometheus;
  forgejo: Forgejo;
  buildRepository: string;
  appNamed: (name: string) => Promise<unknown>;
  workloads: () => Promise<Workload[]>;
  workloadApp: (workload: Workload) => Promise<{ app: { name: string } } | null>;
}

interface Scope {
  name: string;
  description?: string;
  subgraph: string;
  groups?: string[];
  clients?: string[];
  fields?: string[];
}

interface Loaded {
  supergraph: Supergraph;
  operations: PersistedOperation[];
  scopes: Scope[];
}

interface ConfigMap {
  metadata: { resourceVersion?: string };
  data?: Record<string, string>;
}

interface SupergraphModel {
  loaded: Loaded;
}

interface SubgraphModel {
  loaded: Loaded;
  name: string;
  url: string;
}

interface OperationModel {
  id?: string;
  name?: string;
  kind?: string;
  document?: string;
  rootFields: string[];
}

const scopeText = (scopes: string[][]) => scopes.map((all) => all.join(' '));

const traffic = (found: Traffic | undefined) =>
  found && {
    requestsPerSecond: found.requestsPerSecond ?? null,
    errorsPerSecond: found.errorsPerSecond ?? null,
    p95Ms: found.p95Ms ?? null,
  };

// `http://api.janitor-bot.svc.cluster.local/...` is service api in namespace janitor-bot
function serviceOf(url: string): { service: string; namespace: string } | undefined {
  try {
    const [service, namespace, svc] = new URL(url).hostname.split('.');
    return service && namespace && svc === 'svc' ? { service, namespace } : undefined;
  } catch {
    return undefined;
  }
}

export function graphResolvers(sources: GraphSources): Resolvers {
  const { kubernetes, prometheus, forgejo, buildRepository } = sources;

  let current: { version: string; loaded: Loaded } | undefined;
  const load = async (): Promise<Loaded | null> => {
    const [map] = await kubernetes.list<ConfigMap>(
      `/api/v1/namespaces/${NAMESPACE}/configmaps?fieldSelector=metadata.name%3D${CONFIG_MAP}`,
    );
    const sdl = map?.data?.['supergraph.graphql'];
    if (!map || !sdl) {
      return null;
    }

    const version = map.metadata.resourceVersion ?? sdl.length.toString();
    if (current?.version !== version) {
      const documents = map.data?.['persisted-documents.json'];
      const scopes = map.data?.['scopes.json'];
      current = {
        version,
        loaded: {
          supergraph: parseSupergraph(sdl),
          operations: documents ? persistedOperations(documents) : [],
          scopes: scopes ? ((JSON.parse(scopes) as { scopes?: Scope[] }).scopes ?? []) : [],
        },
      };
    }
    return current.loaded;
  };

  // coordinates per commit, since each version of the file is 150KB to parse
  const versions = new Map<string, Promise<Map<string, string> | undefined>>();
  const versionAt = (sha: string) => {
    let found = versions.get(sha);
    if (!found) {
      found = forgejo
        .file(buildRepository, SUPERGRAPH_PATH, sha)
        .then((sdl) => (sdl ? coordinates(parseSupergraph(sdl)) : undefined));
      found.catch(() => versions.delete(sha));
      versions.set(sha, found);
      if (versions.size > CHANGE_CACHE) {
        versions.delete(versions.keys().next().value!);
      }
    }
    return found;
  };

  const subgraphModels = (loaded: Loaded): SubgraphModel[] =>
    loaded.supergraph.subgraphs.map((subgraph) => ({ loaded, ...subgraph }));

  const field = (value: SupergraphField) => ({
    ...value,
    description: value.description ?? null,
    deprecationReason: value.deprecationReason ?? null,
    scopes: scopeText(value.scopes),
    arguments: value.arguments.map((arg) => ({
      ...arg,
      defaultValue: arg.defaultValue ?? null,
      description: arg.description ?? null,
    })),
  });

  const type = (value: SupergraphType) => ({
    ...value,
    description: value.description ?? null,
    fieldCount: value.fields.length || value.values.length || value.members.length,
    fields: value.fields.map(field),
  });

  const scope = (value: Scope) => ({
    name: value.name,
    description: value.description ?? null,
    subgraph: value.subgraph,
    groups: value.groups ?? [],
    clients: value.clients ?? [],
    fields: value.fields ?? [],
  });

  return {
    Query: {
      graphSupergraph: async () => {
        const loaded = await load();
        return loaded && ({ loaded } satisfies SupergraphModel);
      },
    },
    GraphSupergraph: {
      subgraphs: ({ loaded }: SupergraphModel) => subgraphModels(loaded),
      subgraph: ({ loaded }: SupergraphModel, { name }: { name: string }) =>
        subgraphModels(loaded).find((subgraph) => subgraph.name === name) ?? null,
      types: ({ loaded }: SupergraphModel) => loaded.supergraph.types.map(type),
      type: ({ loaded }: SupergraphModel, { name }: { name: string }) => {
        const found = loaded.supergraph.types.find((candidate) => candidate.name === name);
        return found ? type(found) : null;
      },
      scopes: ({ loaded }: SupergraphModel) => loaded.scopes.map(scope),
      operations: async ({ loaded }: SupergraphModel): Promise<OperationModel[]> => {
        const seen = await prometheus
          .graph()
          .then((found) => [...found.operations.keys()])
          .catch(() => []);
        const persisted = new Set(loaded.operations.flatMap((operation) => operation.name ?? []));
        const unpersisted = seen
          .filter((name) => !persisted.has(name))
          .map((name) => ({ name, rootFields: [] }));
        return [...loaded.operations, ...unpersisted].sort((a, b) =>
          (a.name ?? '').localeCompare(b.name ?? ''),
        );
      },
      traffic: async () => traffic((await prometheus.graph()).total),
      rateLimitedPerSecond: async () => (await prometheus.graph()).rateLimitedPerSecond ?? null,
      buildFailures: async () => (await prometheus.graph()).buildFailures ?? null,
      errors: async () =>
        [...(await prometheus.graph()).errorsByCode]
          .filter(([, perSecond]) => perSecond > 0)
          .sort(([, a], [, b]) => b - a)
          .map(([code, perSecond]) => ({ code, perSecond })),
      changes: async (_: SupergraphModel, { limit }: { limit: number }) => {
        const commits = await forgejo.commits(
          buildRepository,
          'main',
          SUPERGRAPH_PATH,
          Math.min(limit, 25) + 1,
        );
        const changes = await Promise.all(
          commits.slice(0, -1).map(async (commit: ForgejoCommitJson, index) => {
            const [after, before] = await Promise.all([
              versionAt(commit.sha),
              versionAt(commits[index + 1]!.sha),
            ]);
            if (!after || !before) {
              return undefined;
            }
            return {
              commit: { __typename: 'ForgejoCommit', repository: buildRepository, json: commit },
              ...diff(before, after),
            };
          }),
        );
        return changes.filter((change) => change !== undefined);
      },
      fluxApp: () => sources.appNamed('graph'),
    },
    GraphSubgraph: {
      rootFields: ({ loaded, name }: SubgraphModel) =>
        loaded.supergraph.types
          .filter((candidate) => ROOTS.includes(candidate.name))
          .flatMap((root) =>
            root.fields
              .filter((child) => child.subgraphs.includes(name))
              .map((child) => ({ operation: root.name, field: field(child) })),
          ),
      types: ({ loaded, name }: SubgraphModel) =>
        loaded.supergraph.types
          .filter(
            (candidate) => !ROOTS.includes(candidate.name) && candidate.subgraphs.includes(name),
          )
          .map((candidate) => candidate.name),
      scopes: ({ loaded, name }: SubgraphModel) =>
        loaded.scopes.filter((candidate) => candidate.subgraph === name).map(scope),
      traffic: async ({ name }: SubgraphModel) =>
        traffic((await prometheus.graph().catch(() => undefined))?.subgraphs.get(name)) ?? null,
      // the workload the router's url reaches: named as its service, or the namespace's only one
      fluxApp: async ({ url }: SubgraphModel) => {
        const target = serviceOf(url);
        if (!target) {
          return null;
        }
        const inNamespace = (await sources.workloads()).filter(
          (workload) => workload.metadata.namespace === target.namespace,
        );
        const named = inNamespace.find((workload) => workload.metadata.name === target.service);
        if (named) {
          return sources.workloadApp(named);
        }
        const apps = new Map(
          (await Promise.all(inNamespace.map(sources.workloadApp))).flatMap((found) =>
            found ? [[found.app.name, found] as const] : [],
          ),
        );
        return apps.size === 1 ? [...apps.values()][0] : null;
      },
    },
    GraphOperation: {
      id: (operation: OperationModel) => operation.id ?? null,
      name: (operation: OperationModel) => operation.name ?? null,
      kind: (operation: OperationModel) => operation.kind ?? null,
      document: (operation: OperationModel) => operation.document ?? null,
      persisted: (operation: OperationModel) => operation.id !== undefined,
      traffic: async (operation: OperationModel) => {
        if (!operation.name) {
          return null;
        }
        const found: GraphTraffic | undefined = await prometheus.graph().catch(() => undefined);
        return traffic(found?.operations.get(operation.name)) ?? null;
      },
    },
  };
}
