import { graphql, useFragment } from 'react-relay';
import { Link } from 'react-router';
import { External, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { grafanaLogQuery, prometheusQuery } from '@/lib/links';
import { ALERT_STATE as STATE } from '@/lib/alerts';
import { changesPath } from '@/pages/changes/changes';
import { Table, Td, Th } from '@/pages/infra/parts';
import type { Alerts_alerts$data, Alerts_alerts$key } from './__generated__/Alerts_alerts.graphql';

const SEVERITY: Record<string, string> = {
  critical: 'bg-bad/12 text-bad',
  warning: 'bg-warn/12 text-warn',
};

// labels every alert carries, which say nothing about which thing broke
const ROUTINE = new Set([
  'alertname',
  'severity',
  'app',
  'namespace',
  'prometheus',
  'endpoint',
  'service',
  'job',
  'instance',
  'uid',
]);

const duration = (seconds: number) =>
  seconds === 0
    ? 'immediately'
    : seconds % 3600 === 0
      ? `${seconds / 3600}h`
      : seconds % 60 === 0
        ? `${seconds / 60}m`
        : `${seconds}s`;

type Alert = Alerts_alerts$data[number];

const unique = (values: (string | null | undefined)[]) =>
  [...new Set(values.filter((v): v is string => Boolean(v)))].sort();

const soleApp = (alert: Alert) => {
  const apps = alert.fluxApp
    ? [alert.fluxApp.name]
    : unique(alert.instances.map((i) => i.fluxApp?.name));
  return apps.length === 1 ? apps[0] : null;
};

// the declaring app, else the apps its alerts fired in, else the bare namespaces no app owns
function Owners({ alert }: { alert: Alert }) {
  const apps = alert.fluxApp
    ? [alert.fluxApp.name]
    : unique(alert.instances.map((i) => i.fluxApp?.name));
  const namespaces = unique(alert.instances.filter((i) => !i.fluxApp).map((i) => i.namespace));

  if (apps.length === 0 && namespaces.length === 0) {
    return <span className="text-muted">—</span>;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {apps.map((name) => (
        <Link key={name} to={`/apps/${name}/alerts`} className="text-accent hover:underline">
          {name}
        </Link>
      ))}
      {namespaces.map((namespace) => (
        <Tag key={namespace}>{namespace}</Tag>
      ))}
    </div>
  );
}

export function AlertsTable({
  alerts: key,
  showApp = false,
}: {
  alerts: Alerts_alerts$key;
  showApp?: boolean;
}) {
  const alerts = useFragment(
    graphql`
      fragment Alerts_alerts on FluxAppAlert @relay(plural: true) {
        name
        source
        declared
        state
        severity
        summary
        description
        query
        forSeconds
        healthy
        lastError
        lastEvaluatedAt
        fluxApp {
          name
        }
        instances {
          state
          activeAt
          value
          namespace
          fluxApp {
            name
          }
          labels {
            name
            value
          }
        }
      }
    `,
    key,
  );

  return (
    <Table
      head={
        <>
          <Th>State</Th>
          <Th>Alert</Th>
          {showApp ? <Th>App</Th> : null}
          <Th>Source</Th>
          <Th>Fires after</Th>
          <Th>Active since</Th>
          <Th />
        </>
      }
    >
      {alerts.map((alert) => {
        const state = STATE[alert.state];
        const since = alert.instances
          .map((i) => i.activeAt)
          .filter((at): at is string => Boolean(at))
          .sort()[0];
        const href =
          alert.source === 'LOKI' ? grafanaLogQuery(alert.query) : prometheusQuery(alert.query);

        return (
          <tr key={`${alert.source}/${alert.name}`} className="align-top">
            <Td>
              <span
                title={
                  alert.lastEvaluatedAt
                    ? `evaluated ${ago(alert.lastEvaluatedAt)}`
                    : 'not evaluated yet'
                }
              >
                <Pill health={state.health}>{state.label}</Pill>
              </span>
            </Td>
            <Td className="w-full">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{alert.name}</span>
                {alert.severity ? (
                  <Tag className={SEVERITY[alert.severity]}>{alert.severity}</Tag>
                ) : null}
                {alert.declared ? null : <Tag>platform</Tag>}
              </div>
              {alert.summary ? <p className="mt-0.5">{alert.summary}</p> : null}
              {alert.description ? (
                <p className="mt-0.5 text-xs text-muted">{alert.description}</p>
              ) : null}
              {alert.healthy ? null : (
                <p className="mt-1 text-xs text-bad">
                  Rule failed to evaluate{alert.lastError ? `: ${alert.lastError}` : ''}
                </p>
              )}
              {alert.instances.length ? (
                <ul className="mt-1.5 space-y-1">
                  {alert.instances.map((instance, index) => {
                    const labels = instance.labels.filter((l) => !ROUTINE.has(l.name));
                    return (
                      <li key={index} className="flex flex-wrap items-center gap-1.5 text-xs">
                        <Pill health={STATE[instance.state].health} className="py-0">
                          {STATE[instance.state].label}
                        </Pill>
                        {showApp && instance.namespace ? <Tag>{instance.namespace}</Tag> : null}
                        {labels.map((l) => (
                          <Tag key={l.name}>
                            {l.name}={l.value}
                          </Tag>
                        ))}
                        {instance.value ? (
                          <span className="text-muted">value {instance.value}</span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              <code className="mt-1.5 block font-mono text-xs break-all text-muted">
                {alert.query}
              </code>
            </Td>
            {showApp ? (
              <Td className="whitespace-nowrap">
                <Owners alert={alert} />
              </Td>
            ) : null}
            <Td className="whitespace-nowrap">
              <Tag>{alert.source === 'LOKI' ? 'logs' : 'metrics'}</Tag>
            </Td>
            <Td className="whitespace-nowrap text-muted">{duration(alert.forSeconds)}</Td>
            <Td
              className="whitespace-nowrap text-muted"
              title={since ? absolute(since) : undefined}
            >
              {since ? ago(since) : '—'}
            </Td>
            <Td className="whitespace-nowrap">
              <External href={href} className="text-xs">
                {alert.source === 'LOKI' ? 'Grafana' : 'Prometheus'}
              </External>
              {since ? (
                <Link
                  to={changesPath({ app: soleApp(alert), until: since, window: '6h' })}
                  className="mt-1 block text-xs text-accent hover:underline"
                >
                  What changed
                </Link>
              ) : null}
            </Td>
          </tr>
        );
      })}
    </Table>
  );
}
