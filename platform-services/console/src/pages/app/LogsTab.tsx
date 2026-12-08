import { ArrowDownToLine, Search } from 'lucide-react';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useSearchParams } from 'react-router';
import { Ansi } from '@/components/Ansi';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button, Empty, External, Spinner } from '@/components/ui';
import { grafanaLogs } from '@/lib/links';
import type { AppData } from '../AppPage';
import type { LogsTabQuery } from './__generated__/LogsTabQuery.graphql';

const SINCE = [15, 60, 360, 1440, 10080];
const sinceLabel = (m: number) => (m < 60 ? `${m}m` : m < 1440 ? `${m / 60}h` : `${m / 1440}d`);

// victorialogs keeps pods that are gone, so this covers crashed and replaced pods too
export function LogsTab({ app }: { app: AppData }) {
  const [params, setParams] = useSearchParams();
  const workload = params.get('workload') ?? '';
  const [draft, setDraft] = useState({
    text: params.get('q') ?? '',
    regex: params.get('re') === '1',
  });
  const since = Number(params.get('since') ?? 60);
  const [fetchKey, setFetchKey] = useState(0);

  const set = (entries: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(entries)) {
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    }
    setParams(next, { replace: true });
  };

  const namespace = app.workloads?.find((w) => !workload || w.name === workload)?.namespace;

  return (
    <div className="space-y-3">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: draft.text || null, re: draft.regex ? '1' : null });
          setFetchKey((k) => k + 1);
        }}
      >
        <select
          value={workload}
          onChange={(e) => set({ workload: e.target.value || null })}
          className="h-8 rounded-md border border-line bg-panel px-2"
        >
          <option value="">All workloads</option>
          {app.workloads?.map((w) => (
            <option key={`${w.namespace}/${w.name}`} value={w.name}>
              {w.name}
            </option>
          ))}
        </select>
        <label className="flex h-8 w-96 items-center gap-2 rounded-md border border-line bg-panel px-2.5 focus-within:ring-1 focus-within:ring-accent">
          <Search className="size-4 text-muted" />
          <input
            value={draft.text}
            onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            placeholder={draft.regex ? 'RE2 regular expression' : 'Contains…'}
            className="flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-muted"
          />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={draft.regex}
            onChange={(e) => setDraft({ ...draft, regex: e.target.checked })}
          />
          regex
        </label>
        <div className="flex rounded-md border border-line bg-panel p-0.5">
          {SINCE.map((m) => (
            <button
              type="button"
              key={m}
              onClick={() => set({ since: m === 60 ? null : String(m) })}
              className={`rounded px-2 py-1 text-xs ${since === m ? 'bg-subtle font-medium' : 'text-muted'}`}
            >
              {sinceLabel(m)}
            </button>
          ))}
        </div>
        <Button type="submit" variant="primary">
          Search
        </Button>
        {namespace ? (
          <External
            href={grafanaLogs(namespace, workload || undefined)}
            className="ml-auto text-xs"
          >
            Open in Grafana
          </External>
        ) : null}
      </form>
      <ErrorBoundary key={`${workload}/${since}`}>
        <Suspense fallback={<Spinner label="Searching logs…" />}>
          <Lines
            app={app.name}
            workload={workload}
            since={since}
            contains={params.get('re') === '1' ? null : params.get('q')}
            matches={params.get('re') === '1' ? params.get('q') : null}
            fetchKey={fetchKey}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

const FOLLOW_MS = 5_000;

function Lines({
  app,
  workload,
  since,
  contains,
  matches,
  fetchKey,
}: {
  app: string;
  workload: string;
  since: number;
  contains: string | null;
  matches: string | null;
  fetchKey: number;
}) {
  const [follow, setFollow] = useState(true);
  const [tick, setTick] = useState(0);
  const pane = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  // refreshes keep the lines on screen instead of suspending, so the scroll position survives
  const data = useLazyLoadQuery<LogsTabQuery>(
    graphql`
      query LogsTabQuery($name: String!, $since: Int!, $contains: String, $matches: String) {
        fluxApp(name: $name) {
          workloads {
            name
            logs(contains: $contains, matches: $matches, sinceMinutes: $since, limit: 300) {
              at
              pod
              container
              line
            }
          }
        }
      }
    `,
    { name: app, since, contains, matches },
    { fetchKey: `${fetchKey}/${tick}`, fetchPolicy: 'store-and-network' },
  );

  const lines = (data.fluxApp?.workloads ?? [])
    .filter((w) => !workload || w.name === workload)
    .flatMap((w) => (w.logs ?? []).map((l) => ({ ...l, workload: w.name })))
    .sort((a, b) => a.at.localeCompare(b.at));

  useEffect(() => {
    if (!follow) {
      return;
    }
    const timer = setInterval(() => setTick((t) => t + 1), FOLLOW_MS);
    return () => clearInterval(timer);
  }, [follow]);

  // the pane fills the window below where it starts, so only the logs scroll
  useLayoutEffect(() => {
    const fit = () => {
      const top = pane.current?.getBoundingClientRect().top ?? 0;
      setHeight(Math.max(240, window.innerHeight - top - 24));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const newest = lines.at(-1)?.at;
  useLayoutEffect(() => {
    if (follow && pane.current) {
      pane.current.scrollTop = pane.current.scrollHeight;
    }
  }, [follow, lines.length, newest, height]);

  const onScroll = () => {
    const el = pane.current;
    if (!el) {
      return;
    }
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
    if (atBottom !== follow) {
      setFollow(atBottom);
    }
  };

  return (
    <div className="relative">
      <div
        ref={pane}
        onScroll={onScroll}
        style={{ height }}
        className="overflow-auto rounded-lg border border-line bg-panel font-mono text-[11px] leading-relaxed"
      >
        {lines.length === 0 ? (
          <Empty>No log lines in that window.</Empty>
        ) : (
          <table className="w-full">
            <tbody>
              {lines.map((l, i) => (
                <tr key={i} className="align-top hover:bg-subtle/60">
                  <td className="px-3 py-0.5 whitespace-nowrap text-muted">
                    {new Date(l.at).toLocaleTimeString()}
                  </td>
                  <td
                    className="max-w-48 truncate px-2 py-0.5 text-accent"
                    title={`${l.pod}/${l.container}`}
                  >
                    {l.pod.replace(`${l.workload}-`, '…')}
                  </td>
                  <td className="w-full px-2 py-0.5 break-all whitespace-pre-wrap">
                    <Ansi text={l.line} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="pointer-events-none absolute right-4 bottom-3 flex items-center gap-2">
        {follow ? (
          <span className="rounded-full bg-panel/90 px-2.5 py-1 text-xs text-muted shadow ring-1 ring-line">
            following · refreshes every {FOLLOW_MS / 1000}s
          </span>
        ) : (
          <Button
            variant="primary"
            className="pointer-events-auto shadow-lg"
            onClick={() => setFollow(true)}
          >
            <ArrowDownToLine className="size-4" />
            Scroll to bottom
          </Button>
        )}
      </div>
    </div>
  );
}
