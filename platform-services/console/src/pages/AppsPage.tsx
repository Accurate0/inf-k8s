import { LayoutGrid, List, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Dot, Empty, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ago, shortSha } from '@/lib/format';
import { appHealth, group, type Health, HEALTH_LABEL } from '@/lib/status';
import type { AppsPageQuery, AppsPageQuery$data } from './__generated__/AppsPageQuery.graphql';

// no list subscription exists, and delivery stages are costly across every app: poll the cheap fields
const POLL_MS = 30_000;

type AppRow = NonNullable<AppsPageQuery$data['fluxApps']>[number];

const GROUPS = ['platform-services', 'projects', 'selfhosted', 'system'];
const HEALTHS: Health[] = ['ready', 'progressing', 'degraded', 'suspended'];

export function AppsPage() {
  const [fetchKey, setFetchKey] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setFetchKey((key) => key + 1), POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const data = useLazyLoadQuery<AppsPageQuery>(
    graphql`
      query AppsPageQuery {
        fluxApps {
          id
          name
          ready
          reconciling
          suspended
          message
          revision
          lastDeployedAt
          source {
            path
            changedOnMain
            routes {
              hosts
            }
          }
          workloads {
            ready
            desired
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const health = params.get('health');
  const groupFilter = params.get('group');
  const view = params.get('view') === 'list' ? 'list' : 'grid';

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const apps = useMemo(() => data.fluxApps ?? [], [data.fluxApps]);
  const filtered = apps.filter(
    (app) =>
      app.name.includes(query.toLowerCase()) &&
      (!health || appHealth(app) === health) &&
      (!groupFilter || group(app.source?.path) === groupFilter),
  );

  const counts = Object.fromEntries(
    HEALTHS.map((h) => [h, apps.filter((app) => appHealth(app) === h).length]),
  );

  return (
    <div className="mx-auto max-w-[1600px] p-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Applications</h1>
          <p className="mt-0.5 text-muted">
            {apps.length} apps from app.yaml and hand-written flux components
          </p>
        </div>
        <div className="flex gap-2">
          {HEALTHS.map((h) => (
            <button
              key={h}
              onClick={() => set('health', health === h ? null : h)}
              className={cn(
                'flex items-center gap-2 rounded-lg border bg-panel px-3 py-1.5 text-left',
                health === h
                  ? 'border-accent ring-1 ring-accent'
                  : 'border-line hover:border-muted',
              )}
            >
              <Dot health={h} />
              <span className="text-lg font-semibold tabular-nums">{counts[h]}</span>
              <span className="text-xs text-muted">{HEALTH_LABEL[h]}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 focus-within:ring-1 focus-within:ring-accent">
          <Search className="size-4 text-muted" />
          <input
            value={query}
            onChange={(e) => set('q', e.target.value || null)}
            placeholder="Filter applications"
            className="flex-1 bg-transparent outline-none placeholder:text-muted"
          />
        </label>
        <div className="flex rounded-md border border-line bg-panel p-0.5">
          {[null, ...GROUPS].map((g) => (
            <button
              key={g ?? 'all'}
              onClick={() => set('group', g)}
              className={cn(
                'rounded px-2.5 py-1 text-xs',
                groupFilter === g ? 'bg-subtle font-medium' : 'text-muted hover:text-fg',
              )}
            >
              {g ?? 'all'}
            </button>
          ))}
        </div>
        <div className="ml-auto flex rounded-md border border-line bg-panel p-0.5">
          {(['grid', 'list'] as const).map((v) => (
            <button
              key={v}
              title={v}
              onClick={() => set('view', v === 'grid' ? null : v)}
              className={cn(
                'rounded p-1.5',
                view === v ? 'bg-subtle text-fg' : 'text-muted hover:text-fg',
              )}
            >
              {v === 'grid' ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty>No applications match.</Empty>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {filtered.map((app) => (
            <Tile key={app.id} app={app} />
          ))}
        </div>
      ) : (
        <Table apps={filtered} />
      )}
    </div>
  );
}

const pods = (app: AppRow) => {
  const workloads = app.workloads ?? [];
  return {
    ready: workloads.reduce((n, w) => n + w.ready, 0),
    desired: workloads.reduce((n, w) => n + w.desired, 0),
  };
};

function Tile({ app }: { app: AppRow }) {
  const health = appHealth(app);
  const { ready, desired } = pods(app);
  const host = app.source?.routes[0]?.hosts[0];
  return (
    <Link
      to={`/apps/${app.name}`}
      className={cn(
        'group block rounded-lg border border-l-4 border-line bg-panel p-4 transition-shadow hover:shadow-md',
        health === 'ready' && 'border-l-ok',
        health === 'progressing' && 'border-l-warn',
        health === 'degraded' && 'border-l-bad',
        health === 'suspended' && 'border-l-idle',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate font-semibold group-hover:text-accent">{app.name}</h2>
          <p className="truncate text-xs text-muted" title={app.source?.path}>
            {host ? (
              <span className="font-mono">{host}</span>
            ) : (
              (app.source?.path ?? 'kubernetes/ (hand-written)')
            )}
          </p>
        </div>
        <Pill health={health} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
        {app.revision ? (
          <div>
            <dt className="text-muted">Revision</dt>
            <dd className="mt-0.5 font-mono">{shortSha(app.revision.split(':').pop())}</dd>
          </div>
        ) : null}
        {desired ? (
          <div>
            <dt className="text-muted">Pods</dt>
            <dd className={cn('mt-0.5 tabular-nums', ready < desired && 'text-warn')}>
              {ready}/{desired}
            </dd>
          </div>
        ) : null}
        {app.lastDeployedAt ? (
          <div>
            <dt className="text-muted">Deployed</dt>
            <dd className="mt-0.5">{ago(app.lastDeployedAt)}</dd>
          </div>
        ) : null}
      </dl>
      {app.source?.changedOnMain ? (
        <Tag className="mt-3 text-warn">app.yaml changed on main</Tag>
      ) : null}
      {app.message && health !== 'ready' ? (
        <p
          className={cn(
            'mt-2 line-clamp-2 text-xs',
            health === 'progressing' ? 'text-warn' : 'text-bad',
          )}
        >
          {app.message}
        </p>
      ) : null}
    </Link>
  );
}

function Table({ apps }: { apps: readonly AppRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-panel">
      <table className="w-full">
        <thead className="border-b border-line bg-subtle text-left text-xs text-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Name</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">Source</th>
            <th className="px-4 py-2 font-medium">Revision</th>
            <th className="px-4 py-2 font-medium">Pods</th>
            <th className="px-4 py-2 font-medium">Deployed</th>
            <th className="px-4 py-2 font-medium">Message</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {apps.map((app) => {
            const { ready, desired } = pods(app);
            return (
              <tr key={app.id} className="hover:bg-subtle/60">
                <td className="px-4 py-2">
                  <Link to={`/apps/${app.name}`} className="font-medium hover:text-accent">
                    {app.name}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  <Pill health={appHealth(app)} />
                </td>
                <td className="px-4 py-2 text-xs text-muted">
                  {app.source?.path ?? 'hand-written'}
                  {app.source?.changedOnMain ? <Tag className="ml-2 text-warn">changed</Tag> : null}
                </td>
                <td className="px-4 py-2 font-mono text-xs">
                  {shortSha(app.revision?.split(':').pop())}
                </td>
                <td className="px-4 py-2 tabular-nums">{desired ? `${ready}/${desired}` : '—'}</td>
                <td className="px-4 py-2 text-xs">{ago(app.lastDeployedAt)}</td>
                <td className="max-w-md truncate px-4 py-2 text-xs text-muted">{app.message}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
