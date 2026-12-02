import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { bytes, cores } from '@/lib/format';
import { NODE_HEALTH_LABEL, nodeHealth, ratio, usePoll } from '@/lib/infra';
import type { NodesPageQuery, NodesPageQuery$data } from './__generated__/NodesPageQuery.graphql';
import { Bar, PageHeader, Table, Td, Th } from './parts';

type NodeRow = NonNullable<NodesPageQuery$data['kubernetesNodes']>[number];

export function NodesPage() {
  const fetchKey = usePoll();
  const data = useLazyLoadQuery<NodesPageQuery>(
    graphql`
      query NodesPageQuery {
        kubernetesNodes {
          name
          roles
          ready
          unschedulable
          internalIp
          kubeletVersion
          conditions {
            type
            healthy
          }
          capacity {
            cpuAllocatable
            cpuRequested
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
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const nodes = data.kubernetesNodes ?? [];

  return (
    <div className="mx-auto max-w-[1600px] p-6">
      <PageHeader title="Nodes">{nodes.length} nodes in the cluster</PageHeader>
      <Card>
        {nodes.length === 0 ? (
          <Empty>No nodes.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>CPU requested</Th>
                <Th>Memory requested</Th>
                <Th>CPU used</Th>
                <Th>Memory used</Th>
                <Th>Root disk</Th>
                <Th>Pods</Th>
                <Th>Version</Th>
              </>
            }
          >
            {nodes.map((node) => (
              <NodeLine key={node.name} node={node} />
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

function NodeLine({ node }: { node: NodeRow }) {
  const health = nodeHealth(node);
  const { capacity, usage } = node;
  const pressure = node.conditions.filter((c) => !c.healthy && c.type !== 'Ready');

  return (
    <tr className="hover:bg-subtle/60">
      <Td>
        <Link to={`/infra/nodes/${node.name}`} className="font-medium hover:text-accent">
          {node.name}
        </Link>
        <div className="mt-0.5 flex flex-wrap gap-1">
          {node.roles.map((role) => (
            <Tag key={role}>{role}</Tag>
          ))}
          {node.internalIp ? <Tag>{node.internalIp}</Tag> : null}
        </div>
      </Td>
      <Td>
        <Pill health={health}>{NODE_HEALTH_LABEL[health]}</Pill>
        {pressure.length ? (
          <div className="mt-1 text-xs text-warn">{pressure.map((c) => c.type).join(', ')}</div>
        ) : null}
      </Td>
      <Td>
        <Bar
          value={ratio(capacity.cpuRequested, capacity.cpuAllocatable)}
          label={`${cores(capacity.cpuRequested)} / ${cores(capacity.cpuAllocatable)}`}
        />
      </Td>
      <Td>
        <Bar
          value={ratio(capacity.memoryRequested, capacity.memoryAllocatable)}
          label={`${bytes(capacity.memoryRequested)} / ${bytes(capacity.memoryAllocatable)}`}
        />
      </Td>
      <Td>
        <Bar value={usage?.cpu} />
      </Td>
      <Td>
        <Bar
          value={ratio(usage?.memory, usage?.memoryTotal)}
          label={`${bytes(usage?.memory)} / ${bytes(usage?.memoryTotal)}`}
        />
      </Td>
      <Td>
        <Bar
          value={ratio(usage?.disk, usage?.diskTotal)}
          label={`${bytes(usage?.disk)} / ${bytes(usage?.diskTotal)}`}
        />
      </Td>
      <Td className="whitespace-nowrap tabular-nums">
        {capacity.podsRunning}
        <span className="text-muted"> / {capacity.pods ?? '—'}</span>
      </Td>
      <Td className="font-mono text-xs text-muted">{node.kubeletVersion ?? '—'}</Td>
    </tr>
  );
}
