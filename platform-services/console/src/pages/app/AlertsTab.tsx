import { useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, External, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { grafanaLogQuery, prometheusQuery } from '@/lib/links';
import type { Health } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type { AppData } from '../AppPage';
import type { AlertsTabQuery, FluxAppAlertState } from './__generated__/AlertsTabQuery.graphql';

const REFRESH_MS = 30_000;

const STATE: Record<FluxAppAlertState, { health: Health; label: string }> = {
  FIRING: { health: 'degraded', label: 'Firing' },
  PENDING: { health: 'progressing', label: 'Pending' },
  INACTIVE: { health: 'ready', label: 'OK' },
  '%future added value': { health: 'unknown', label: 'Unknown' },
};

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

export function AlertsTab({ app }: { app: AppData }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  const data = useLazyLoadQuery<AlertsTabQuery>(
    graphql`
      query AlertsTabQuery($name: String!) {
        fluxApp(name: $name) {
          alerts {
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
            instances {
              state
              activeAt
              value
              labels {
                name
                value
              }
            }
          }
        }
      }
    `,
    { name: app.name },
    { fetchKey: tick, fetchPolicy: 'store-and-network' },
  );

  const alerts = data.fluxApp?.alerts ?? [];

  if (alerts.length === 0) {
    return (
      <Card>
        <Empty>
          No alerts. Declare them with an <Tag>alerts</Tag> resource in app.yaml; platform alerts
          show here while they fire in the app's namespace.
        </Empty>
      </Card>
    );
  }

  return (
    <Card>
      <Table
        head={
          <>
            <Th>State</Th>
            <Th>Alert</Th>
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
              </Td>
            </tr>
          );
        })}
      </Table>
    </Card>
  );
}
