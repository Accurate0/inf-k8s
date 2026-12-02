import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { graphql, useFragment, useLazyLoadQuery, useSubscription } from 'react-relay';
import { Link, useParams } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Card, Empty, External, Field, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, bytes, cores } from '@/lib/format';
import { duration, NODE_HEALTH_LABEL, nodeHealth, percent, ratio } from '@/lib/infra';
import { useCan } from '@/lib/me';
import type { NodePage_node$key } from './__generated__/NodePage_node.graphql';
import type { NodePageQuery } from './__generated__/NodePageQuery.graphql';
import type { NodePageSubscription } from './__generated__/NodePageSubscription.graphql';
import { Bar, Table, Td, Th } from './parts';

export function NodePage() {
  const { name = '' } = useParams();
  const canProxmox = useCan('proxmox:cluster:read');

  const data = useLazyLoadQuery<NodePageQuery>(
    graphql`
      query NodePageQuery($name: String!, $proxmox: Boolean!) {
        kubernetesNode(name: $name) {
          ...NodePage_node
          proxmoxGuest @include(if: $proxmox) {
            vmid
            type
            node
            status
            uptimeSeconds
            cpu
            cpus
            memory
            memoryTotal
            url
          }
        }
      }
    `,
    { name, proxmox: canProxmox },
  );

  const config = useMemo<GraphQLSubscriptionConfig<NodePageSubscription>>(
    () => ({
      subscription: graphql`
        subscription NodePageSubscription($name: String!) {
          kubernetesNodeUpdates(name: $name) {
            ...NodePage_node
          }
        }
      `,
      variables: { name },
    }),
    [name],
  );
  useSubscription(config);

  const node = data.kubernetesNode;
  if (!node) {
    return (
      <Empty>
        No node named <span className="font-mono">{name}</span>.{' '}
        <Link to="/infra/nodes" className="text-accent">
          Back to nodes
        </Link>
      </Empty>
    );
  }

  return <NodeView node={node} guest={node.proxmoxGuest ?? null} />;
}

type Guest = {
  readonly vmid: number;
  readonly type: string;
  readonly node: string | null | undefined;
  readonly status: string | null | undefined;
  readonly uptimeSeconds: number | null | undefined;
  readonly cpu: number | null | undefined;
  readonly cpus: number | null | undefined;
  readonly memory: number | null | undefined;
  readonly memoryTotal: number | null | undefined;
  readonly url: string;
} | null;

