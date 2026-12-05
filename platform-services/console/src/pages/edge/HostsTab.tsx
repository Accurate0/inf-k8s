import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Card, Dot, Empty, External, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, millis, perSecond } from '@/lib/format';
import { usePoll } from '@/lib/infra';
import type { Health } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type { HostsTabQuery, HostsTabQuery$data } from './__generated__/HostsTabQuery.graphql';
import { certificateHealth, expiresIn } from '@/lib/edge';

type Host = NonNullable<HostsTabQuery$data['gatewayHosts']>[number];
type Route = Host['routes'][number];

const DNS_HEALTH: Record<string, Health> = {
  MATCH: 'ready',
  PROXIED: 'ready',
  UNMANAGED: 'unknown',
  MISMATCH: 'degraded',
  UNRESOLVED: 'degraded',
};

const DNS_LABEL: Record<string, string> = {
  MATCH: 'ok',
  PROXIED: 'proxied',
  UNMANAGED: 'unmanaged',
  MISMATCH: 'mismatch',
  UNRESOLVED: 'unresolved',
};

const RANK: Health[] = ['degraded', 'progressing', 'unknown', 'suspended', 'ready'];
const worst = (healths: Health[]) =>
  healths.reduce<Health>((a, b) => (RANK.indexOf(b) < RANK.indexOf(a) ? b : a), 'ready');

// gateway-wide authorization here is the tailscale or lan client ip allowlist
const authLabel = (kind: string, target: string) =>
  target === 'GATEWAY' && kind === 'authorization' ? 'client ip' : kind;

function problems(host: Host): string[] {
  const found: string[] = [];
  for (const route of host.routes) {
    if (!route.accepted) {
      found.push(`${route.name}: ${route.message ?? 'not accepted'}`);
    }
    if ((route.traffic?.errorsPerSecond ?? 0) > 0) {
      found.push(`${route.name}: 5xx responses`);
    }
  }
  for (const gateway of host.gateways) {
    if (gateway.certificate && certificateHealth(gateway.certificate) !== 'ready') {
      found.push(`${gateway.gateway}: certificate ${gateway.certificate.name}`);
    }
  }
  if (DNS_HEALTH[host.dns.status] === 'degraded') {
    found.push(`dns ${DNS_LABEL[host.dns.status]}`);
  }
  return found;
}

function hostHealth(host: Host): Health {
  return worst([
    ...host.routes.map((route): Health => (route.accepted ? 'ready' : 'degraded')),
    ...host.routes.map((route): Health =>
      (route.traffic?.errorsPerSecond ?? 0) > 0 ? 'progressing' : 'ready',
    ),
    ...host.gateways.flatMap((gateway) =>
      gateway.certificate ? [certificateHealth(gateway.certificate)] : [],
    ),
    DNS_HEALTH[host.dns.status] === 'degraded' ? 'degraded' : 'ready',
  ]);
}

const sum = (routes: readonly Route[], key: 'requestsPerSecond' | 'errorsPerSecond') => {
  const values = routes.flatMap((route) => route.traffic?.[key] ?? []);
  return values.length ? values.reduce((a, b) => a + b, 0) : null;
};

