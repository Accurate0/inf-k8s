import type { Condition, Metadata, Pod, Workload } from './flux.ts';
import { type Kubernetes, paths } from './kubernetes.ts';
import { type DragonflyMember, parseQuantity, type Prometheus } from './prometheus.ts';
import type { Proxmox, ProxmoxBackupServer, ProxmoxResource, ProxmoxTask } from './proxmox.ts';
import type { Resolvers } from './schema.ts';
import { changed, updates } from './updates.ts';

export interface InfraSources {
  kubernetes: Kubernetes;
  prometheus: Prometheus;
  proxmox?: Proxmox;
  backups?: ProxmoxBackupServer;
  // the flux app whose workload runs a pod, as resolvers.ts models it
  podApp: (pod: Pod) => Promise<unknown>;
  kustomizationApp: (object: { metadata: Metadata }) => Promise<unknown>;
  // app.yaml renders each database resource as a Database named after the app
  appNamed: (name: string) => Promise<unknown>;
  debounceMs: number;
}

interface KubeNode {
  metadata: Metadata & { creationTimestamp?: string };
  spec?: { unschedulable?: boolean; taints?: { key: string; value?: string; effect: string }[] };
  status?: {
    conditions?: (Condition & { lastTransitionTime?: string })[];
    capacity?: Record<string, string>;
    allocatable?: Record<string, string>;
    addresses?: { type: string; address: string }[];
    nodeInfo?: { kubeletVersion?: string; osImage?: string; kernelVersion?: string };
  };
}

interface Claim {
  metadata: Metadata;
  spec?: {
    storageClassName?: string;
    accessModes?: string[];
    volumeName?: string;
    resources?: { requests?: { storage?: string } };
  };
  status?: { phase?: string; capacity?: { storage?: string } };
}

interface LonghornVolume {
  metadata: Metadata;
  spec?: { size?: string; numberOfReplicas?: number; dataLocality?: string };
  status?: {
    state?: string;
    robustness?: string;
    actualSize?: number;
    currentNodeID?: string;
    lastBackupAt?: string;
    kubernetesStatus?: { namespace?: string; pvcName?: string };
  };
}

interface LonghornReplica {
  metadata: Metadata;
  spec?: { volumeName?: string; nodeID?: string; failedAt?: string };
  status?: { currentState?: string };
}

interface CnpgCluster {
  metadata: Metadata;
  spec?: { instances?: number; imageName?: string };
  status?: {
    phase?: string;
    instances?: number;
    readyInstances?: number;
    currentPrimary?: string;
    image?: string;
    conditions?: Condition[];
    instancesStatus?: Record<string, string[]>;
    instanceNames?: string[];
  };
}

interface CnpgPooler {
  metadata: Metadata;
  spec?: { cluster?: { name?: string }; type?: string; instances?: number };
}

interface CnpgBackup {
  metadata: Metadata & { creationTimestamp?: string };
  spec?: { cluster?: { name?: string }; method?: string };
  status?: { phase?: string; startedAt?: string; stoppedAt?: string; error?: string | null };
}

interface CnpgDatabase {
  metadata: Metadata;
  spec?: { name?: string; owner?: string; ensure?: string; cluster?: { name?: string } };
  status?: { applied?: boolean; message?: string };
}

interface ClusterModel {
  cluster: CnpgCluster;
}

interface InstanceModel {
  cluster: CnpgCluster;
  pod: string;
  node?: string;
}

interface NodeModel {
  entry: { name: string; online?: number; ip?: string };
  resource?: ProxmoxResource;
}

const NODE_ROLE = 'node-role.kubernetes.io/';
// kubelet's pressure conditions are healthy when false; others, like k3s's EtcdIsVoter, only inform
const PRESSURE = new Set(['MemoryPressure', 'DiskPressure', 'PIDPressure', 'NetworkUnavailable']);
const healthyCondition = (condition: Condition) =>
  condition.type === 'Ready'
    ? condition.status === 'True'
    : !PRESSURE.has(condition.type) || condition.status === 'False';

