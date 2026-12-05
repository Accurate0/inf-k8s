import { useEffect, useRef } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Card, Empty, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useMe } from '@/lib/me';
import { Table, Td, Th } from '../infra/parts';
import type { ScopesTabQuery } from './__generated__/ScopesTabQuery.graphql';
import { NoGraph } from './GraphPage';

export function ScopesTab() {
  const me = useMe();
  const [params, setParams] = useSearchParams();
  const selected = params.get('scope');
  const filter = params.get('q') ?? '';

  const { graphSupergraph: graph } = useLazyLoadQuery<ScopesTabQuery>(
    graphql`
      query ScopesTabQuery {
        graphSupergraph {
          scopes {
            name
            description
            subgraph
            groups
            clients
            fields
          }
        }
      }
    `,
    {},
    { fetchPolicy: 'store-or-network' },
  );

  const highlighted = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    highlighted.current?.scrollIntoView({ block: 'center' });
  }, [selected]);

  if (!graph) {
    return <NoGraph />;
  }
  if (!graph.scopes.length) {
    return (
      <Card>
        <Empty>The router's config map has no scope registry yet.</Empty>
      </Card>
    );
  }

  const needle = filter.trim().toLowerCase();
  const scopes = graph.scopes.filter(
    (scope) =>
      !needle ||
      scope.name.toLowerCase().includes(needle) ||
      scope.groups.some((group) => group.toLowerCase().includes(needle)) ||
      scope.clients.some((client) => client.toLowerCase().includes(needle)),
  );
  const held = scopes.filter((scope) => me.scopes.has(scope.name)).length;

  return (
    <Card
      title={`${graph.scopes.length} scopes; your token holds ${held} of these`}
      actions={
        <input
          value={filter}
          onChange={(event) =>
            setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })
          }
          placeholder="Filter by scope, group or client"
          className="h-7 w-64 rounded-md border border-line bg-panel px-2 text-sm font-normal"
        />
      }
    >
      <Table
        head={
          <>
            <Th>Scope</Th>
            <Th>Subgraph</Th>
            <Th>Granted to groups</Th>
            <Th>Clients</Th>
            <Th>Guards</Th>
          </>
        }
      >
        {scopes.map((scope) => {
          const active = scope.name === selected;
          return (
            <tr
              key={scope.name}
              ref={active ? highlighted : undefined}
              className={cn('align-top', active && 'bg-accent/8')}
            >
              <Td>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">{scope.name}</span>
                  {me.scopes.has(scope.name) ? <Tag className="text-ok">held</Tag> : null}
                </div>
                {scope.description ? (
                  <p className="mt-0.5 text-xs text-muted">{scope.description}</p>
                ) : null}
              </Td>
              <Td>
                <Link to={`/graph?subgraph=${scope.subgraph}`}>
                  <Tag className="hover:text-accent">{scope.subgraph}</Tag>
                </Link>
              </Td>
              <Td className="font-mono text-xs">{scope.groups.join(', ') || '—'}</Td>
              <Td className="font-mono text-xs">{scope.clients.join(', ') || '—'}</Td>
              <Td>
                <span className="flex flex-wrap gap-1">
                  {scope.fields.map((coordinate) => {
                    const [type, field] = coordinate.split('.');
                    return (
                      <Link
                        key={coordinate}
                        to={`/graph/schema?type=${type}${field ? `&field=${field}` : ''}`}
                      >
                        <Tag className="hover:text-accent">{coordinate}</Tag>
                      </Link>
                    );
                  })}
                </span>
              </Td>
            </tr>
          );
        })}
      </Table>
    </Card>
  );
}
