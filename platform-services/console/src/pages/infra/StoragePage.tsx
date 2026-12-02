import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, External, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, bytes } from '@/lib/format';
import { backupHealth, ratio, usePoll } from '@/lib/infra';
import { garageBucket } from '@/lib/links';
import { useCan } from '@/lib/me';
import type { Health } from '@/lib/status';
import type {
  StoragePageQuery,
  StoragePageQuery$data,
} from './__generated__/StoragePageQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

type Claim = NonNullable<StoragePageQuery$data['kubernetesVolumeClaims']>[number];
type Volume = NonNullable<Claim['longhornVolume']>;
type Postgres = NonNullable<StoragePageQuery$data['cnpgClusters']>[number];
type Database = NonNullable<StoragePageQuery$data['cnpgDatabases']>[number];
type Dragonfly = NonNullable<StoragePageQuery$data['dragonflyInstances']>[number];
type AppResources = NonNullable<StoragePageQuery$data['fluxApps']>;
type GarageBucket = NonNullable<StoragePageQuery$data['garageBuckets']>[number];

interface Uses {
  app: string;
  resource: string;
  spec: Record<string, unknown>;
}

// app.yaml's cache and bucket resources, by type, with the app declaring each
function uses(apps: AppResources | null | undefined, type: 'cache' | 'bucket'): Uses[] {
  return (apps ?? []).flatMap((app) =>
    (app.source?.resources ?? [])
      .filter((resource) => resource.type === type)
      .map((resource) => ({
        app: app.name,
        resource: resource.name,
        spec: (resource.spec ?? {}) as Record<string, unknown>,
      })),
  );
}

