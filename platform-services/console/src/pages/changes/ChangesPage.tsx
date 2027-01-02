import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery, useRelayEnvironment } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Timeline } from '@/components/Timeline';
import { Button, Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { usePoll } from '@/lib/infra';
import { useMe } from '@/lib/me';
import { inputClass } from '../flags/flags';
import type { ChangesPageQuery } from './__generated__/ChangesPageQuery.graphql';
import { type Loaded, merge, SOURCES, type SourceId, WINDOWS, type WindowKey } from './changes';

type Result = Loaded | { error: string };

interface Results {
  key: string;
  since: string;
  until: string;
  bySource: Partial<Record<SourceId, Result>>;
}

const isWindow = (value: string | null): value is WindowKey => value !== null && value in WINDOWS;

const localInput = (iso: string) => {
  const at = new Date(iso);
  return new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export function ChangesPage() {
  const environment = useRelayEnvironment();
  const fetchKey = usePoll();
  const { scopes } = useMe();
  const [params, setParams] = useSearchParams();
  const [results, setResults] = useState<Results | null>(null);

  const app = params.get('app');
  const requested = params.get('window');
  const windowKey = isWindow(requested) ? requested : '24h';
  const untilParam = params.get('until');
  const until = untilParam && !Number.isNaN(Date.parse(untilParam)) ? untilParam : null;
  const hidden = new Set((params.get('hide') ?? '').split(',').filter(Boolean));
  const onlyApp = params.get('only') === 'app';

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const data = useLazyLoadQuery<ChangesPageQuery>(
    graphql`
      query ChangesPageQuery {
        fluxApps {
          name
        }
      }
    `,
    {},
  );
  const apps = [
    ...new Set([...(data.fluxApps ?? []).map(({ name }) => name), ...(app ? [app] : [])]),
  ].sort();

  const known = apps.join(',');

  const allowed = SOURCES.filter(({ scope }) => scopes.has(scope));
  const denied = SOURCES.filter(({ scope }) => !scopes.has(scope));
  const shown = allowed.filter(({ id }) => !hidden.has(id));
  const wanted = shown.map(({ id }) => id).join(',');
  const key = JSON.stringify([app, windowKey, until, wanted]);

  useEffect(() => {
    let current = true;
    const end = until ? new Date(until) : new Date();
    const query = {
      app,
      since: new Date(end.getTime() - WINDOWS[windowKey] * 3_600_000).toISOString(),
      until: end.toISOString(),
      apps: known.split(','),
    };
    const ids = wanted.split(',');

    void Promise.all(
      SOURCES.filter(({ id }) => ids.includes(id)).map(
        async ({ id, load }): Promise<[SourceId, Result]> => {
          try {
            return [id, await load(environment, query)];
          } catch (error) {
            return [id, { error: error instanceof Error ? error.message : String(error) }];
          }
        },
      ),
    ).then((entries) => {
      if (current) {
        setResults({
          key,
          since: query.since,
          until: query.until,
          bySource: Object.fromEntries(entries),
        });
      }
    });

    return () => {
      current = false;
    };
  }, [environment, app, windowKey, until, wanted, known, key, fetchKey]);

  const ready = results?.key === key ? results : null;
  const loaded = Object.values(ready?.bySource ?? {}).filter(
    (result): result is Loaded => 'changes' in result,
  );
  const changes = merge(loaded).filter((change) => !app || !onlyApp || change.app === app);

  const notes = shown.flatMap(({ id, label }) => {
    const result = ready?.bySource[id];
    if (!result) {
      return [];
    }
    if ('error' in result) {
      return [`${label} could not be read: ${result.error}`];
    }
    return result.full ? [`${label} has more changes than shown; narrow the window.`] : [];
  });

  return (
    <div className="p-6">
      <header className="mb-5">
        <h1 className="text-xl font-semibold tracking-tight">What changed</h1>
        <p className="mt-0.5 text-muted">
          Deploys, alerts, flags, WAF and registry changes on one timeline, newest first
        </p>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={app ?? ''}
          onChange={(e) => set('app', e.target.value || null)}
          className={cn(inputClass, 'w-48')}
          aria-label="app"
        >
          <option value="">All apps</option>
          {apps.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          value={windowKey}
          onChange={(e) => set('window', e.target.value)}
          className={inputClass}
          aria-label="window"
        >
          {Object.keys(WINDOWS).map((name) => (
            <option key={name} value={name}>
              {name} before
            </option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={until ? localInput(until) : ''}
          onChange={(e) =>
            set('until', e.target.value ? new Date(e.target.value).toISOString() : null)
          }
          className={inputClass}
          aria-label="until"
        />
        {until ? (
          <Button onClick={() => set('until', null)}>
            <X className="size-3.5" />
            Now
          </Button>
        ) : (
          <span className="text-xs text-muted">now</span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted">
          {allowed.map(({ id, label }) => (
            <label key={id} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={!hidden.has(id)}
                onChange={(e) => {
                  const next = new Set(hidden);
                  if (e.target.checked) {
                    next.delete(id);
                  } else {
                    next.add(id);
                  }
                  set('hide', [...next].join(',') || null);
                }}
              />
              {label}
            </label>
          ))}
          {app ? (
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={!onlyApp}
                onChange={(e) => set('only', e.target.checked ? null : 'app')}
              />
              Platform-wide
            </label>
          ) : null}
        </div>
      </div>

      {notes.map((note) => (
        <p key={note} className="mb-2 text-sm text-warn">
          {note}
        </p>
      ))}
      {denied.length ? (
        <p className="mb-2 text-xs text-muted">
          Not shown, no access: {denied.map(({ label }) => label).join(', ')}
        </p>
      ) : null}

      <Card title={ready ? `${changes.length} changes` : 'Changes'}>
        {!ready ? (
          <Spinner />
        ) : changes.length === 0 ? (
          <Empty>Nothing changed in this window.</Empty>
        ) : (
          <div className="p-4">
            <Timeline
              exact
              entries={changes.map((change) => ({
                at: change.at,
                health: change.health,
                title: (
                  <span className="flex flex-wrap items-center gap-2">
                    <Tag>{SOURCES.find(({ id }) => id === change.source)?.label}</Tag>
                    {change.href ? (
                      <Link to={change.href} className="font-medium hover:underline">
                        {change.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{change.title}</span>
                    )}
                    {change.app ? (
                      <Link
                        to={`/apps/${encodeURIComponent(change.app)}`}
                        className="text-xs text-accent hover:underline"
                      >
                        {change.app}
                      </Link>
                    ) : (
                      <span className="text-xs text-muted">platform-wide</span>
                    )}
                  </span>
                ),
                detail: change.detail,
              }))}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
