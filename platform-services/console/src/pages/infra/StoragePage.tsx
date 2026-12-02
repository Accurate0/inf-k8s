import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, bytes } from '@/lib/format';
import { backupHealth, ratio, usePoll } from '@/lib/infra';
import { useCan } from '@/lib/me';
import type { Health } from '@/lib/status';
import type {
  StoragePageQuery,
  StoragePageQuery$data,
} from './__generated__/StoragePageQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

type Claim = NonNullable<StoragePageQuery$data['kubernetesVolumeClaims']>[number];
type Volume = NonNullable<StoragePageQuery$data['longhornVolumes']>[number];
type Postgres = NonNullable<StoragePageQuery$data['cnpgClusters']>[number];
type Database = NonNullable<StoragePageQuery$data['cnpgDatabases']>[number];

const ROBUSTNESS: Record<string, Health> = {
  healthy: 'ready',
  degraded: 'progressing',
  faulted: 'degraded',
};

const volumeHealth = (volume: Volume): Health =>
  volume.state === 'detached' ? 'suspended' : (ROBUSTNESS[volume.robustness ?? ''] ?? 'unknown');

const ORDER: Health[] = ['degraded', 'progressing', 'unknown', 'suspended', 'ready'];

function useStorage() {
  const fetchKey = usePoll();
  const longhorn = useCan('longhorn:volume:read');
  const cnpg = useCan('cnpg:cluster:read');

  const data = useLazyLoadQuery<StoragePageQuery>(
    graphql`
      query StoragePageQuery($longhorn: Boolean!, $cnpg: Boolean!) {
        kubernetesVolumeClaims {
          namespace
          name
          phase
          storageClass
          capacity
          requested
          used
          pods {
            node
          }
          fluxApp {
            name
          }
          longhornVolume @include(if: $longhorn) {
            robustness
            state
          }
        }
        longhornVolumes @include(if: $longhorn) {
          name
          state
          robustness
          size
          actualSize
          replicaCount
          node
          dataLocality
          lastBackupAt
          replicas {
            name
            node
            state
            failedAt
          }
          claim {
            namespace
            name
          }
        }
        cnpgDatabases @include(if: $cnpg) {
          name
          database
          owner
          present
          applied
          message
          size
          connections
          cluster {
            namespace
            name
            ready
          }
          fluxApp {
            name
          }
        }
        cnpgClusters @include(if: $cnpg) {
          namespace
          name
          phase
          ready
          instancesWanted
          instancesReady
          primary
          image
          archiving
          fluxApp {
            name
          }
          instances {
            pod
            node
            primary
            healthy
            replicationLag
          }
          poolers {
            name
            type
            instancesWanted
            instancesReady
          }
          lastBackup {
            name
            phase
            stoppedAt
            startedAt
            error
          }
          lastSuccessfulBackupAt
        }
      }
    `,
    { longhorn, cnpg },
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  return data;
}

export function StoragePage() {
  const data = useStorage();
  const claims = data.kubernetesVolumeClaims ?? [];

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-6">
      <PageHeader title="Storage">
        {claims.length} volume claims
        {data.longhornVolumes ? `, ${data.longhornVolumes.length} Longhorn volumes` : ''}
        {data.cnpgClusters ? `, ${data.cnpgClusters.length} Postgres clusters` : ''}
      </PageHeader>
      {data.cnpgClusters ? <PostgresCard clusters={data.cnpgClusters} /> : null}
      {data.cnpgDatabases ? <DatabasesCard databases={data.cnpgDatabases} /> : null}
      {data.longhornVolumes ? <LonghornCard volumes={data.longhornVolumes} /> : null}
      <ClaimsCard claims={claims} />
    </div>
  );
}

