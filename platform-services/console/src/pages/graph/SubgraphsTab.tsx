import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Card, Dot, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { millis, perSecond } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import { appHealth } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type {
  SubgraphsTabQuery,
  SubgraphsTabQuery$data,
} from './__generated__/SubgraphsTabQuery.graphql';
import { NoGraph, ScopeTags } from './GraphPage';

// the router's own plugins answer at a placeholder host
const plugin = (url: string) => {
  try {
    return new URL(url).hostname.endsWith('.invalid');
  } catch {
    return false;
  }
};

type Subgraph = NonNullable<SubgraphsTabQuery$data['graphSupergraph']>['subgraphs'][number];

export function SubgraphsTab() {
  const fetchKey = usePoll();
  const [params, setParams] = useSearchParams();
  const open = params.get('subgraph');

  const { graphSupergraph: graph } = useLazyLoadQuery<SubgraphsTabQuery>(
    graphql`
      query SubgraphsTabQuery {
        graphSupergraph {
          subgraphs {
            name
            url
            types
            fluxApp {
              name
              ready
              reconciling
              suspended
            }
            traffic {
              requestsPerSecond
              errorsPerSecond
              p95Ms
            }
            rootFields {
              operation
              field {
                name
                type
                scopes
                deprecationReason
                arguments {
                  name
                  type
                }
              }
            }
            scopes {
              name
              description
              groups
              clients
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

  const toggle = (name: string) =>
    setParams(open === name ? {} : { subgraph: name }, { replace: true });

  return (
    <Card>
      <Table
        head={
          <>
            <Th className="w-6" />
            <Th>Subgraph</Th>
            <Th className="text-right">Calls</Th>
            <Th className="text-right">Errors</Th>
            <Th className="text-right">p95</Th>
            <Th className="text-right">Root fields</Th>
            <Th className="text-right">Types</Th>
            <Th>Service</Th>
          </>
        }
      >
        {graph.subgraphs.map((subgraph) => {
          const expanded = open === subgraph.name;
          const errors = subgraph.traffic?.errorsPerSecond ?? 0;
          return (
            <Fragment key={subgraph.name}>
              <tr
                onClick={() => toggle(subgraph.name)}
                className={cn('cursor-pointer hover:bg-subtle', expanded && 'bg-subtle')}
              >
                <Td className="text-muted">
                  {expanded ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                </Td>
                <Td>
                  <span className="flex items-center gap-2 font-medium">
                    <Dot
                      health={subgraph.fluxApp ? appHealth(subgraph.fluxApp) : 'unknown'}
                      className={subgraph.fluxApp ? undefined : 'invisible'}
                    />
                    {subgraph.name}
                  </span>
                </Td>
                <Td className="text-right font-mono text-xs">
                  {perSecond(subgraph.traffic?.requestsPerSecond)}
                </Td>
                <Td className={cn('text-right font-mono text-xs', errors > 0 && 'text-bad')}>
                  {perSecond(subgraph.traffic?.errorsPerSecond)}
                </Td>
                <Td className="text-right font-mono text-xs">{millis(subgraph.traffic?.p95Ms)}</Td>
                <Td className="text-right font-mono text-xs">{subgraph.rootFields.length}</Td>
                <Td className="text-right font-mono text-xs">{subgraph.types.length}</Td>
                <Td className="max-w-80 truncate font-mono text-xs text-muted" title={subgraph.url}>
                  {plugin(subgraph.url) ? (
                    <span className="font-sans">built into the router</span>
                  ) : (
                    subgraph.url.replace(/^https?:\/\//, '')
                  )}
                </Td>
              </tr>
              {expanded ? (
                <tr>
                  <td colSpan={8} className="bg-subtle/40 px-4 py-4">
                    <SubgraphDetail subgraph={subgraph} />
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </Table>
    </Card>
  );
}

function SubgraphDetail({ subgraph }: { subgraph: Subgraph }) {
  const roots = ['Query', 'Mutation', 'Subscription'].map((operation) => ({
    operation,
    fields: subgraph.rootFields.filter((root) => root.operation === operation),
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        {roots
          .filter(({ fields }) => fields.length)
          .map(({ operation, fields }) => (
            <div key={operation}>
              <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">
                {operation}
              </p>
              <ul className="space-y-1">
                {fields.map(({ field }) => (
                  <li key={field.name} className="flex flex-wrap items-center gap-2 text-sm">
                    <Link
                      to={`/graph/schema?type=${operation}&field=${field.name}`}
                      className={cn(
                        'font-mono hover:text-accent',
                        field.deprecationReason && 'line-through opacity-70',
                      )}
                    >
                      {field.name}
                      {field.arguments.length ? (
                        <span className="text-muted">
                          ({field.arguments.map((arg) => `${arg.name}: ${arg.type}`).join(', ')})
                        </span>
                      ) : null}
                      <span className="text-muted">: {field.type}</span>
                    </Link>
                    <ScopeTags scopes={field.scopes} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
      <div className="space-y-4">
        {subgraph.fluxApp ? (
          <div>
            <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">App</p>
            <Link to={`/apps/${subgraph.fluxApp.name}`}>
              <Pill health={appHealth(subgraph.fluxApp)}>{subgraph.fluxApp.name}</Pill>
            </Link>
          </div>
        ) : null}
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">Scopes</p>
          {subgraph.scopes.length ? (
            <ul className="space-y-2">
              {subgraph.scopes.map((scope) => (
                <li key={scope.name} className="text-sm">
                  <Link
                    to={`/graph/scopes?scope=${encodeURIComponent(scope.name)}`}
                    className="font-mono text-xs text-warn hover:underline"
                  >
                    {scope.name}
                  </Link>
                  {scope.description ? (
                    <p className="text-xs text-muted">{scope.description}</p>
                  ) : null}
                  <p className="text-xs text-muted">
                    {scope.groups.join(', ') || 'no groups'} · {scope.clients.join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-muted">none declared</p>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">Types</p>
          <div className="flex flex-wrap gap-1">
            {subgraph.types.map((type) => (
              <Link key={type} to={`/graph/schema?type=${type}`}>
                <Tag className="hover:text-accent">{type}</Tag>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
