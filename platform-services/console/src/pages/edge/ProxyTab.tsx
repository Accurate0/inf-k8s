import { Fragment } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Sparkline } from '@/components/Sparkline';
import { Card, Empty, Pill, Stat, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { proxyHealth } from '@/lib/edge';
import { ago, bytes, perSecond } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import { Bar, Table, Td, Th } from '../infra/parts';
import type {
  GatewayProxyRejectionReason,
  ProxyTabQuery,
} from './__generated__/ProxyTabQuery.graphql';

const REJECTION_LABEL: Partial<Record<GatewayProxyRejectionReason, string>> = {
  RATE_LIMIT: 'rate limit',
  CONCURRENCY: 'concurrency',
  NOT_TLS: 'not tls',
  NOT_SSH: 'not ssh',
  SNI_NOT_ALLOWED: 'sni not allowed',
};

const count = (value: number | null | undefined) =>
  value == null ? '—' : Math.round(value).toLocaleString();

const rate = (value: number | null | undefined) => (value == null ? '—' : `${bytes(value)}/s`);

const secondsAgo = (seconds: number | null | undefined) =>
  seconds == null ? '—' : ago(new Date(Date.now() - seconds * 1000).toISOString());

const Counter = ({ value }: { value: number | null | undefined }) => (
  <Td className={cn('text-right font-mono text-xs', (value ?? 0) >= 1 && 'text-bad')}>
    {count(value)}
  </Td>
);

export function ProxyTab() {
  const fetchKey = usePoll();
  const { gatewayProxy: proxy } = useLazyLoadQuery<ProxyTabQuery>(
    graphql`
      query ProxyTabQuery {
        gatewayProxy {
          up
          node
          version
          uptimeSeconds
          connections
          maxConnections
          frontends {
            name
            status
            sessions
            sessionLimit
            connectionsPerSecond
            bytesInPerSecond
            bytesOutPerSecond
            deniedLastDay
            errorsLastDay
          }
          backends {
            name
            status
            servers {
              name
              status
              check
              sessions
              sinceChangeSeconds
              connectionErrorsLastDay
            }
          }
          connectionHistory {
            at
            value
          }
          deniedHistory {
            at
            value
          }
          rejections {
            reason
            clientIp
            sni
            frontend
            count
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  if (!proxy) {
    return (
      <Card>
        <Empty>
          No HAProxy metrics; the haproxy-metrics scrape job has never reached the edge.
        </Empty>
      </Card>
    );
  }

  const denied = proxy.frontends.reduce(
    (total, frontend) => total + (frontend.deniedLastDay ?? 0),
    0,
  );
  const down = proxy.backends.flatMap((backend) =>
    backend.servers.filter((server) => server.status !== 'UP'),
  ).length;

  return (
    <div className="space-y-6">
      <Card
        title={
          <span className="flex items-center gap-2">
            HAProxy{proxy.node ? ` on ${proxy.node}` : ''}
            <Pill health={proxy.up ? 'ready' : 'degraded'}>{proxy.up ? 'up' : 'unreachable'}</Pill>
          </span>
        }
      >
        <div className="space-y-4 px-4 py-3">
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            <Stat label="Version">{proxy.version ?? '—'}</Stat>
            <Stat label="Started">{secondsAgo(proxy.uptimeSeconds)}</Stat>
            <Stat label="Connections">
              {count(proxy.connections)}
              {proxy.maxConnections ? (
                <span className="text-muted"> / {count(proxy.maxConnections)}</span>
              ) : null}
            </Stat>
            <Stat label="Denied (24h)">{count(denied)}</Stat>
            <Stat label="Servers down" bad={down > 0}>
              {down}
            </Stat>
          </dl>
          <div className="grid gap-6 md:grid-cols-2">
            <Sparkline
              points={proxy.connectionHistory}
              label="Connections, 24h"
              format={perSecond}
            />
            <Sparkline points={proxy.deniedHistory} label="Denied, 24h" format={perSecond} />
          </div>
        </div>
      </Card>

      <Card title="Frontends">
        <Table
          head={
            <>
              <Th>Frontend</Th>
              <Th>Sessions</Th>
              <Th className="text-right">Connections</Th>
              <Th className="text-right">In</Th>
              <Th className="text-right">Out</Th>
              <Th
                className="text-right"
                title="per-ip limits, or not speaking the frontend's protocol"
              >
                Denied (24h)
              </Th>
              <Th className="text-right">Errors (24h)</Th>
            </>
          }
        >
          {proxy.frontends.map((frontend) => (
            <tr key={frontend.name}>
              <Td>
                <span className="flex items-center gap-2">
                  <Pill health={proxyHealth(frontend.status)}>
                    {frontend.status?.toLowerCase() ?? 'unknown'}
                  </Pill>
                  <span className="font-mono text-sm">{frontend.name}</span>
                </span>
              </Td>
              <Td>
                <Bar
                  value={
                    frontend.sessionLimit ? (frontend.sessions ?? 0) / frontend.sessionLimit : null
                  }
                  label={`${count(frontend.sessions)} / ${count(frontend.sessionLimit)}`}
                />
              </Td>
              <Td className="text-right font-mono text-xs">
                {perSecond(frontend.connectionsPerSecond)}
              </Td>
              <Td className="text-right font-mono text-xs">{rate(frontend.bytesInPerSecond)}</Td>
              <Td className="text-right font-mono text-xs">{rate(frontend.bytesOutPerSecond)}</Td>
              <Counter value={frontend.deniedLastDay} />
              <Counter value={frontend.errorsLastDay} />
            </tr>
          ))}
        </Table>
      </Card>

      <Card title="Rejected, 24h">
        {!proxy.rejections ? (
          <Empty>The proxy's logs couldn't be read.</Empty>
        ) : proxy.rejections.length === 0 ? (
          <Empty>No rejected connections in the proxy's logs.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Reason</Th>
                <Th>Client</Th>
                <Th>SNI</Th>
                <Th>Frontend</Th>
                <Th className="text-right">Connections</Th>
              </>
            }
          >
            {proxy.rejections.map((rejection) => (
              <tr
                key={`${rejection.reason}/${rejection.clientIp}/${rejection.sni}/${rejection.frontend}`}
              >
                <Td>
                  <Tag>{REJECTION_LABEL[rejection.reason] ?? rejection.reason.toLowerCase()}</Tag>
                </Td>
                <Td>
                  <Link
                    to={`/waf/ip/${rejection.clientIp}`}
                    className="font-mono text-sm text-accent hover:underline"
                  >
                    {rejection.clientIp}
                  </Link>
                </Td>
                <Td className="font-mono text-xs">{rejection.sni ?? '—'}</Td>
                <Td className="text-xs text-muted">{rejection.frontend}</Td>
                <Td className="text-right font-mono text-xs">{count(rejection.count)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Backends">
        <Table
          head={
            <>
              <Th>Server</Th>
              <Th>Check</Th>
              <Th className="text-right">Sessions</Th>
              <Th>Last change</Th>
              <Th className="text-right">Connection errors (24h)</Th>
            </>
          }
        >
          {proxy.backends.map((backend) => (
            <Fragment key={backend.name}>
              <tr className="bg-subtle/40">
                <Td colSpan={5}>
                  <span className="flex items-center gap-2">
                    <Pill health={proxyHealth(backend.status)}>
                      {backend.status?.toLowerCase() ?? 'unknown'}
                    </Pill>
                    <span className="font-mono text-sm">{backend.name}</span>
                  </span>
                </Td>
              </tr>
              {backend.servers.map((server) => (
                <tr key={server.name}>
                  <Td className="pl-8">
                    <span className="flex items-center gap-2">
                      <Pill health={proxyHealth(server.status)}>
                        {server.status?.toLowerCase() ?? 'unknown'}
                      </Pill>
                      <Link
                        to={`/infra/nodes/${server.name}`}
                        className="text-sm text-accent hover:underline"
                      >
                        {server.name}
                      </Link>
                    </span>
                  </Td>
                  <Td>{server.check ? <Tag>{server.check}</Tag> : '—'}</Td>
                  <Td className="text-right font-mono text-xs">{count(server.sessions)}</Td>
                  <Td className="text-xs text-muted">{secondsAgo(server.sinceChangeSeconds)}</Td>
                  <Counter value={server.connectionErrorsLastDay} />
                </tr>
              ))}
            </Fragment>
          ))}
        </Table>
      </Card>
    </div>
  );
}
