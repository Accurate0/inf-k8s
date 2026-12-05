import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { millis, perSecond } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import { Table, Td, Th } from '../infra/parts';
import type { OperationsTabQuery } from './__generated__/OperationsTabQuery.graphql';
import { NoGraph } from './GraphPage';

const ROOT: Record<string, string> = {
  query: 'Query',
  mutation: 'Mutation',
  subscription: 'Subscription',
};

export function OperationsTab() {
  const fetchKey = usePoll();
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

  const { graphSupergraph: graph } = useLazyLoadQuery<OperationsTabQuery>(
    graphql`
      query OperationsTabQuery {
        graphSupergraph {
          operations {
            id
            name
            kind
            document
            rootFields
            persisted
            traffic {
              requestsPerSecond
              p95Ms
            }
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  if (!graph) {
    return <NoGraph />;
  }

  const needle = filter.trim().toLowerCase();
  const operations = [...graph.operations]
    .filter(
      (operation) =>
        !needle ||
        (operation.name ?? '').toLowerCase().includes(needle) ||
        operation.rootFields.some((field) => field.toLowerCase().includes(needle)),
    )
    .sort(
      (a, b) =>
        (b.traffic?.requestsPerSecond ?? -1) - (a.traffic?.requestsPerSecond ?? -1) ||
        (a.name ?? '').localeCompare(b.name ?? ''),
    );
  const persisted = graph.operations.filter((operation) => operation.persisted).length;

  return (
    <Card
      title={`${graph.operations.length} operations, ${persisted} persisted`}
      actions={
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by name or field"
          className="h-7 w-56 rounded-md border border-line bg-panel px-2 text-sm font-normal"
        />
      }
    >
      {operations.length === 0 ? (
        <Empty>No operations match.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th className="w-6" />
              <Th>Operation</Th>
              <Th>Kind</Th>
              <Th>Root fields</Th>
              <Th className="text-right">Requests (1h)</Th>
              <Th className="text-right">p95</Th>
              <Th>Persisted</Th>
            </>
          }
        >
          {operations.map((operation) => {
            const key = operation.id ?? operation.name ?? '';
            const expanded = open === key;
            return (
              <Fragment key={key}>
                <tr
                  onClick={() => operation.document && setOpen(expanded ? null : key)}
                  className={cn(operation.document && 'cursor-pointer hover:bg-subtle')}
                >
                  <Td className="text-muted">
                    {operation.document ? (
                      expanded ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )
                    ) : null}
                  </Td>
                  <Td className="font-mono text-sm">{operation.name ?? 'anonymous'}</Td>
                  <Td className="text-xs text-muted">{operation.kind ?? '—'}</Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {operation.rootFields.map((field) => (
                        <Link
                          key={field}
                          to={`/graph/schema?type=${ROOT[operation.kind ?? 'query']}&field=${field}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <Tag className="hover:text-accent">{field}</Tag>
                        </Link>
                      ))}
                    </span>
                  </Td>
                  <Td className="text-right font-mono text-xs">
                    {perSecond(operation.traffic?.requestsPerSecond)}
                  </Td>
                  <Td className="text-right font-mono text-xs">
                    {millis(operation.traffic?.p95Ms)}
                  </Td>
                  <Td>
                    {operation.persisted ? (
                      <Tag className="text-ok">{operation.id?.slice(0, 10)}</Tag>
                    ) : (
                      <span className="text-xs text-muted">sent as text</span>
                    )}
                  </Td>
                </tr>
                {expanded && operation.document ? (
                  <tr>
                    <td colSpan={7} className="bg-subtle/40 px-4 py-3">
                      <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
                        {operation.document}
                      </pre>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </Table>
      )}
    </Card>
  );
}
