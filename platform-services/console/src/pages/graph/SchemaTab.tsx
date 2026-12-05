import { Suspense, useEffect, useMemo, useRef } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { SchemaTabQuery } from './__generated__/SchemaTabQuery.graphql';
import type { SchemaTabTypeQuery } from './__generated__/SchemaTabTypeQuery.graphql';
import { NoGraph, ScopeTags, SubgraphTags } from './GraphPage';

const KIND_LABEL: Record<string, string> = {
  OBJECT: 'type',
  INTERFACE: 'interface',
  INPUT: 'input',
  ENUM: 'enum',
  UNION: 'union',
  SCALAR: 'scalar',
};

const ROOTS = ['Query', 'Mutation', 'Subscription'];

const named = (type: string) => type.replace(/[[\]!]/g, '');

export function SchemaTab() {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const subgraph = params.get('in') ?? '';
  const selected = params.get('type');

  const { graphSupergraph: graph } = useLazyLoadQuery<SchemaTabQuery>(
    graphql`
      query SchemaTabQuery {
        graphSupergraph {
          subgraphs {
            name
          }
          types {
            name
            kind
            subgraphs
            fieldCount
            fields {
              name
            }
          }
        }
      }
    `,
    {},
    { fetchPolicy: 'store-or-network' },
  );

  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    setParams(next, { replace: true });
  };

  const needle = search.trim().toLowerCase();
  const types = useMemo(
    () =>
      (graph?.types ?? [])
        .filter((type) => !subgraph || type.subgraphs.includes(subgraph))
        .map((type) => ({
          type,
          matches: needle
            ? type.fields.filter((field) => field.name.toLowerCase().includes(needle))
            : [],
        }))
        .filter(
          ({ type, matches }) =>
            !needle || type.name.toLowerCase().includes(needle) || matches.length > 0,
        ),
    [graph, subgraph, needle],
  );

  if (!graph) {
    return <NoGraph />;
  }

  const names = new Set(graph.types.map((type) => type.name));

  return (
    <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
      <Card className="flex max-h-[calc(100vh-14rem)] flex-col">
        <div className="flex gap-2 border-b border-line p-2">
          <input
            value={search}
            onChange={(event) => set({ q: event.target.value || null })}
            placeholder="Find a type or field"
            className="h-8 min-w-0 flex-1 rounded-md border border-line bg-panel px-2 text-sm"
          />
          <select
            value={subgraph}
            onChange={(event) => set({ in: event.target.value || null })}
            className="h-8 rounded-md border border-line bg-panel px-1 text-sm"
          >
            <option value="">all</option>
            {graph.subgraphs.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <ul className="flex-1 overflow-y-auto py-1">
          {types.map(({ type, matches }) => (
            <li key={type.name}>
              <button
                onClick={() => set({ type: type.name, field: null })}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-1 text-left text-sm hover:bg-subtle',
                  selected === type.name && 'bg-subtle font-medium',
                )}
              >
                <span className="min-w-0 flex-1 truncate font-mono">{type.name}</span>
                <span className="text-xs text-muted">{KIND_LABEL[type.kind] ?? type.kind}</span>
                <span className="w-8 text-right font-mono text-xs text-muted">
                  {type.fieldCount || ''}
                </span>
              </button>
              {matches.slice(0, 8).map((field) => (
                <button
                  key={field.name}
                  onClick={() => set({ type: type.name, field: field.name })}
                  className="block w-full truncate py-0.5 pr-3 pl-7 text-left font-mono text-xs text-muted hover:bg-subtle hover:text-fg"
                >
                  .{field.name}
                </button>
              ))}
            </li>
          ))}
          {types.length === 0 ? (
            <li className="px-3 py-6 text-center text-muted">No match.</li>
          ) : null}
        </ul>
        <p className="border-t border-line px-3 py-1.5 text-xs text-muted">
          {types.length} of {graph.types.length} types
        </p>
      </Card>
      {selected ? (
        <Suspense
          fallback={
            <Card>
              <Spinner />
            </Card>
          }
        >
          <TypeDetail name={selected} field={params.get('field')} names={names} />
        </Suspense>
      ) : (
        <Card>
          <Empty>Pick a type to see its fields, who resolves them and the scopes they need.</Empty>
        </Card>
      )}
    </div>
  );
}

