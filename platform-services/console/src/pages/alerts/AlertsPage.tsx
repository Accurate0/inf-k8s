import { Search } from 'lucide-react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useSearchParams } from 'react-router';
import { AlertsTable } from '@/components/Alerts';
import { Card, Dot, Empty, External } from '@/components/ui';
import { ALERT_STATE as STATE } from '@/lib/alerts';
import { cn } from '@/lib/cn';
import { usePoll } from '@/lib/infra';
import { ALERTMANAGER } from '@/lib/links';
import type {
  AlertsPageQuery,
  AlertsPageQuery$data,
} from './__generated__/AlertsPageQuery.graphql';

type Alert = NonNullable<AlertsPageQuery$data['fluxAppAlerts']>[number];

const STATES = ['FIRING', 'PENDING'] as const;
const SEVERITIES = ['critical', 'warning', 'info'];
const SOURCES = [
  { value: 'PROMETHEUS', label: 'metrics' },
  { value: 'LOKI', label: 'logs' },
];

const matches = (alert: Alert, query: string) =>
  !query ||
  [
    alert.name,
    alert.summary,
    alert.fluxApp?.name,
    ...alert.instances.flatMap((i) => [
      i.namespace,
      i.fluxApp?.name,
      ...i.labels.map((l) => `${l.name}=${l.value}`),
    ]),
  ].some((text) => text?.toLowerCase().includes(query));

function Segmented({
  options,
  value,
  onChange,
}: {
  options: { value: string | null; label: string }[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="flex rounded-md border border-line bg-panel p-0.5">
      {options.map((option) => (
        <button
          key={option.value ?? 'all'}
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded px-2.5 py-1 text-xs',
            value === option.value ? 'bg-subtle font-medium' : 'text-muted hover:text-fg',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function AlertsPage() {
  const fetchKey = usePoll();
  const [params, setParams] = useSearchParams();
  const all = params.get('rules') === 'all';
  const query = (params.get('q') ?? '').trim().toLowerCase();
  const stateFilter = params.get('state');
  const severity = params.get('severity');
  const source = params.get('source');

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const data = useLazyLoadQuery<AlertsPageQuery>(
    graphql`
      query AlertsPageQuery($active: Boolean!) {
        fluxAppAlerts(active: $active) {
          name
          source
          state
          severity
          summary
          fluxApp {
            name
          }
          instances {
            state
            namespace
            fluxApp {
              name
            }
            labels {
              name
              value
            }
          }
          ...Alerts_alerts
        }
      }
    `,
    { active: !all },
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const alerts = data.fluxAppAlerts ?? [];
  const filtered = alerts.filter(
    (alert) =>
      (!stateFilter || alert.state === stateFilter) &&
      (!severity || alert.severity === severity) &&
      (!source || alert.source === source) &&
      matches(alert, query),
  );

  const counts = Object.fromEntries(
    STATES.map((s) => [s, alerts.filter((alert) => alert.state === s).length]),
  );

  return (
    <div className="mx-auto max-w-[1600px] p-6">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Alerts</h1>
          <p className="mt-0.5 text-muted">
            {all ? 'Every alert rule' : 'Rules with an alert pending or firing'} across Prometheus
            and Loki · silence in <External href={ALERTMANAGER}>Alertmanager</External>
          </p>
        </div>
        <div className="flex gap-2">
          {STATES.map((s) => (
            <button
              key={s}
              onClick={() => set('state', stateFilter === s ? null : s)}
              className={cn(
                'flex items-center gap-2 rounded-lg border bg-panel px-3 py-1.5 text-left',
                stateFilter === s
                  ? 'border-accent ring-1 ring-accent'
                  : 'border-line hover:border-muted',
              )}
            >
              <Dot health={STATE[s].health} />
              <span className="text-lg font-semibold tabular-nums">{counts[s]}</span>
              <span className="text-xs text-muted">{STATE[s].label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 focus-within:ring-1 focus-within:ring-accent">
          <Search className="size-4 text-muted" />
          <input
            value={params.get('q') ?? ''}
            onChange={(e) => set('q', e.target.value || null)}
            placeholder="Filter by alert, app or label"
            className="flex-1 bg-transparent outline-none placeholder:text-muted"
          />
        </label>
        <Segmented
          options={[
            { value: null, label: 'any severity' },
            ...SEVERITIES.map((s) => ({ value: s, label: s })),
          ]}
          value={severity}
          onChange={(value) => set('severity', value)}
        />
        <Segmented
          options={[{ value: null, label: 'all sources' }, ...SOURCES]}
          value={source}
          onChange={(value) => set('source', value)}
        />
        <div className="ml-auto">
          <Segmented
            options={[
              { value: null, label: 'active' },
              { value: 'all', label: 'all rules' },
            ]}
            value={all ? 'all' : null}
            onChange={(value) => set('rules', value)}
          />
        </div>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <Empty>
            {alerts.length === 0 && !all ? 'Nothing pending or firing.' : 'No alerts match.'}
          </Empty>
        ) : (
          <AlertsTable alerts={filtered} showApp />
        )}
      </Card>
    </div>
  );
}