export function HostsTab() {
  const fetchKey = usePoll();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<string | null>(null);
  const filter = params.get('q') ?? '';
  const gateway = params.get('gateway') ?? '';
  const onlyProblems = params.get('problems') === '1';

  const { gatewayHosts } = useLazyLoadQuery<HostsTabQuery>(
    graphql`
      query HostsTabQuery {
        gatewayHosts {
          hostname
          gateways {
            gateway
            listener
            addresses
            certificate {
              name
              namespace
              issuer
              ready
              message
              notAfter
              renewalTime
            }
          }
          dns {
            provider
            proxied
            target
            addresses
            expected
            status
          }
          routes {
            name
            namespace
            gateways
            paths
            backends
            accepted
            message
            policies {
              name
              namespace
              target
              kinds
            }
            traffic {
              requestsPerSecond
              errorsPerSecond
              p95Ms
            }
            fluxApp {
              name
            }
          }
        }
      }
    `,
    {},
    { fetchKey, fetchPolicy: 'store-and-network' },
  );

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const hosts = useMemo(() => gatewayHosts ?? [], [gatewayHosts]);
  const gateways = [
    ...new Set(hosts.flatMap((host) => host.gateways.map((g) => g.gateway))),
  ].sort();
  const needle = filter.trim().toLowerCase();
  const shown = hosts.filter(
    (host) =>
      (!needle ||
        host.hostname.includes(needle) ||
        host.routes.some(
          (route) => route.fluxApp?.name.includes(needle) || route.namespace.includes(needle),
        )) &&
      (!gateway || host.gateways.some((g) => g.gateway === gateway)) &&
      (!onlyProblems || problems(host).length > 0),
  );
  const troubled = hosts.filter((host) => problems(host).length > 0).length;

  if (!gatewayHosts) {
    return (
      <Card>
        <Empty>
          The graph returned no hosts; your token may lack the <Tag>gateway:route:read</Tag> scope.
        </Empty>
      </Card>
    );
  }

  return (
    <Card
      title={
        <span>
          {hosts.length} hosts
          {troubled ? (
            <button
              onClick={() => set('problems', onlyProblems ? null : '1')}
              className="ml-2 font-normal text-bad hover:underline"
            >
              {troubled} with problems
            </button>
          ) : (
            <span className="ml-2 font-normal text-ok">all healthy</span>
          )}
        </span>
      }
      actions={
        <>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={onlyProblems}
              onChange={(event) => set('problems', event.target.checked ? '1' : null)}
            />
            problems only
          </label>
          <select
            value={gateway}
            onChange={(event) => set('gateway', event.target.value || null)}
            className="h-7 rounded-md border border-line bg-panel px-1 text-sm font-normal"
          >
            <option value="">every gateway</option>
            {gateways.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <input
            value={filter}
            onChange={(event) => set('q', event.target.value || null)}
            placeholder="Filter by host or app"
            className="h-7 w-52 rounded-md border border-line bg-panel px-2 text-sm font-normal"
          />
        </>
      }
    >
      {shown.length === 0 ? (
        <Empty>No hosts match.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th className="w-6" />
              <Th>Host</Th>
              <Th>App</Th>
              <Th>Gateway</Th>
              <Th>Auth</Th>
              <Th>Certificate</Th>
              <Th>DNS</Th>
              <Th className="text-right">Requests</Th>
              <Th className="text-right">5xx</Th>
            </>
          }
        >
          {shown.map((host) => {
            const expanded = open === host.hostname;
            const apps = [...new Set(host.routes.flatMap((route) => route.fluxApp?.name ?? []))];
            const auth = new Map<string, boolean>();
            for (const route of host.routes) {
              for (const policy of route.policies) {
                for (const kind of policy.kinds) {
                  const label = authLabel(kind, policy.target);
                  auth.set(label, auth.get(label) || policy.target === 'ROUTE');
                }
              }
            }
            const errors = sum(host.routes, 'errorsPerSecond') ?? 0;
            return (
              <Fragment key={host.hostname}>
                <tr
                  onClick={() => setOpen(expanded ? null : host.hostname)}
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
                    <span className="flex items-center gap-2">
                      <Dot health={hostHealth(host)} />
                      <span className="font-mono text-sm">{host.hostname}</span>
                    </span>
                  </Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {apps.length ? (
                        apps.map((app) => (
                          <Link
                            key={app}
                            to={`/apps/${app}`}
                            onClick={(event) => event.stopPropagation()}
                            className="text-sm text-accent hover:underline"
                          >
                            {app}
                          </Link>
                        ))
                      ) : (
                        <span className="text-xs text-muted">
                          {[...new Set(host.routes.map((route) => route.namespace))].join(', ')}
                        </span>
                      )}
                    </span>
                  </Td>
                  <Td className="text-xs text-muted">
                    {host.gateways.map((g) => g.gateway.replace(/-gateway$/, '')).join(', ')}
                  </Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {auth.size ? (
                        [...auth].map(([label, routeLevel]) => (
                          <Tag key={label} className={routeLevel ? 'text-fg' : undefined}>
                            {label}
                          </Tag>
                        ))
                      ) : (
                        <span className="text-xs text-muted">app</span>
                      )}
                    </span>
                  </Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {host.gateways.some((g) => g.certificate) ? (
                        host.gateways.flatMap((g) =>
                          g.certificate ? (
                            <Pill
                              key={g.gateway}
                              health={certificateHealth(g.certificate)}
                              className="font-mono"
                            >
                              {expiresIn(g.certificate.notAfter)}
                            </Pill>
                          ) : (
                            []
                          ),
                        )
                      ) : (
                        <span className="text-xs text-muted">plain http</span>
                      )}
                    </span>
                  </Td>
                  <Td>
                    <span className="flex items-center gap-1.5">
                      <Pill health={DNS_HEALTH[host.dns.status] ?? 'unknown'}>
                        {DNS_LABEL[host.dns.status] ?? host.dns.status}
                      </Pill>
                      {host.dns.provider ? (
                        <span className="text-xs text-muted">{host.dns.provider}</span>
                      ) : null}
                    </span>
                  </Td>
                  <Td className="text-right font-mono text-xs">
                    {perSecond(sum(host.routes, 'requestsPerSecond'))}
                  </Td>
                  <Td className={cn('text-right font-mono text-xs', errors > 0 && 'text-bad')}>
                    {perSecond(sum(host.routes, 'errorsPerSecond'))}
                  </Td>
                </tr>
                {expanded ? (
                  <tr>
                    <td colSpan={9} className="bg-subtle/40 px-4 py-4">
                      <HostDetail host={host} />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </Table>
      )}
    </Card>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">{title}</p>
    {children}
  </div>
);

function HostDetail({ host }: { host: Host }) {
  const issues = problems(host);
  return (
    <div className="space-y-4">
      {issues.length ? (
        <ul className="space-y-0.5 text-sm text-bad">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Section title="Routes">
          <ul className="space-y-3">
            {host.routes.map((route) => (
              <li key={`${route.namespace}/${route.name}`} className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill health={route.accepted ? 'ready' : 'degraded'}>
                    {route.accepted ? 'accepted' : 'not accepted'}
                  </Pill>
                  <span className="font-mono">{route.name}</span>
                  <Tag>{route.namespace}</Tag>
                  <span className="text-xs text-muted">
                    via {route.gateways.join(', ')} · {perSecond(route.traffic?.requestsPerSecond)}{' '}
                    · p95 {millis(route.traffic?.p95Ms)}
                  </span>
                </div>
                {route.message ? <p className="text-xs text-bad">{route.message}</p> : null}
                <p className="font-mono text-xs text-muted">
                  {route.paths.join('  ')} → {route.backends.join(', ') || 'redirect'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {route.policies.length ? (
                    route.policies.map((policy) => (
                      <span key={`${policy.namespace}/${policy.name}`} className="text-xs">
                        <Tag>
                          {policy.kinds.map((kind) => authLabel(kind, policy.target)).join(' + ')}
                        </Tag>{' '}
                        <span className="text-muted">
                          {policy.name}
                          {policy.target === 'GATEWAY' ? ' (gateway)' : ''}
                        </span>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted">
                      no gateway auth; the app authenticates requests itself
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Section>
        <div className="space-y-4">
          <Section title="TLS">
            <ul className="space-y-1.5 text-sm">
              {host.gateways.map((g) => (
                <li key={g.gateway}>
                  <span className="font-mono text-xs">{g.gateway}</span>
                  {g.listener ? <span className="text-xs text-muted"> · {g.listener}</span> : null}
                  {g.certificate ? (
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      <Pill health={certificateHealth(g.certificate)}>{g.certificate.name}</Pill>
                      <span className="text-muted" title={absolute(g.certificate.notAfter)}>
                        expires in {expiresIn(g.certificate.notAfter)}, renews{' '}
                        {expiresIn(g.certificate.renewalTime)} · {g.certificate.issuer}
                      </span>
                      {g.certificate.message ? (
                        <span className="text-bad">{g.certificate.message}</span>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">no TLS listener for this host</p>
                  )}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="DNS">
            <dl className="space-y-1 text-xs">
              <div>
                <dt className="inline text-muted">record </dt>
                <dd className="inline">
                  {host.dns.provider
                    ? `${host.dns.provider}${host.dns.proxied ? ', proxied' : ''}`
                    : 'not managed by external-dns'}
                </dd>
              </div>
              {host.dns.target ? (
                <div>
                  <dt className="inline text-muted">target </dt>
                  <dd className="inline font-mono">{host.dns.target}</dd>
                </div>
              ) : null}
              <div>
                <dt className="inline text-muted">resolves to </dt>
                <dd className="inline font-mono">{host.dns.addresses.join(', ') || 'nothing'}</dd>
              </div>
              {host.dns.expected.length && !host.dns.proxied ? (
                <div>
                  <dt className="inline text-muted">expected </dt>
                  <dd className="inline font-mono">{host.dns.expected.join(', ')}</dd>
                </div>
              ) : null}
            </dl>
          </Section>
          <External href={`https://${host.hostname}`} className="text-xs">
            Open {host.hostname}
          </External>
        </div>
      </div>
    </div>
  );
}