// an app's claims are the ones its pods mount, and its postgres clusters the ones its kustomizations apply
export function AppStorage({ name }: { name: string }) {
  const data = useStorage();
  const claims = (data.kubernetesVolumeClaims ?? []).filter(
    (claim) => claim.fluxApp?.name === name,
  );
  const keys = new Set(claims.map((claim) => `${claim.namespace}/${claim.name}`));
  const volumes = data.longhornVolumes?.filter(
    (volume) => volume.claim && keys.has(`${volume.claim.namespace}/${volume.claim.name}`),
  );
  const clusters = data.cnpgClusters?.filter((cluster) => cluster.fluxApp?.name === name);
  const databases = data.cnpgDatabases?.filter(
    (database) => (database.fluxApp?.name ?? database.name) === name,
  );

  if (!claims.length && !clusters?.length && !databases?.length) {
    return <Empty>This app has no volumes, databases or Postgres clusters.</Empty>;
  }

  return (
    <div className="space-y-4">
      {databases?.length ? <DatabasesCard databases={databases} /> : null}
      {clusters?.length ? <PostgresCard clusters={clusters} /> : null}
      {volumes?.length ? <LonghornCard volumes={volumes} /> : null}
      {claims.length ? <ClaimsCard claims={claims} /> : null}
    </div>
  );
}

const lagLabel = (seconds: number | null | undefined) =>
  seconds == null ? '' : seconds < 1 ? 'in sync' : `${seconds.toFixed(0)}s behind`;

