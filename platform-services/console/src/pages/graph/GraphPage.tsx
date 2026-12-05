import { Suspense, type ReactNode } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, External, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { millis, perSecond } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import { GRAFANA } from '@/lib/links';
import type { GraphPageQuery } from './__generated__/GraphPageQuery.graphql';
import { ChangesTab } from './ChangesTab';
import { OperationsTab } from './OperationsTab';
import { SchemaTab } from './SchemaTab';
import { ScopesTab } from './ScopesTab';
import { SubgraphsTab } from './SubgraphsTab';

const TABS = [
  { id: 'subgraphs', label: 'Subgraphs' },
  { id: 'schema', label: 'Schema' },
  { id: 'operations', label: 'Operations' },
  { id: 'scopes', label: 'Scopes' },
  { id: 'changes', label: 'Changes' },
] as const;

export function GraphPage() {
  const { tab = 'subgraphs' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/graph" replace />;
  }

  return (
    <div>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1600px] px-6 pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="text-xl font-semibold tracking-tight">Graph</h1>
            <External href={`${GRAFANA}/d/graph-router`} className="text-sm">
              Router dashboard
            </External>
          </div>
          <ErrorBoundary>
            <Suspense fallback={<div className="h-14" />}>
              <Stats />
            </Suspense>
          </ErrorBoundary>
          <nav className="mt-4 -mb-px flex gap-1">
            {TABS.map((t) => (
              <NavLink
                key={t.id}
                to={t.id === 'subgraphs' ? '/graph' : `/graph/${t.id}`}
                end
                className={cn(
                  'border-b-2 px-3 py-2 text-sm',
                  tab === t.id
                    ? 'border-accent font-medium text-fg'
                    : 'border-transparent text-muted hover:text-fg',
                )}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'subgraphs' && <SubgraphsTab />}
            {tab === 'schema' && <SchemaTab />}
            {tab === 'operations' && <OperationsTab />}
            {tab === 'scopes' && <ScopesTab />}
            {tab === 'changes' && <ChangesTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

const Stat = ({ label, children, bad }: { label: string; children: ReactNode; bad?: boolean }) => (
  <div>
    <dt className="text-xs text-muted">{label}</dt>
    <dd className={cn('mt-0.5 font-mono text-sm', bad && 'text-bad')}>{children}</dd>
  </div>
);

function Stats() {
  const fetchKey = usePoll();
  const { graphSupergraph: graph } = useLazyLoadQuery<GraphPageQuery>(
    graphql`
      query GraphPageQuery {
        graphSupergraph {
          traffic {
            requestsPerSecond
            p95Ms
          }
          rateLimitedPerSecond
          buildFailures
          errors {
            code
            perSecond
          }
          subgraphs {
            name
          }
          types {
            name
          }
          fluxApp {
            name
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  if (!graph) {
    return <p className="mt-2 text-sm text-muted">The router's config map isn't there yet.</p>;
  }

  return (
    <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
      <Stat label="Requests">{perSecond(graph.traffic?.requestsPerSecond)}</Stat>
      <Stat label="p95">{millis(graph.traffic?.p95Ms)}</Stat>
      <Stat label="Errors (1h)" bad={graph.errors.length > 0}>
        {graph.errors.length
          ? graph.errors.map((error) => `${error.code} ${perSecond(error.perSecond)}`).join(', ')
          : 'none'}
      </Stat>
      <Stat label="Rate limited" bad={(graph.rateLimitedPerSecond ?? 0) > 0}>
        {perSecond(graph.rateLimitedPerSecond)}
      </Stat>
      <Stat label="Failed builds (1h)" bad={(graph.buildFailures ?? 0) > 0}>
        {graph.buildFailures == null ? '—' : Math.round(graph.buildFailures)}
      </Stat>
      <Stat label="Schema">
        {graph.subgraphs.length} subgraphs, {graph.types.length} types
      </Stat>
      {graph.fluxApp ? (
        <Stat label="Router">
          <Link to={`/apps/${graph.fluxApp.name}`} className="text-accent hover:underline">
            {graph.fluxApp.name}
          </Link>
        </Stat>
      ) : null}
    </dl>
  );
}

export const NoGraph = () => (
  <Card>
    <Empty>
      The graph returned no supergraph; your token may lack the <Tag>graph:schema:read</Tag> scope,
      or the router isn't deployed.
    </Empty>
  </Card>
);

export const SubgraphTags = ({ names }: { names: readonly string[] }) => (
  <span className="inline-flex flex-wrap gap-1">
    {names.map((name) => (
      <Link key={name} to={`/graph?subgraph=${encodeURIComponent(name)}`}>
        <Tag className="hover:text-accent">{name}</Tag>
      </Link>
    ))}
  </span>
);

export const ScopeTags = ({ scopes }: { scopes: readonly string[] }) =>
  scopes.length ? (
    <span className="inline-flex flex-wrap gap-1">
      {scopes.map((scope) => (
        <Link key={scope} to={`/graph/scopes?scope=${encodeURIComponent(scope)}`}>
          <Tag className="text-warn hover:underline">{scope}</Tag>
        </Link>
      ))}
    </span>
  ) : (
    <span className="text-xs text-muted">no scope</span>
  );
