import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, External, Pill, Tag } from '@/components/ui';
import { absolute, ago, bytes } from '@/lib/format';
import { backupHealth, duration, ratio, usePoll } from '@/lib/infra';
import { useCan } from '@/lib/me';
import type { Health } from '@/lib/status';
import type {
  ProxmoxPageQuery,
  ProxmoxPageQuery$data,
} from './__generated__/ProxmoxPageQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

type Cluster = NonNullable<ProxmoxPageQuery$data['proxmoxCluster']>;
type Guest = Cluster['guests'][number];

const guestHealth = (guest: Guest): Health =>
  guest.status === 'running' ? 'ready' : guest.status === 'stopped' ? 'suspended' : 'unknown';

export function ProxmoxPage() {
  const fetchKey = usePoll();
  const canNodes = useCan('kubernetes:node:read');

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
                <div className="space-y-2">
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
                <Bar value={guest.cpu} label={`${guest.cpus ?? '—'} cores`} />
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