function NodeView({ node: key, guest }: { node: NodePage_node$key; guest: Guest }) {
  const node = useFragment(
    graphql`
      fragment NodePage_node on KubernetesNode {
        id
        name
        roles
        ready
        unschedulable
        internalIp
        kubeletVersion
        osImage
        kernelVersion
        createdAt
        conditions {
          type
          status
          reason
          message
          healthy
          changedAt
        }
        taints {
          key
          value
          effect
        }
        capacity {
          cpu
          cpuAllocatable
          cpuRequested
          memory
          memoryAllocatable
          memoryRequested
          pods
          podsRunning
        }
        usage {
          cpu
          memory
          memoryTotal
          disk
          diskTotal
        }
        pods {
          name
          namespace
          phase
          ready
          restarts
          startedAt
          fluxApp {
            name
          }
        }
      }
    `,
    key,
  );

  const health = nodeHealth(node);
  const { capacity, usage } = node;
  const pods = [...node.pods].sort(
    (a, b) =>
      (a.fluxApp?.name ?? `~${a.namespace}`).localeCompare(b.fluxApp?.name ?? `~${b.namespace}`) ||
      a.name.localeCompare(b.name),
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-6">
      <header>
        <Link
          to="/infra/nodes"
          className="mb-2 inline-flex items-center gap-1 text-xs text-muted hover:text-fg"
        >
          <ArrowLeft className="size-3" /> Nodes
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">{node.name}</h1>
          <Pill health={health}>{NODE_HEALTH_LABEL[health]}</Pill>
          {node.roles.map((role) => (
            <Tag key={role}>{role}</Tag>
          ))}
        </div>
      </header>

      <Card>
        <dl className="grid grid-cols-2 gap-4 p-4 md:grid-cols-4 xl:grid-cols-6">
          <Field label="Internal IP">{node.internalIp ?? '—'}</Field>
          <Field label="Kubelet">{node.kubeletVersion ?? '—'}</Field>
          <Field label="OS">{node.osImage ?? '—'}</Field>
          <Field label="Kernel">{node.kernelVersion ?? '—'}</Field>
          <Field label="Joined">
            <span title={absolute(node.createdAt)}>{ago(node.createdAt)}</span>
          </Field>
          <Field label="Pods">
            {capacity.podsRunning} / {capacity.pods ?? '—'}
          </Field>
        </dl>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Requests against allocatable">
          <div className="grid grid-cols-2 gap-6 p-4">
            <Bar
              value={ratio(capacity.cpuRequested, capacity.cpuAllocatable)}
              label={`CPU ${cores(capacity.cpuRequested)} / ${cores(capacity.cpuAllocatable)}`}
            />
            <Bar
              value={ratio(capacity.memoryRequested, capacity.memoryAllocatable)}
              label={`Memory ${bytes(capacity.memoryRequested)} / ${bytes(capacity.memoryAllocatable)}`}
            />
          </div>
        </Card>
        <Card title="Host usage">
          <div className="grid grid-cols-3 gap-6 p-4">
            <Bar value={usage?.cpu} label={`CPU ${percent(usage?.cpu)}`} />
            <Bar
              value={ratio(usage?.memory, usage?.memoryTotal)}
              label={`Memory ${bytes(usage?.memory)}`}
            />
            <Bar
              value={ratio(usage?.disk, usage?.diskTotal)}
              label={`Disk ${bytes(usage?.disk)}`}
            />
          </div>
        </Card>
      </div>

      {guest ? (
        <Card
          title={`Runs in Proxmox ${guest.type === 'lxc' ? 'container' : 'VM'} ${guest.vmid}`}
          actions={<External href={guest.url}>Open in Proxmox</External>}
        >
          <dl className="grid grid-cols-2 gap-4 p-4 md:grid-cols-5">
            <Field label="Host">
              <Link to="/infra/proxmox" className="hover:text-accent">
                {guest.node ?? '—'}
              </Link>
            </Field>
            <Field label="Status">{guest.status ?? '—'}</Field>
            <Field label="Uptime">{duration(guest.uptimeSeconds)}</Field>
            <Field label="CPU">
              {percent(guest.cpu)} of {guest.cpus ?? '—'}
            </Field>
            <Field label="Memory">
              {bytes(guest.memory)} / {bytes(guest.memoryTotal)}
            </Field>
          </dl>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Conditions">
          <Table
            head={
              <>
                <Th>Type</Th>
                <Th>Status</Th>
                <Th>Reason</Th>
                <Th>Changed</Th>
              </>
            }
          >
            {node.conditions.map((condition) => (
              <tr key={condition.type}>
                <Td className="font-medium">{condition.type}</Td>
                <Td className={cn(condition.healthy ? 'text-ok' : 'text-bad')}>
                  {condition.status}
                </Td>
                <Td className="text-xs text-muted" title={condition.message ?? undefined}>
                  {condition.reason ?? '—'}
                </Td>
                <Td className="text-xs">{ago(condition.changedAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title="Taints">
          {node.taints.length === 0 && !node.unschedulable ? (
            <Empty>No taints; anything can schedule here.</Empty>
          ) : (
            <div className="flex flex-wrap gap-2 p-4">
              {node.unschedulable ? <Tag className="text-idle">cordoned</Tag> : null}
              {node.taints.map((taint) => (
                <Tag key={`${taint.key}:${taint.effect}`}>
                  {taint.key}
                  {taint.value ? `=${taint.value}` : ''}:{taint.effect}
                </Tag>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title={`Pods (${pods.length})`}>
        <Table
          head={
            <>
              <Th>App</Th>
              <Th>Pod</Th>
              <Th>Namespace</Th>
              <Th>Phase</Th>
              <Th>Restarts</Th>
              <Th>Started</Th>
            </>
          }
        >
          {pods.map((pod) => (
            <tr key={`${pod.namespace}/${pod.name}`} className="hover:bg-subtle/60">
              <Td>
                {pod.fluxApp ? (
                  <Link
                    to={`/apps/${pod.fluxApp.name}/workloads`}
                    className="font-medium hover:text-accent"
                  >
                    {pod.fluxApp.name}
                  </Link>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Td>
              <Td className="font-mono text-xs">{pod.name}</Td>
              <Td className="text-xs text-muted">{pod.namespace}</Td>
              <Td>
                <Pill
                  health={
                    pod.ready ? 'ready' : pod.phase === 'Pending' ? 'progressing' : 'degraded'
                  }
                >
                  {pod.phase ?? 'Unknown'}
                </Pill>
              </Td>
              <Td className={cn('tabular-nums', pod.restarts > 0 && 'text-warn')}>
                {pod.restarts}
              </Td>
              <Td className="text-xs">{ago(pod.startedAt)}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
