import { Suspense } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, External, Pill, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, bytes } from '@/lib/format';
import { backupHealth, duration, percent, ratio, usePoll } from '@/lib/infra';
import { useCan } from '@/lib/me';
import type { Health } from '@/lib/status';
import type {
  ProxmoxPageQuery,
  ProxmoxPageQuery$data,
} from './__generated__/ProxmoxPageQuery.graphql';
import type { ProxmoxPageUnraidQuery } from './__generated__/ProxmoxPageUnraidQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

type Cluster = NonNullable<ProxmoxPageQuery$data['proxmoxCluster']>;
type Guest = Cluster['guests'][number];

const UNRAID = 'unraid';

const guestHealth = (guest: Guest): Health =>
  guest.status === 'running' ? 'ready' : guest.status === 'stopped' ? 'suspended' : 'unknown';

export function ProxmoxPage() {
  const fetchKey = usePoll();
  const canNodes = useCan('kubernetes:node:read');
  const canUnraid = useCan('home:api:access');

  const data = useLazyLoadQuery<ProxmoxPageQuery>(
    graphql`
      query ProxmoxPageQuery($nodes: Boolean!) {
        proxmoxCluster {
          name
          quorate
          url
          nodes {
            name
            online
            ip
            cpu
            cpus
            memory
            memoryTotal
            disk
            diskTotal
            uptimeSeconds
            pveVersion
            kernelVersion
            cpuModel
            load
            url
          }
          guests {
            id
            vmid
            name
            type
            node
            status
            template
            cpu
            cpus
            memory
            memoryTotal
            uptimeSeconds
            tags
            haState
            lock
            lastBackupAt
            url
            kubernetesNode @include(if: $nodes) {
              name
              ready
            }
          }
          storages {
            id
            name
            node
            type
            status
            shared
            used
            total
            content
          }
          tasks(failedOnly: true, limit: 10) {
            id
            node
            type
            target
            user
            startedAt
            status
          }
        }
      }
    `,
    { nodes: canNodes },
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const cluster = data.proxmoxCluster;
  if (!cluster) {
    return <Empty>Bridge isn't connected to Proxmox.</Empty>;
  }

  const online = cluster.nodes.filter((node) => node.online).length;
  const version = cluster.nodes.find((node) => node.pveVersion)?.pveVersion;

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader title={`Proxmox ${cluster.name ?? ''}`}>
          {online}/{cluster.nodes.length} nodes online
          {version ? ` · ${version.split('/').slice(0, 2).join(' ')}` : ''}
        </PageHeader>
        <div className="flex items-center gap-3">
          <Pill health={cluster.quorate ? 'ready' : 'degraded'}>
            {cluster.quorate ? 'Quorate' : 'No quorum'}
          </Pill>
          <External href={cluster.url}>Open Proxmox</External>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
        {cluster.nodes.map((node) => (
          <Card key={node.name}>
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <a
                    href={node.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold hover:text-accent"
                  >
                    {node.name}
                  </a>
                  <p className="truncate text-xs text-muted" title={node.cpuModel ?? undefined}>
                    {node.ip ?? ''}
                    {node.cpus ? ` · ${node.cpus} threads` : ''}
                  </p>
                </div>
                <Pill health={node.online ? 'ready' : 'degraded'}>
                  {node.online ? `up ${duration(node.uptimeSeconds)}` : 'offline'}
                </Pill>
              </div>
              {node.online ? (
                <div className="grid grid-cols-3 gap-3">
                  <Bar value={node.cpu} label="CPU" />
                  <Bar value={ratio(node.memory, node.memoryTotal)} label="Memory" />
                  <Bar value={ratio(node.disk, node.diskTotal)} label="Root" />
                </div>
              ) : null}
              {node.load ? (
                <p className="text-xs text-muted">
                  load {node.load.map((n) => n.toFixed(2)).join(' ')}
                </p>
              ) : null}
            </div>
          </Card>
        ))}
      </div>

      <GuestsCard guests={cluster.guests} />

      <div className="grid gap-4 xl:grid-cols-2">
        <StorageCard storages={cluster.storages} />
        <Card title="Failed tasks">
          {cluster.tasks.length === 0 ? (
            <Empty>No recent failures.</Empty>
          ) : (
            <Table
              head={
                <>
                  <Th>Task</Th>
                  <Th>Node</Th>
                  <Th>Error</Th>
                  <Th>When</Th>
                </>
              }
            >
              {cluster.tasks.map((task) => (
                <tr key={task.id}>
                  <Td>
                    <span className="font-medium">{task.type}</span>
                    {task.target ? <Tag className="ml-2">{task.target}</Tag> : null}
                  </Td>
                  <Td className="text-xs">{task.node}</Td>
                  <Td
                    className="max-w-md truncate text-xs text-bad"
                    title={task.status ?? undefined}
                  >
                    {task.status}
                  </Td>
                  <Td className="text-xs" title={absolute(task.startedAt)}>
                    {ago(task.startedAt)}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      {canUnraid ? (
        <ErrorBoundary>
          <Suspense fallback={<Spinner label="Loading Unraid…" />}>
            <UnraidCard fetchKey={fetchKey} />
          </Suspense>
        </ErrorBoundary>
      ) : null}
    </div>
  );
}

function GuestsCard({ guests }: { guests: readonly Guest[] }) {
  const byNode = new Map<string, Guest[]>();
  for (const guest of guests.filter((g) => !g.template)) {
    const key = guest.node ?? '—';
    byNode.set(key, [...(byNode.get(key) ?? []), guest]);
  }
  const templates = guests.filter((g) => g.template).length;

  return (
    <Card
      title={`Guests (${guests.length - templates})`}
      actions={
        templates ? <span className="text-xs text-muted">{templates} templates hidden</span> : null
      }
    >
      <Table
        head={
          <>
            <Th>Guest</Th>
            <Th>Status</Th>
            <Th>CPU</Th>
            <Th>Memory</Th>
            <Th>Uptime</Th>
            <Th>Last backup</Th>
            <Th>Tags</Th>
          </>
        }
      >
        {[...byNode]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([node, list]) => (
            <GuestGroup key={node} node={node} guests={list} />
          ))}
      </Table>
    </Card>
  );
}

function GuestGroup({ node, guests }: { node: string; guests: Guest[] }) {
  return (
    <>
      <tr className="bg-subtle/40">
        <td colSpan={7} className="px-4 py-1.5 text-xs font-medium text-muted">
          {node}
        </td>
      </tr>
      {guests.map((guest) => {
        const backup = backupHealth(guest.lastBackupAt);
        return (
          <tr key={guest.id} className="hover:bg-subtle/60">
            <Td>
              <div className="flex items-center gap-2">
                <a
                  href={guest.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium hover:text-accent"
                >
                  {guest.name ?? guest.id}
                </a>
                {guest.kubernetesNode ? (
                  <Link
                    to={`/infra/nodes/${guest.kubernetesNode.name}`}
                    className="text-xs text-accent hover:underline"
                  >
                    k8s node
                  </Link>
                ) : null}
              </div>
              <div className="font-mono text-xs text-muted">
                {guest.type} {guest.vmid}
                {guest.lock ? ` · locked (${guest.lock})` : ''}
              </div>
            </Td>
            <Td>
              <Pill health={guestHealth(guest)}>{guest.status ?? 'unknown'}</Pill>
            </Td>
            <Td>
              {guest.status === 'running' ? (
                <Bar value={guest.cpu} label={`${percent(guest.cpu)} of ${guest.cpus ?? '—'}`} />
              ) : (
                <span className="text-muted">—</span>
              )}
            </Td>
            <Td>
              {guest.status === 'running' ? (
                <Bar
                  value={ratio(guest.memory, guest.memoryTotal)}
                  label={`${bytes(guest.memory)} / ${bytes(guest.memoryTotal)}`}
                />
              ) : (
                <span className="text-muted">{bytes(guest.memoryTotal)}</span>
              )}
            </Td>
            <Td className="text-xs">{duration(guest.uptimeSeconds)}</Td>
            <Td>
              {guest.lastBackupAt ? (
                <Pill health={backup}>
                  <span title={absolute(guest.lastBackupAt)}>{ago(guest.lastBackupAt)}</span>
                </Pill>
              ) : (
                <span className="text-xs text-muted">none</span>
              )}
            </Td>
            <Td>
              <div className="flex flex-wrap gap-1">
                {guest.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            </Td>
          </tr>
        );
      })}
    </>
  );
}

function StorageCard({ storages }: { storages: Cluster['storages'] }) {
  // shared storages appear once per node; one row is enough
  const seen = new Set<string>();
  const rows = storages.filter((storage) => {
    if (!storage.shared) {
      return true;
    }
    if (seen.has(storage.name)) {
      return false;
    }
    seen.add(storage.name);
    return true;
  });

  return (
    <Card title="Storage">
      <Table
        head={
          <>
            <Th>Storage</Th>
            <Th>Type</Th>
            <Th>Used</Th>
            <Th>Holds</Th>
          </>
        }
      >
        {rows.map((storage) => (
          <tr key={storage.id}>
            <Td>
              <div className="flex items-center gap-2">
                <span className="font-medium">{storage.name}</span>
                {storage.status !== 'available' ? (
                  <Pill health="degraded">{storage.status ?? 'unknown'}</Pill>
                ) : null}
              </div>
              <div className="text-xs text-muted">{storage.shared ? 'shared' : storage.node}</div>
            </Td>
            <Td>
              <Tag>{storage.type ?? '—'}</Tag>
            </Td>
            <Td>
              <Bar
                value={ratio(storage.used, storage.total)}
                label={`${bytes(storage.used)} / ${bytes(storage.total)}`}
              />
            </Td>
            <Td className="text-xs text-muted">{storage.content.join(', ')}</Td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}

const kb = (value: number | null | undefined) => (value == null ? null : value * 1024);

function UnraidCard({ fetchKey }: { fetchKey: number }) {
  const data = useLazyLoadQuery<ProxmoxPageUnraidQuery>(
    graphql`
      query ProxmoxPageUnraidQuery {
        homeUnraid {
          recordedAt
          array {
            state
            kilobytesUsed
            kilobytesTotal
            parityStatus
            parityProgress
            parityErrors
            parityRunning
          }
          disks {
            name
            kind
            status
            temperature
            fsUsedKb
            fsSizeKb
            errors
            spinning
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const unraid = data.homeUnraid;
  if (!unraid) {
    return null;
  }
  const { array } = unraid;
  const started = array.state.toLowerCase() === 'started';

  return (
    <Card
      title={`Unraid (${UNRAID} VM)`}
      actions={
        <span className="text-xs text-muted" title={absolute(unraid.recordedAt)}>
          recorded {ago(unraid.recordedAt)}
        </span>
      }
    >
      <div className="grid gap-4 p-4 md:grid-cols-3">
        <div className="space-y-2">
          <Pill health={started ? 'ready' : 'degraded'}>array {array.state}</Pill>
          <Bar
            value={ratio(array.kilobytesUsed, array.kilobytesTotal)}
            label={`${bytes(kb(array.kilobytesUsed))} / ${bytes(kb(array.kilobytesTotal))}`}
          />
        </div>
        <div className="space-y-1 text-sm">
          <p className="text-xs text-muted">Parity</p>
          <Pill
            health={
              array.parityRunning
                ? 'progressing'
                : (array.parityErrors ?? 0) > 0
                  ? 'degraded'
                  : 'ready'
            }
          >
            {array.parityRunning ? `checking ${array.parityProgress ?? 0}%` : array.parityStatus}
          </Pill>
          {array.parityErrors ? (
            <p className="text-xs text-bad">{array.parityErrors} errors</p>
          ) : null}
        </div>
      </div>
      <Table
        head={
          <>
            <Th>Disk</Th>
            <Th>Status</Th>
            <Th>Used</Th>
            <Th>Temp</Th>
            <Th>Errors</Th>
          </>
        }
      >
        {unraid.disks.map((disk) => (
          <tr key={disk.name}>
            <Td>
              <span className="font-medium">{disk.name}</span>
              <span className="ml-2 text-xs text-muted">{disk.kind}</span>
            </Td>
            <Td>
              <Pill
                health={
                  disk.status?.includes('OK') || disk.status === 'DISK_OK'
                    ? 'ready'
                    : disk.status
                      ? 'degraded'
                      : 'unknown'
                }
              >
                {disk.spinning === false ? 'spun down' : (disk.status ?? 'unknown')}
              </Pill>
            </Td>
            <Td>
              {disk.fsSizeKb ? (
                <Bar
                  value={ratio(disk.fsUsedKb, disk.fsSizeKb)}
                  label={`${bytes(kb(disk.fsUsedKb))} / ${bytes(kb(disk.fsSizeKb))}`}
                />
              ) : (
                <span className="text-muted">—</span>
              )}
            </Td>
            <Td className={cn('tabular-nums', (disk.temperature ?? 0) >= 50 && 'text-warn')}>
              {disk.temperature != null ? `${disk.temperature}°C` : '—'}
            </Td>
            <Td className={cn('tabular-nums', (disk.errors ?? 0) > 0 && 'text-bad')}>
              {disk.errors ?? 0}
            </Td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}