function PostgresCard({ clusters }: { clusters: readonly Postgres[] }) {
  return (
    <Card title="Postgres">
      {clusters.length === 0 ? (
        <Empty>No CloudNativePG clusters.</Empty>
      ) : (
        <div className="divide-y divide-line">
          {clusters.map((cluster) => {
            const backup = backupHealth(cluster.lastSuccessfulBackupAt);
            return (
              <div key={`${cluster.namespace}/${cluster.name}`} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold">{cluster.name}</span>
                  <Tag>{cluster.namespace}</Tag>
                  <Pill health={cluster.ready ? 'ready' : 'degraded'}>
                    {cluster.phase ?? (cluster.ready ? 'Ready' : 'Not ready')}
                  </Pill>
                  <span className="text-xs text-muted">
                    {cluster.instancesReady}/{cluster.instancesWanted} instances
                  </span>
                  {cluster.image ? <Tag>{cluster.image.split('/').pop()}</Tag> : null}
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="mb-1 text-xs text-muted">Instances</p>
                    <ul className="space-y-1 text-sm">
                      {cluster.instances.map((instance) => (
                        <li key={instance.pod} className="flex flex-wrap items-center gap-2">
                          <Pill health={instance.healthy ? 'ready' : 'degraded'}>
                            {instance.primary ? 'primary' : 'standby'}
                          </Pill>
                          <span className="font-mono text-xs">{instance.pod}</span>
                          {instance.node ? (
                            <Link
                              to={`/infra/nodes/${instance.node}`}
                              className="text-xs text-muted hover:text-accent"
                            >
                              {instance.node}
                            </Link>
                          ) : null}
                          <span
                            className={cn(
                              'text-xs',
                              (instance.replicationLag ?? 0) > 30 ? 'text-warn' : 'text-muted',
                            )}
                          >
                            {lagLabel(instance.replicationLag)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-muted">Poolers</p>
                    {cluster.poolers.length === 0 ? (
                      <span className="text-xs text-muted">none</span>
                    ) : (
                      <ul className="space-y-1 text-sm">
                        {cluster.poolers.map((pooler) => (
                          <li key={pooler.name} className="flex items-center gap-2">
                            <Pill
                              health={
                                pooler.instancesReady >= pooler.instancesWanted
                                  ? 'ready'
                                  : pooler.instancesReady > 0
                                    ? 'progressing'
                                    : 'degraded'
                              }
                            >
                              {pooler.type ?? 'pooler'}
                            </Pill>
                            <span className="font-mono text-xs">{pooler.name}</span>
                            <span className="text-xs text-muted">
                              {pooler.instancesReady}/{pooler.instancesWanted}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-muted">Backups</p>
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2">
                        <Pill health={backup}>last good</Pill>
                        <span title={absolute(cluster.lastSuccessfulBackupAt)}>
                          {ago(cluster.lastSuccessfulBackupAt)}
                        </span>
                      </div>
                      {cluster.lastBackup && cluster.lastBackup.phase !== 'completed' ? (
                        <div className="text-xs text-bad">
                          newest {cluster.lastBackup.phase ?? 'unknown'}
                          {cluster.lastBackup.error ? `: ${cluster.lastBackup.error}` : ''}
                        </div>
                      ) : null}
                      <div className="flex items-center gap-2">
                        <Pill
                          health={
                            cluster.archiving == null
                              ? 'unknown'
                              : cluster.archiving
                                ? 'ready'
                                : 'degraded'
                          }
                        >
                          WAL archiving
                        </Pill>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function DatabasesCard({ databases }: { databases: readonly Database[] }) {
  return (
    <Card title="Databases">
      {databases.length === 0 ? (
        <Empty>No databases.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Database</Th>
              <Th>App</Th>
              <Th>Status</Th>
              <Th>Size</Th>
              <Th>Connections</Th>
              <Th>Cluster</Th>
            </>
          }
        >
          {databases.map((database) => (
            <tr key={database.name} className="hover:bg-subtle/60">
              <Td>
                <div className="font-mono text-xs">{database.database}</div>
                {database.owner && database.owner !== database.database ? (
                  <div className="text-xs text-muted">owner {database.owner}</div>
                ) : null}
              </Td>
              <Td>
                {database.fluxApp ? (
                  <Link to={`/apps/${database.fluxApp.name}`} className="hover:text-accent">
                    {database.fluxApp.name}
                  </Link>
                ) : (
                  <span className="text-muted">{database.name}</span>
                )}
              </Td>
              <Td title={database.message ?? undefined}>
                <Pill
                  health={
                    !database.present ? 'suspended' : database.applied ? 'ready' : 'progressing'
                  }
                >
                  {!database.present ? 'dropping' : database.applied ? 'applied' : 'pending'}
                </Pill>
              </Td>
              <Td className="text-xs">{bytes(database.size)}</Td>
              <Td className="text-xs tabular-nums">{database.connections ?? '—'}</Td>
              <Td className="text-xs">
                {database.cluster ? (
                  <span className={cn(!database.cluster.ready && 'text-bad')}>
                    {database.cluster.name}
                  </span>
                ) : (
                  <span className="text-bad">missing</span>
                )}
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

function LonghornCard({ volumes }: { volumes: readonly Volume[] }) {
  const sorted = [...volumes].sort(
    (a, b) =>
      ORDER.indexOf(volumeHealth(a)) - ORDER.indexOf(volumeHealth(b)) ||
      (a.claim?.name ?? a.name).localeCompare(b.claim?.name ?? b.name),
  );

  return (
    <Card title="Longhorn">
      {sorted.length === 0 ? (
        <Empty>No Longhorn volumes.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Claim</Th>
              <Th>Health</Th>
              <Th>Attached to</Th>
              <Th>Replicas</Th>
              <Th>Size on disk</Th>
              <Th>Locality</Th>
              <Th>Last backup</Th>
            </>
          }
        >
          {sorted.map((volume) => {
            const running = volume.replicas.filter((r) => r.state === 'running').length;
            return (
              <tr key={volume.name} className="hover:bg-subtle/60">
                <Td>
                  <div className="font-medium">
                    {volume.claim ? (
                      volume.claim.name
                    ) : (
                      <span className="text-muted">unclaimed</span>
                    )}
                  </div>
                  <div className="font-mono text-xs text-muted">
                    {volume.claim?.namespace ? `${volume.claim.namespace} · ` : ''}
                    {volume.name}
                  </div>
                </Td>
                <Td>
                  <Pill health={volumeHealth(volume)}>
                    {volume.robustness ?? volume.state ?? 'unknown'}
                  </Pill>
                </Td>
                <Td>
                  {volume.node ? (
                    <Link to={`/infra/nodes/${volume.node}`} className="hover:text-accent">
                      {volume.node}
                    </Link>
                  ) : (
                    <span className="text-muted">{volume.state ?? '—'}</span>
                  )}
                </Td>
                <Td>
                  <span
                    className={cn(
                      'tabular-nums',
                      running < (volume.replicaCount ?? 0) && 'text-warn',
                    )}
                  >
                    {running}/{volume.replicaCount ?? '—'}
                  </span>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {volume.replicas.map((replica) => (
                      <Tag
                        key={replica.name}
                        className={cn(replica.state !== 'running' && 'text-bad')}
                      >
                        {replica.node ?? '?'}
                        {replica.state !== 'running' ? ` · ${replica.state ?? 'unknown'}` : ''}
                      </Tag>
                    ))}
                  </div>
                </Td>
                <Td className="text-xs">
                  {bytes(volume.actualSize)}{' '}
                  <span className="text-muted">of {bytes(volume.size)}</span>
                </Td>
                <Td className="text-xs text-muted">{volume.dataLocality ?? '—'}</Td>
                <Td className="text-xs">
                  <span title={absolute(volume.lastBackupAt)}>
                    {volume.lastBackupAt ? ago(volume.lastBackupAt) : 'never'}
                  </span>
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
    </Card>
  );
}

function ClaimsCard({ claims }: { claims: readonly Claim[] }) {
  const groups = new Map<string, Claim[]>();
  for (const claim of claims) {
    const key = claim.fluxApp?.name ?? `namespace ${claim.namespace}`;
    groups.set(key, [...(groups.get(key) ?? []), claim]);
  }
  const sorted = [...groups].sort(([a], [b]) =>
    a.startsWith('namespace ') === b.startsWith('namespace ')
      ? a.localeCompare(b)
      : a.startsWith('namespace ')
        ? 1
        : -1,
  );

  return (
    <Card title="Volume claims">
      {claims.length === 0 ? (
        <Empty>No volume claims.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Claim</Th>
              <Th>Class</Th>
              <Th>Status</Th>
              <Th>Used</Th>
              <Th>Mounted on</Th>
            </>
          }
        >
          {sorted.map(([group, list]) => (
            <ClaimGroup key={group} group={group} claims={list} />
          ))}
        </Table>
      )}
    </Card>
  );
}

function ClaimGroup({ group, claims }: { group: string; claims: Claim[] }) {
  const app = claims[0]?.fluxApp?.name;
  return (
    <>
      <tr className="bg-subtle/40">
        <td colSpan={5} className="px-4 py-1.5 text-xs font-medium text-muted">
          {app ? (
            <Link to={`/apps/${app}`} className="hover:text-accent">
              {app}
            </Link>
          ) : (
            group
          )}
        </td>
      </tr>
      {claims.map((claim) => {
        const nodes = [...new Set(claim.pods.map((pod) => pod.node).filter(Boolean))] as string[];
        const longhorn = claim.longhornVolume;
        return (
          <tr key={`${claim.namespace}/${claim.name}`} className="hover:bg-subtle/60">
            <Td>
              <div className="font-mono text-xs">{claim.name}</div>
              <div className="text-xs text-muted">{claim.namespace}</div>
            </Td>
            <Td>
              <Tag>{claim.storageClass ?? '—'}</Tag>
            </Td>
            <Td>
              {longhorn ? (
                <Pill health={volumeHealth(longhorn as Volume)}>
                  {longhorn.robustness ?? longhorn.state ?? 'unknown'}
                </Pill>
              ) : (
                <Pill health={claim.phase === 'Bound' ? 'ready' : 'progressing'}>
                  {claim.phase ?? 'Unknown'}
                </Pill>
              )}
            </Td>
            <Td>
              <Bar
                value={ratio(claim.used, claim.capacity ?? claim.requested)}
                label={`${bytes(claim.used)} / ${bytes(claim.capacity ?? claim.requested)}`}
              />
            </Td>
            <Td className="text-xs">
              {nodes.length ? (
                nodes.map((node) => (
                  <Link key={node} to={`/infra/nodes/${node}`} className="mr-2 hover:text-accent">
                    {node}
                  </Link>
                ))
              ) : (
                <span className="text-muted">not mounted</span>
              )}
            </Td>
          </tr>
        );
      })}
    </>
  );
}