const cacheInstance = (use: Uses) =>
  typeof use.spec.instance === 'string' ? use.spec.instance : 'cache';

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
  const apps = useCan('flux:app:read');

  const data = useLazyLoadQuery<StoragePageQuery>(
    graphql`
      query StoragePageQuery($longhorn: Boolean!, $cnpg: Boolean!, $apps: Boolean!) {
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
            replicaCount
            lastBackupAt
            replicas {
              name
              node
              state
            }
          }
        }
        garageBuckets {
          name
          bytes
          objects
          quotaBytes
        }
        dragonflyInstances {
          name
          primary {
            pod
            memory
            memoryMax
            clients
            keys {
              db
              keys
            }
          }
          members {
            pod
            role
          }
        }
        fluxApps @include(if: $apps) {
          name
          source {
            resources {
              name
              type
              spec
            }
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
    { longhorn, cnpg, apps },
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
        {data.cnpgClusters ? `, ${data.cnpgClusters.length} Postgres clusters` : ''}
      </PageHeader>
      {data.cnpgClusters ? <PostgresCard clusters={data.cnpgClusters} /> : null}
      {data.cnpgDatabases ? <DatabasesCard databases={data.cnpgDatabases} /> : null}
      <CachesCard instances={data.dragonflyInstances ?? []} caches={uses(data.fluxApps, 'cache')} />
      <BucketsCard buckets={uses(data.fluxApps, 'bucket')} sizes={data.garageBuckets ?? []} />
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
  const clusters = data.cnpgClusters?.filter((cluster) => cluster.fluxApp?.name === name);
  const databases = data.cnpgDatabases?.filter(
    (database) => (database.fluxApp?.name ?? database.name) === name,
  );

  const caches = uses(data.fluxApps, 'cache').filter((use) => use.app === name);
  const used = new Set(caches.map(cacheInstance));
  const instances = (data.dragonflyInstances ?? []).filter((i) => used.has(i.name));
  const buckets = uses(data.fluxApps, 'bucket').filter((use) => use.app === name);

  if (
    !claims.length &&
    !clusters?.length &&
    !databases?.length &&
    !caches.length &&
    !buckets.length
  ) {
    return <Empty>This app has no volumes, databases, caches or buckets.</Empty>;
  }

  return (
    <div className="space-y-4">
      {databases?.length ? <DatabasesCard databases={databases} /> : null}
      {clusters?.length ? <PostgresCard clusters={clusters} /> : null}
      {caches.length ? <CachesCard instances={instances} caches={caches} /> : null}
      {buckets.length ? <BucketsCard buckets={buckets} sizes={data.garageBuckets ?? []} /> : null}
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

function CachesCard({ instances, caches }: { instances: readonly Dragonfly[]; caches: Uses[] }) {
  const names = [
    ...new Set([...instances.map((i) => i.name), ...caches.map(cacheInstance)]),
  ].sort();
  return (
    <Card title="Caches">
      {names.length === 0 ? (
        <Empty>No caches.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Instance</Th>
              <Th>Members</Th>
              <Th>Memory</Th>
              <Th>Clients</Th>
              <Th>Keys</Th>
              <Th>Used by</Th>
            </>
          }
        >
          {names.map((name) => {
            const instance = instances.find((i) => i.name === name);
            const primary = instance?.primary;
            const users = caches.filter((use) => cacheInstance(use) === name);
            return (
              <tr key={name} className="hover:bg-subtle/60">
                <Td>
                  <div className="font-medium">{name}</div>
                  <div className="text-xs text-muted">dragonfly</div>
                </Td>
                <Td>
                  {instance ? (
                    <div className="flex flex-wrap gap-1">
                      {instance.members.map((member) => (
                        <Tag key={member.pod} className="whitespace-nowrap">
                          {member.pod}
                          {member.role === 'master' ? ' · master' : ''}
                        </Tag>
                      ))}
                    </div>
                  ) : (
                    <Pill health="unknown">no metrics</Pill>
                  )}
                </Td>
                <Td>
                  {primary ? (
                    <Bar
                      value={ratio(primary.memory, primary.memoryMax)}
                      label={`${bytes(primary.memory)} / ${bytes(primary.memoryMax)}`}
                    />
                  ) : (
                    '—'
                  )}
                </Td>
                <Td className="text-xs tabular-nums">{primary?.clients ?? '—'}</Td>
                <Td className="text-xs">
                  {primary?.keys.length
                    ? primary.keys.map((k) => (
                        <div key={k.db} className="whitespace-nowrap tabular-nums">
                          <span className="text-muted">{k.db}</span> {k.keys.toLocaleString()}
                        </div>
                      ))
                    : '—'}
                </Td>
                <Td className="text-xs">
                  <div className="flex flex-wrap gap-x-2">
                    {users.map((use) => (
                      <Link
                        key={`${use.app}/${use.resource}`}
                        to={`/apps/${use.app}/storage`}
                        className="whitespace-nowrap hover:text-accent"
                      >
                        {use.app}
                      </Link>
                    ))}
                  </div>
                </Td>
              </tr>
            );
          })}
        </Table>
      )}
    </Card>
  );
}

function BucketsCard({ buckets, sizes }: { buckets: Uses[]; sizes: readonly GarageBucket[] }) {
  const sorted = [...buckets].sort((a, b) =>
    String(a.spec.bucket ?? '').localeCompare(String(b.spec.bucket ?? '')),
  );
  return (
    <Card title="Buckets">
      {sorted.length === 0 ? (
        <Empty>No buckets.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Bucket</Th>
              <Th>Provider</Th>
              <Th>Size</Th>
              <Th>Objects</Th>
              <Th>App</Th>
              <Th>Credentials</Th>
            </>
          }
        >
          {sorted.map((use) => (
            <tr key={`${use.app}/${use.resource}`} className="hover:bg-subtle/60">
              <Td>
                <div className="font-mono text-xs whitespace-nowrap">
                  {use.spec.provider === 'garage' && typeof use.spec.bucket === 'string' ? (
                    <External href={garageBucket(use.spec.bucket)}>{use.spec.bucket}</External>
                  ) : (
                    String(use.spec.bucket ?? use.resource)
                  )}
                </div>
                <div className="text-xs text-muted">{use.resource}</div>
              </Td>
              <Td>
                <Tag>{String(use.spec.provider ?? '—')}</Tag>
              </Td>
              <BucketSize use={use} sizes={sizes} />
              <Td>
                <Link to={`/apps/${use.app}/storage`} className="hover:text-accent">
                  {use.app}
                </Link>
              </Td>
              <Td className="font-mono text-xs text-muted">
                {typeof use.spec.secretName === 'string' ? use.spec.secretName : '—'}
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

// only garage reports sizes; r2 and s3 buckets say where to look instead
function BucketSize({ use, sizes }: { use: Uses; sizes: readonly GarageBucket[] }) {
  const size = sizes.find((bucket) => bucket.name === use.spec.bucket);
  if (use.spec.provider !== 'garage') {
    return (
      <Td className="text-xs text-muted" colSpan={2}>
        not reported by {String(use.spec.provider ?? 'this provider')}
      </Td>
    );
  }
  if (!size) {
    return (
      <Td className="text-xs text-muted" colSpan={2}>
        no metrics yet
      </Td>
    );
  }
  return (
    <>
      <Td className="text-xs whitespace-nowrap">
        {size.quotaBytes ? (
          <Bar
            value={ratio(size.bytes, size.quotaBytes)}
            label={`${bytes(size.bytes)} / ${bytes(size.quotaBytes)}`}
          />
        ) : (
          bytes(size.bytes)
        )}
      </Td>
      <Td className="text-xs tabular-nums">{size.objects?.toLocaleString() ?? '—'}</Td>
    </>
  );
}

const running = (volume: Volume) => volume.replicas.filter((r) => r.state === 'running').length;

const claimHealth = (claim: Claim): Health =>
  claim.longhornVolume
    ? volumeHealth(claim.longhornVolume)
    : claim.phase === 'Bound'
      ? 'ready'
      : 'progressing';

const byHealth = (a: Claim, b: Claim) =>
  ORDER.indexOf(claimHealth(a)) - ORDER.indexOf(claimHealth(b)) || a.name.localeCompare(b.name);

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
    <Card title="Volumes">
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
              <Th>Replicas</Th>
              <Th>Mounted on</Th>
              <Th>Last backup</Th>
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
        <td colSpan={7} className="px-4 py-1.5 text-xs font-medium text-muted">
          {app ? (
            <Link to={`/apps/${app}`} className="hover:text-accent">
              {app}
            </Link>
          ) : (
            group
          )}
        </td>
      </tr>
      {[...claims].sort(byHealth).map((claim) => {
        const nodes = [...new Set(claim.pods.map((pod) => pod.node).filter(Boolean))] as string[];
        const longhorn = claim.longhornVolume;
        return (
          <tr key={`${claim.namespace}/${claim.name}`} className="hover:bg-subtle/60">
            <Td>
              <div className="font-mono text-xs whitespace-nowrap">{claim.name}</div>
              <div className="text-xs text-muted">{claim.namespace}</div>
            </Td>
            <Td>
              <Tag className="whitespace-nowrap">{claim.storageClass ?? '—'}</Tag>
            </Td>
            <Td>
              {longhorn ? (
                <Pill health={volumeHealth(longhorn)}>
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
            <Td>
              {longhorn ? (
                <>
                  <span
                    className={cn(
                      'text-xs tabular-nums',
                      running(longhorn) < (longhorn.replicaCount ?? 0) && 'text-warn',
                    )}
                  >
                    {running(longhorn)}/{longhorn.replicaCount ?? '—'}
                  </span>
                  <div className="mt-0.5 flex flex-wrap gap-1">
                    {longhorn.replicas.map((replica) => (
                      <Tag
                        key={replica.name}
                        className={cn(replica.state !== 'running' && 'text-bad')}
                      >
                        {replica.node ?? '?'}
                        {replica.state !== 'running' ? ` · ${replica.state ?? 'unknown'}` : ''}
                      </Tag>
                    ))}
                  </div>
                </>
              ) : (
                <span className="text-xs text-muted">—</span>
              )}
            </Td>
            <Td className="text-xs">
              {nodes.length ? (
                nodes.map((node) => (
                  <Link
                    key={node}
                    to={`/infra/nodes/${node}`}
                    className="mr-2 whitespace-nowrap hover:text-accent"
                  >
                    {node}
                  </Link>
                ))
              ) : (
                <span className="text-muted">not mounted</span>
              )}
            </Td>
            <Td className="text-xs">
              {longhorn ? (
                <span title={absolute(longhorn.lastBackupAt)}>
                  {longhorn.lastBackupAt ? ago(longhorn.lastBackupAt) : 'never'}
                </span>
              ) : (
                <span className="text-muted">—</span>
              )}
            </Td>
          </tr>
        );
      })}
    </>
  );
}