const claimKey = (namespace: string | undefined, name: string) =>
  `${namespace ?? 'default'}/${name}`;

const seconds = (value: number | undefined) =>
  value === undefined ? null : new Date(value * 1000).toISOString();

const sum = (pods: Pod[], resource: 'cpu' | 'memory') =>
  pods
    .flatMap((pod) => pod.spec?.containers ?? [])
    .reduce(
      (total, container) => total + (parseQuantity(container.resources?.requests?.[resource]) ?? 0),
      0,
    );

const active = (pod: Pod) => !['Succeeded', 'Failed'].includes(pod.status?.phase ?? '');

const guestUrl = (base: string, guest: ProxmoxResource) =>
  `${base}/#v1:0:=${encodeURIComponent(guest.id)}:4:::::::`;

const isGuest = (resource: ProxmoxResource) => resource.type === 'qemu' || resource.type === 'lxc';

export function infraResolvers(sources: InfraSources): Resolvers {
  const {
    kubernetes,
    prometheus,
    proxmox,
    backups,
    podApp,
    kustomizationApp,
    appNamed,
    debounceMs,
  } = sources;

  const nodes = () => kubernetes.list<KubeNode>(paths.nodes);
  const pods = () => kubernetes.list<Pod>(paths.pods);
  const claims = () => kubernetes.list<Claim>(paths.volumeClaims);

  const findNode = async (name: string) =>
    (await nodes()).find((node) => node.metadata.name === name) ?? null;

  const podsOn = async (name: string) =>
    (await pods()).filter((pod) => pod.spec?.nodeName === name && active(pod));

  const mounting = async (claim: Claim) =>
    (await pods()).filter(
      (pod) =>
        pod.metadata.namespace === claim.metadata.namespace &&
        active(pod) &&
        (pod.spec?.volumes ?? []).some(
          (volume) => volume.persistentVolumeClaim?.claimName === claim.metadata.name,
        ),
    );

  const guests = async () => (await proxmox?.resources())?.filter(isGuest) ?? [];

  const cnpgClusters = () => kubernetes.list<CnpgCluster>(paths.cnpgClusters);

  const backupsOf = async ({ cluster }: ClusterModel) =>
    (await kubernetes.list<CnpgBackup>(paths.cnpgBackups))
      .filter(
        (backup) =>
          backup.metadata.namespace === cluster.metadata.namespace &&
          backup.spec?.cluster?.name === cluster.metadata.name,
      )
      .sort((a, b) =>
        (b.status?.startedAt ?? b.metadata.creationTimestamp ?? '').localeCompare(
          a.status?.startedAt ?? a.metadata.creationTimestamp ?? '',
        ),
      );

  return {
    Query: {
      kubernetesNodes: async () =>
        (await nodes()).sort((a, b) => a.metadata.name.localeCompare(b.metadata.name)),
      kubernetesNode: (_, { name }: { name: string }) => findNode(name),
      kubernetesVolumeClaims: async (_, { namespace }: { namespace?: string }) =>
        (await claims())
          .filter((claim) => !namespace || claim.metadata.namespace === namespace)
          .sort((a, b) =>
            claimKey(a.metadata.namespace, a.metadata.name).localeCompare(
              claimKey(b.metadata.namespace, b.metadata.name),
            ),
          ),
      longhornVolumes: () => kubernetes.list<LonghornVolume>(paths.longhornVolumes),
      cnpgClusters: async (_, { namespace }: { namespace?: string }) =>
        (await cnpgClusters())
          .filter((cluster) => !namespace || cluster.metadata.namespace === namespace)
          .map((cluster): ClusterModel => ({ cluster })),
      cnpgDatabases: async (_, { app }: { app?: string }) =>
        (await kubernetes.list<CnpgDatabase>(paths.cnpgDatabases))
          .filter((database) => !app || database.metadata.name === app)
          .sort((a, b) => a.metadata.name.localeCompare(b.metadata.name)),
      garageBuckets: async () =>
        [...(await prometheus.garageBuckets())]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, sizes]) => ({
            name,
            bytes: sizes.bytes ?? null,
            objects: sizes.objects ?? null,
            quotaBytes: sizes.quotaBytes ?? null,
          })),
      dragonflyInstances: async () =>
        [...(await prometheus.dragonfly())]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, members]) => ({
            name,
            members: members.sort((a, b) => a.pod.localeCompare(b.pod)),
          })),
      proxmoxCluster: () => (proxmox ? {} : null),
    },

    Subscription: {
      kubernetesNodeUpdates: (_, { name }: { name: string }) => {
        const fresh = changed<KubeNode>();
        return updates(
          async () => {
            const node = await findNode(name);
            if (!node) {
              return [];
            }
            const on = await podsOn(name);
            return fresh([
              {
                key: name,
                fingerprint: [
                  node.metadata.resourceVersion,
                  ...on.map((pod) => pod.metadata.resourceVersion),
                ].join(),
                value: node,
              },
            ]);
          },
          { source: kubernetes.changes, debounceMs },
        );
      },
    },

    KubernetesPod: {
      namespace: (pod: Pod) => pod.metadata.namespace ?? 'default',
      fluxApp: (pod: Pod) => podApp(pod),
    },

    KubernetesNode: {
      id: (node: KubeNode) => `kubernetes:node:${node.metadata.name}`,
      name: (node: KubeNode) => node.metadata.name,
      roles: (node: KubeNode) =>
        Object.keys(node.metadata.labels ?? {})
          .filter((label) => label.startsWith(NODE_ROLE))
          .map((label) => label.slice(NODE_ROLE.length))
          .sort(),
      ready: (node: KubeNode) =>
        node.status?.conditions?.some((c) => c.type === 'Ready' && c.status === 'True') ?? false,
      unschedulable: (node: KubeNode) => node.spec?.unschedulable === true,
      conditions: (node: KubeNode) => node.status?.conditions ?? [],
      taints: (node: KubeNode) => node.spec?.taints ?? [],
      kubeletVersion: (node: KubeNode) => node.status?.nodeInfo?.kubeletVersion ?? null,
      osImage: (node: KubeNode) => node.status?.nodeInfo?.osImage ?? null,
      kernelVersion: (node: KubeNode) => node.status?.nodeInfo?.kernelVersion ?? null,
      internalIp: (node: KubeNode) =>
        node.status?.addresses?.find((address) => address.type === 'InternalIP')?.address ?? null,
      createdAt: (node: KubeNode) => node.metadata.creationTimestamp ?? null,
      capacity: async (node: KubeNode) => {
        const on = await podsOn(node.metadata.name);
        return {
          cpu: parseQuantity(node.status?.capacity?.cpu) ?? null,
          cpuAllocatable: parseQuantity(node.status?.allocatable?.cpu) ?? null,
          cpuRequested: sum(on, 'cpu'),
          memory: parseQuantity(node.status?.capacity?.memory) ?? null,
          memoryAllocatable: parseQuantity(node.status?.allocatable?.memory) ?? null,
          memoryRequested: sum(on, 'memory'),
          pods: parseQuantity(node.status?.allocatable?.pods) ?? null,
          podsRunning: on.length,
        };
      },
      usage: async (node: KubeNode) =>
        (await prometheus.nodeUsage()).get(node.metadata.name) ?? null,
      pods: (node: KubeNode) => podsOn(node.metadata.name),
      proxmoxGuest: async (node: KubeNode) =>
        (await guests()).find((guest) => guest.name === node.metadata.name) ?? null,
    },

    KubernetesNodeCondition: {
      reason: (condition: Condition) => condition.reason ?? null,
      message: (condition: Condition) => condition.message ?? null,
      healthy: healthyCondition,
      changedAt: (condition: { lastTransitionTime?: string }) =>
        condition.lastTransitionTime ?? null,
    },

    KubernetesVolumeClaim: {
      namespace: (claim: Claim) => claim.metadata.namespace ?? 'default',
      name: (claim: Claim) => claim.metadata.name,
      phase: (claim: Claim) => claim.status?.phase ?? null,
      storageClass: (claim: Claim) => claim.spec?.storageClassName ?? null,
      accessModes: (claim: Claim) => claim.spec?.accessModes ?? [],
      requested: (claim: Claim) => parseQuantity(claim.spec?.resources?.requests?.storage) ?? null,
      capacity: (claim: Claim) => parseQuantity(claim.status?.capacity?.storage) ?? null,
      used: async (claim: Claim) =>
        (await prometheus.volumeUsage()).get(
          claimKey(claim.metadata.namespace, claim.metadata.name),
        ) ?? null,
      volumeName: (claim: Claim) => claim.spec?.volumeName ?? null,
      pods: mounting,
      fluxApp: async (claim: Claim) => {
        for (const pod of await mounting(claim)) {
          const found = await podApp(pod);
          if (found) {
            return found;
          }
        }
        return null;
      },
      longhornVolume: async (claim: Claim) =>
        (await kubernetes.list<LonghornVolume>(paths.longhornVolumes)).find(
          (volume) => volume.metadata.name === claim.spec?.volumeName,
        ) ?? null,
    },

    LonghornVolume: {
      name: (volume: LonghornVolume) => volume.metadata.name,
      state: (volume: LonghornVolume) => volume.status?.state ?? null,
      robustness: (volume: LonghornVolume) => volume.status?.robustness ?? null,
      size: (volume: LonghornVolume) => parseQuantity(volume.spec?.size) ?? null,
      actualSize: (volume: LonghornVolume) => volume.status?.actualSize ?? null,
      replicaCount: (volume: LonghornVolume) => volume.spec?.numberOfReplicas ?? null,
      replicas: async (volume: LonghornVolume) =>
        (await kubernetes.list<LonghornReplica>(paths.longhornReplicas)).filter(
          (replica) => replica.spec?.volumeName === volume.metadata.name,
        ),
      node: (volume: LonghornVolume) => volume.status?.currentNodeID || null,
      dataLocality: (volume: LonghornVolume) => volume.spec?.dataLocality ?? null,
      lastBackupAt: (volume: LonghornVolume) => volume.status?.lastBackupAt || null,
      claim: async (volume: LonghornVolume) => {
        const { namespace, pvcName } = volume.status?.kubernetesStatus ?? {};
        if (!pvcName) {
          return null;
        }
        return (
          (await claims()).find(
            (claim) => claim.metadata.namespace === namespace && claim.metadata.name === pvcName,
          ) ?? null
        );
      },
    },

    LonghornReplica: {
      name: (replica: LonghornReplica) => replica.metadata.name,
      node: (replica: LonghornReplica) => replica.spec?.nodeID || null,
      state: (replica: LonghornReplica) => replica.status?.currentState ?? null,
      failedAt: (replica: LonghornReplica) => replica.spec?.failedAt || null,
    },

    CnpgCluster: {
      namespace: ({ cluster }: ClusterModel) => cluster.metadata.namespace ?? 'default',
      name: ({ cluster }: ClusterModel) => cluster.metadata.name,
      phase: ({ cluster }: ClusterModel) => cluster.status?.phase ?? null,
      ready: ({ cluster }: ClusterModel) =>
        cluster.status?.conditions?.some((c) => c.type === 'Ready' && c.status === 'True') ?? false,
      instancesWanted: ({ cluster }: ClusterModel) =>
        cluster.spec?.instances ?? cluster.status?.instances ?? 0,
      instancesReady: ({ cluster }: ClusterModel) => cluster.status?.readyInstances ?? 0,
      primary: ({ cluster }: ClusterModel) => cluster.status?.currentPrimary ?? null,
      fluxApp: ({ cluster }: ClusterModel) => kustomizationApp(cluster),
      image: ({ cluster }: ClusterModel) =>
        cluster.status?.image ?? cluster.spec?.imageName ?? null,
      archiving: ({ cluster }: ClusterModel) => {
        const found = cluster.status?.conditions?.find((c) => c.type === 'ContinuousArchiving');
        return found ? found.status === 'True' : null;
      },
      conditions: ({ cluster }: ClusterModel) => cluster.status?.conditions ?? [],
      instances: async ({ cluster }: ClusterModel): Promise<InstanceModel[]> => {
        const all = await pods();
        const names = new Set([
          ...(cluster.status?.instanceNames ?? []),
          ...Object.values(cluster.status?.instancesStatus ?? {}).flat(),
        ]);
        return [...names].sort().map((name) => ({
          cluster,
          pod: name,
          node: all.find(
            (pod) =>
              pod.metadata.namespace === cluster.metadata.namespace && pod.metadata.name === name,
          )?.spec?.nodeName,
        }));
      },
      poolers: async ({ cluster }: ClusterModel) => {
        const [poolers, deployments] = await Promise.all([
          kubernetes.list<CnpgPooler>(paths.cnpgPoolers),
          kubernetes.list<Workload>(paths.workloads[0]!.path),
        ]);
        return poolers
          .filter(
            (pooler) =>
              pooler.metadata.namespace === cluster.metadata.namespace &&
              pooler.spec?.cluster?.name === cluster.metadata.name,
          )
          .map((pooler) => {
            const deployment = deployments.find(
              (d) =>
                d.metadata.namespace === pooler.metadata.namespace &&
                d.metadata.name === pooler.metadata.name,
            );
            return {
              name: pooler.metadata.name,
              type: pooler.spec?.type ?? null,
              instancesWanted: pooler.spec?.instances ?? 1,
              instancesReady: deployment?.status?.readyReplicas ?? 0,
            };
          });
      },
      lastBackup: async (model: ClusterModel) => (await backupsOf(model))[0] ?? null,
      lastSuccessfulBackupAt: async (model: ClusterModel) => {
        const found = (await backupsOf(model)).find(
          (backup) => backup.status?.phase === 'completed',
        );
        return found?.status?.stoppedAt ?? null;
      },
      claims: async ({ cluster }: ClusterModel) =>
        (await claims()).filter(
          (claim) =>
            claim.metadata.namespace === cluster.metadata.namespace &&
            claim.metadata.labels?.['cnpg.io/cluster'] === cluster.metadata.name,
        ),
    },

    CnpgDatabase: {
      name: (database: CnpgDatabase) => database.metadata.name,
      database: (database: CnpgDatabase) => database.spec?.name ?? database.metadata.name,
      owner: (database: CnpgDatabase) => database.spec?.owner ?? null,
      present: (database: CnpgDatabase) => database.spec?.ensure !== 'absent',
      applied: (database: CnpgDatabase) => database.status?.applied ?? false,
      message: (database: CnpgDatabase) => database.status?.message || null,
      size: async (database: CnpgDatabase) =>
        (await prometheus.databaseSizes()).get(database.spec?.name ?? '') ?? null,
      connections: async (database: CnpgDatabase) =>
        (await prometheus.databaseConnections()).get(database.spec?.name ?? '') ?? null,
      cluster: async (database: CnpgDatabase): Promise<ClusterModel | null> => {
        const found = (await cnpgClusters()).find(
          (cluster) =>
            cluster.metadata.namespace === database.metadata.namespace &&
            cluster.metadata.name === database.spec?.cluster?.name,
        );
        return found ? { cluster: found } : null;
      },
      fluxApp: (database: CnpgDatabase) => appNamed(database.metadata.name),
    },

    DragonflyInstance: {
      primary: ({ members }: { members: DragonflyMember[] }) =>
        members.find((m) => m.role === 'master') ?? members[0] ?? null,
    },

    DragonflyMember: {
      role: (member: DragonflyMember) => member.role ?? null,
      memory: (member: DragonflyMember) => member.memory ?? null,
      memoryMax: (member: DragonflyMember) => member.memoryMax ?? null,
      keys: (member: DragonflyMember) =>
        [...member.keys].sort((a, b) => a.db.localeCompare(b.db, undefined, { numeric: true })),
    },

    CnpgCondition: {
      reason: (condition: Condition) => condition.reason ?? null,
      message: (condition: Condition) => condition.message || null,
    },

    CnpgInstance: {
      node: ({ node }: InstanceModel) => node ?? null,
      primary: ({ cluster, pod }: InstanceModel) => cluster.status?.currentPrimary === pod,
      healthy: ({ cluster, pod }: InstanceModel) =>
        cluster.status?.instancesStatus?.healthy?.includes(pod) ?? false,
      replicationLag: async ({ cluster, pod }: InstanceModel) =>
        cluster.status?.currentPrimary === pod
          ? null
          : ((await prometheus.replicationLag()).get(claimKey(cluster.metadata.namespace, pod)) ??
            null),
    },

    CnpgBackup: {
      name: (backup: CnpgBackup) => backup.metadata.name,
      phase: (backup: CnpgBackup) => backup.status?.phase ?? null,
      method: (backup: CnpgBackup) => backup.spec?.method ?? null,
      startedAt: (backup: CnpgBackup) => backup.status?.startedAt ?? null,
      stoppedAt: (backup: CnpgBackup) => backup.status?.stoppedAt ?? null,
      error: (backup: CnpgBackup) => backup.status?.error || null,
    },

    ProxmoxCluster: {
      name: async () =>
        (await proxmox!.status()).find((entry) => entry.type === 'cluster')?.name ?? null,
      quorate: async () =>
        (await proxmox!.status()).find((entry) => entry.type === 'cluster')?.quorate === 1,
      url: () => proxmox!.publicUrl,
      nodes: async () => {
        const [status, resources] = await Promise.all([proxmox!.status(), proxmox!.resources()]);
        return status
          .filter((entry) => entry.type === 'node')
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((entry) => ({
            entry,
            resource: resources.find((r) => r.type === 'node' && r.node === entry.name),
          }));
      },
      guests: async () => (await guests()).sort((a, b) => (a.vmid ?? 0) - (b.vmid ?? 0)),
      storages: async () =>
        (await proxmox!.resources())
          .filter((resource) => resource.type === 'storage')
          .sort((a, b) => a.id.localeCompare(b.id)),
      tasks: async (_: unknown, { failedOnly, limit }: { failedOnly: boolean; limit: number }) =>
        (await proxmox!.tasks())
          .filter((task) => !failedOnly || (task.status !== undefined && task.status !== 'OK'))
          .sort((a, b) => b.starttime - a.starttime)
          .slice(0, Math.min(Math.max(limit, 1), 100)),
    },

    ProxmoxNode: {
      name: ({ entry }: NodeModel) => entry.name,
      online: ({ entry }: NodeModel) => entry.online === 1,
      ip: ({ entry }: NodeModel) => entry.ip ?? null,
      cpu: ({ resource }: NodeModel) => resource?.cpu ?? null,
      cpus: ({ resource }: NodeModel) => resource?.maxcpu ?? null,
      memory: ({ resource }: NodeModel) => resource?.mem ?? null,
      memoryTotal: ({ resource }: NodeModel) => resource?.maxmem ?? null,
      disk: ({ resource }: NodeModel) => resource?.disk ?? null,
      diskTotal: ({ resource }: NodeModel) => resource?.maxdisk ?? null,
      uptimeSeconds: ({ resource }: NodeModel) => resource?.uptime ?? null,
      pveVersion: async ({ entry }: NodeModel) =>
        entry.online === 1 ? ((await proxmox!.nodeStatus(entry.name)).pveversion ?? null) : null,
      kernelVersion: async ({ entry }: NodeModel) =>
        entry.online === 1 ? ((await proxmox!.nodeStatus(entry.name)).kversion ?? null) : null,
      cpuModel: async ({ entry }: NodeModel) =>
        entry.online === 1
          ? ((await proxmox!.nodeStatus(entry.name)).cpuinfo?.model ?? null)
          : null,
      load: async ({ entry }: NodeModel) =>
        entry.online === 1
          ? ((await proxmox!.nodeStatus(entry.name)).loadavg?.map(Number) ?? null)
          : null,
      url: ({ entry }: NodeModel) =>
        `${proxmox!.publicUrl}/#v1:0:=${encodeURIComponent(`node/${entry.name}`)}:4:::::::`,
    },

    ProxmoxGuest: {
      vmid: (guest: ProxmoxResource) => guest.vmid ?? 0,
      name: (guest: ProxmoxResource) => guest.name ?? null,
      node: (guest: ProxmoxResource) => guest.node ?? null,
      status: (guest: ProxmoxResource) => guest.status ?? null,
      template: (guest: ProxmoxResource) => guest.template === 1,
      cpu: (guest: ProxmoxResource) => guest.cpu ?? null,
      cpus: (guest: ProxmoxResource) => guest.maxcpu ?? null,
      memory: (guest: ProxmoxResource) => guest.mem ?? null,
      memoryTotal: (guest: ProxmoxResource) => guest.maxmem ?? null,
      disk: (guest: ProxmoxResource) => guest.disk ?? null,
      diskTotal: (guest: ProxmoxResource) => guest.maxdisk ?? null,
      uptimeSeconds: (guest: ProxmoxResource) => guest.uptime ?? null,
      tags: (guest: ProxmoxResource) => (guest.tags ?? '').split(/[;,\s]+/).filter(Boolean),
      haState: (guest: ProxmoxResource) => guest.hastate ?? null,
      lock: (guest: ProxmoxResource) => guest.lock ?? null,
      lastBackupAt: async (guest: ProxmoxResource) =>
        backups ? seconds((await backups.lastBackups()).get(guest.vmid ?? -1)) : null,
      url: (guest: ProxmoxResource) => guestUrl(proxmox!.publicUrl, guest),
      kubernetesNode: (guest: ProxmoxResource) => (guest.name ? findNode(guest.name) : null),
    },

    ProxmoxStorage: {
      name: (storage: ProxmoxResource) => storage.storage ?? storage.id,
      node: (storage: ProxmoxResource) => storage.node ?? null,
      type: (storage: ProxmoxResource) => storage.plugintype ?? null,
      status: (storage: ProxmoxResource) => storage.status ?? null,
      shared: (storage: ProxmoxResource) => storage.shared === 1,
      used: (storage: ProxmoxResource) => storage.disk ?? null,
      total: (storage: ProxmoxResource) => storage.maxdisk ?? null,
      content: (storage: ProxmoxResource) => (storage.content ?? '').split(',').filter(Boolean),
    },

    ProxmoxTask: {
      id: (task: ProxmoxTask) => task.upid,
      target: (task: ProxmoxTask) => task.id || null,
      user: (task: ProxmoxTask) => task.user ?? null,
      startedAt: (task: ProxmoxTask) => seconds(task.starttime),
      endedAt: (task: ProxmoxTask) => seconds(task.endtime),
      status: (task: ProxmoxTask) => task.status ?? null,
      ok: (task: ProxmoxTask) => (task.status === undefined ? null : task.status === 'OK'),
    },
  };
}