function TypeRef({ type, names }: { type: string; names: ReadonlySet<string> }) {
  const name = named(type);
  if (!names.has(name)) {
    return <span className="text-muted">{type}</span>;
  }
  const [before, after] = type.split(name);
  return (
    <span className="text-muted">
      {before}
      <Link to={`/graph/schema?type=${name}`} className="text-accent hover:underline">
        {name}
      </Link>
      {after}
    </span>
  );
}

function TypeDetail({
  name,
  field,
  names,
}: {
  name: string;
  field: string | null;
  names: ReadonlySet<string>;
}) {
  const { graphSupergraph: graph } = useLazyLoadQuery<SchemaTabTypeQuery>(
    graphql`
      query SchemaTabTypeQuery($name: String!) {
        graphSupergraph {
          type(name: $name) {
            name
            kind
            description
            subgraphs
            keys
            values
            members
            fields {
              name
              type
              description
              subgraphs
              scopes
              deprecationReason
              arguments {
                name
                type
                defaultValue
                description
              }
            }
          }
        }
      }
    `,
    { name },
    { fetchPolicy: 'store-or-network' },
  );

  const highlighted = useRef<HTMLLIElement>(null);
  useEffect(() => {
    highlighted.current?.scrollIntoView({ block: 'center' });
  }, [name, field]);

  const type = graph?.type;
  if (!type) {
    return (
      <Card>
        <Empty>
          No type named <Tag>{name}</Tag> in the supergraph.
        </Empty>
      </Card>
    );
  }

  const owners = new Set(type.subgraphs);

  return (
    <Card
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-normal text-muted">
            {KIND_LABEL[type.kind] ?? type.kind}
          </span>
          <span className="font-mono">{type.name}</span>
        </span>
      }
      actions={<SubgraphTags names={type.subgraphs} />}
      className="max-h-[calc(100vh-14rem)] overflow-y-auto"
    >
      <div className="space-y-4 p-4">
        {type.description ? <p className="text-sm text-muted">{type.description}</p> : null}
        {type.keys.length ? (
          <p className="text-xs text-muted">
            Entity keyed by{' '}
            {type.keys.map((key) => (
              <Tag key={key} className="mr-1">
                {key}
              </Tag>
            ))}
          </p>
        ) : null}
        {type.members.length ? (
          <p className="flex flex-wrap gap-1 text-sm">
            {type.members.map((member) => (
              <TypeRef key={member} type={member} names={names} />
            ))}
          </p>
        ) : null}
        {type.values.length ? (
          <ul className="flex flex-wrap gap-1">
            {type.values.map((value) => (
              <Tag key={value}>{value}</Tag>
            ))}
          </ul>
        ) : null}
        {type.fields.length ? (
          <ul className="divide-y divide-line rounded-md border border-line">
            {type.fields.map((child) => {
              const shared =
                owners.size > 1 &&
                (child.subgraphs.length !== owners.size ||
                  child.subgraphs.some((owner) => !owners.has(owner)));
              const active = child.name === field;
              return (
                <li
                  key={child.name}
                  ref={active ? highlighted : undefined}
                  className={cn('space-y-1 px-3 py-2', active && 'bg-accent/8')}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'font-mono text-sm',
                        child.deprecationReason && 'line-through opacity-70',
                      )}
                    >
                      {child.name}
                      {child.arguments.length ? (
                        <span className="text-muted">
                          (
                          {child.arguments.map((arg, index) => (
                            <span key={arg.name}>
                              {index ? ', ' : ''}
                              {arg.name}: <TypeRef type={arg.type} names={names} />
                              {arg.defaultValue ? ` = ${arg.defaultValue}` : ''}
                            </span>
                          ))}
                          )
                        </span>
                      ) : null}
                      <span className="text-muted">: </span>
                      <TypeRef type={child.type} names={names} />
                    </span>
                    {shared ? <SubgraphTags names={child.subgraphs} /> : null}
                    {child.scopes.length || ROOTS.includes(type.name) ? (
                      <ScopeTags scopes={child.scopes} />
                    ) : null}
                  </div>
                  {child.description ? (
                    <p className="text-xs text-muted">{child.description}</p>
                  ) : null}
                  {child.deprecationReason ? (
                    <p className="text-xs text-warn">Deprecated: {child.deprecationReason}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </Card>
  );
}
