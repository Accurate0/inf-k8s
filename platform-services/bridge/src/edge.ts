import { promises as dns } from 'node:dns';
import { isIP } from 'node:net';
import type { Condition, Metadata } from './flux.ts';
import type { Kubernetes } from './kubernetes.ts';
import type { Logs } from './logs.ts';
import type { Prometheus } from './prometheus.ts';
import type { Resolvers } from './schema.ts';

const DNS_TTL_MS = 60_000;
const ANNOTATION = 'external-dns.kubernetes.io/';
const AUTH_KINDS = ['oidc', 'jwt', 'basicAuth', 'apiKeyAuth', 'extAuth', 'authorization', 'cors'];

export const edgePaths = {
  gateways: '/apis/gateway.networking.k8s.io/v1/gateways',
  routes: '/apis/gateway.networking.k8s.io/v1/httproutes',
  policies: '/apis/gateway.envoyproxy.io/v1alpha1/securitypolicies',
  certificates: '/apis/cert-manager.io/v1/certificates',
};

export type Lookup = (hostname: string) => Promise<string[]>;

export interface EdgeSources {
  kubernetes: Kubernetes;
  prometheus: Prometheus;
  logs: Logs;
  objectApp: (object: { metadata: Metadata }) => Promise<unknown>;
  lookup?: Lookup;
}

interface ObjectRef {
  name: string;
  namespace?: string;
  kind?: string;
  sectionName?: string;
  port?: number;
}

interface Gateway {
  metadata: Metadata;
  spec?: {
    listeners?: {
      name: string;
      hostname?: string;
      port: number;
      protocol: string;
      tls?: { certificateRefs?: ObjectRef[] };
    }[];
  };
  status?: { addresses?: { value: string }[] };
}

interface Route {
  metadata: Metadata;
  spec?: {
    parentRefs?: ObjectRef[];
    hostnames?: string[];
    rules?: {
      matches?: { path?: { type?: string; value?: string } }[];
      backendRefs?: ObjectRef[];
    }[];
  };
  status?: { parents?: { parentRef: ObjectRef; conditions?: Condition[] }[] };
}

interface Policy {
  metadata: Metadata;
  spec?: Record<string, unknown> & { targetRefs?: ObjectRef[]; targetRef?: ObjectRef };
}

interface Certificate {
  metadata: Metadata;
  spec?: { secretName?: string; dnsNames?: string[]; issuerRef?: { name?: string; kind?: string } };
  status?: { notAfter?: string; renewalTime?: string; conditions?: Condition[] };
}

interface Edge {
  gateways: Gateway[];
  routes: Route[];
  policies: Policy[];
  certificates: Certificate[];
}

interface HostModel {
  hostname: string;
  routes: Route[];
  edge: Edge;
}

interface RouteModel {
  route: Route;
  edge: Edge;
}

const GATEWAY_NAMESPACE = 'envoy-gateway-system';

const gatewayOf = (edge: Edge, ref: ObjectRef, from: string) =>
  edge.gateways.find(
    (gateway) =>
      gateway.metadata.name === ref.name && gateway.metadata.namespace === (ref.namespace ?? from),
  );

// gateway api wildcards cover one or more leading labels
const covers = (pattern: string | undefined, hostname: string) =>
  !pattern ||
  pattern === hostname ||
  (pattern.startsWith('*.') && hostname.endsWith(pattern.slice(1)));

const specificity = (pattern: string | undefined) =>
  !pattern ? 0 : pattern.startsWith('*.') ? pattern.length : Number.MAX_SAFE_INTEGER;

function listenerFor(gateway: Gateway, hostname: string, section?: string) {
  return (gateway.spec?.listeners ?? [])
    .filter((listener) => listener.tls?.certificateRefs?.length)
    .filter((listener) =>
      section ? listener.name === section : covers(listener.hostname, hostname),
    )
    .sort((a, b) => specificity(b.hostname) - specificity(a.hostname))[0];
}

function certificate(edge: Edge, ref: ObjectRef, namespace: string) {
  return edge.certificates.find(
    (cert) =>
      cert.spec?.secretName === ref.name &&
      cert.metadata.namespace === (ref.namespace ?? namespace),
  );
}

const certificateModel = (cert: Certificate) => {
  const ready = cert.status?.conditions?.find((condition) => condition.type === 'Ready');
  return {
    name: cert.metadata.name,
    namespace: cert.metadata.namespace ?? 'default',
    secretName: cert.spec?.secretName ?? null,
    dnsNames: cert.spec?.dnsNames ?? [],
    issuer: cert.spec?.issuerRef?.name ?? null,
    ready: ready?.status === 'True',
    message: ready?.status === 'True' ? null : (ready?.message ?? null),
    notAfter: cert.status?.notAfter ?? null,
    renewalTime: cert.status?.renewalTime ?? null,
  };
};

const targets = (policy: Policy) => [
  ...(policy.spec?.targetRefs ?? []),
  ...(policy.spec?.targetRef ? [policy.spec.targetRef] : []),
];

// envoy gateway leaves status behind for gateways a route no longer names
const currentParents = (route: Route) => {
  const namespace = route.metadata.namespace ?? 'default';
  const refs = route.spec?.parentRefs ?? [];
  return (route.status?.parents ?? []).filter((parent) =>
    refs.some(
      (ref) =>
        ref.name === parent.parentRef.name &&
        (ref.namespace ?? namespace) === (parent.parentRef.namespace ?? namespace),
    ),
  );
};

const policyModel = (policy: Policy, target: 'ROUTE' | 'GATEWAY') => ({
  name: policy.metadata.name,
  namespace: policy.metadata.namespace ?? 'default',
  target,
  kinds: AUTH_KINDS.filter((kind) => policy.spec?.[kind] !== undefined),
});

const defaultLookup: Lookup = async (hostname) => {
  const settle = (found: Promise<string[]>) => found.catch(() => [] as string[]);
  const [v4, v6] = await Promise.all([
    settle(dns.resolve4(hostname)),
    settle(dns.resolve6(hostname)),
  ]);
  return [...v4, ...v6];
};

export function edgeResolvers(sources: EdgeSources): Resolvers {
  const { kubernetes, prometheus } = sources;
  const lookup = sources.lookup ?? defaultLookup;

  const resolved = new Map<string, { at: number; value: Promise<string[]> }>();
  const resolve = (hostname: string) => {
    const cached = resolved.get(hostname);
    if (cached && Date.now() - cached.at < DNS_TTL_MS) {
      return cached.value;
    }
    const value = lookup(hostname).catch(() => []);
    resolved.set(hostname, { at: Date.now(), value });
    return value;
  };

  const load = async (): Promise<Edge> => {
    const settle = <T>(path: string) => kubernetes.list<T>(path).catch(() => [] as T[]);
    const [gateways, routes, policies, certificates] = await Promise.all([
      kubernetes.list<Gateway>(edgePaths.gateways),
      kubernetes.list<Route>(edgePaths.routes),
      settle<Policy>(edgePaths.policies),
      settle<Certificate>(edgePaths.certificates),
    ]);
    return { gateways, routes, policies, certificates };
  };

  const routeGateways = (edge: Edge, route: Route) =>
    (route.spec?.parentRefs ?? []).flatMap((ref) => {
      const gateway = gatewayOf(edge, ref, route.metadata.namespace ?? 'default');
      return gateway ? [{ ref, gateway }] : [];
    });

  return {
    Query: {
      gatewayHosts: async () => {
        const edge = await load();
        const hosts = new Map<string, Route[]>();
        for (const route of edge.routes) {
          for (const hostname of route.spec?.hostnames ?? []) {
            hosts.set(hostname, [...(hosts.get(hostname) ?? []), route]);
          }
        }
        return [...hosts]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([hostname, routes]): HostModel => ({ hostname, routes, edge }));
      },
      gatewayProxy: () => prometheus.haproxy(),
      certManagerCertificates: async () =>
        (await kubernetes.list<Certificate>(edgePaths.certificates))
          .map(certificateModel)
          .sort((a, b) => (a.notAfter ?? '').localeCompare(b.notAfter ?? '')),
    },
    GatewayProxy: {
      rejections: () => sources.logs.edgeRejections(24, 50),
    },
    GatewayHost: {
      routes: ({ routes, edge }: HostModel) =>
        routes
          .map((route): RouteModel => ({ route, edge }))
          .sort((a, b) => a.route.metadata.name.localeCompare(b.route.metadata.name)),
      gateways: ({ hostname, routes, edge }: HostModel) => {
        const seen = new Map<string, unknown>();
        for (const route of routes) {
          for (const { ref, gateway } of routeGateways(edge, route)) {
            const key = `${gateway.metadata.namespace}/${gateway.metadata.name}`;
            if (seen.has(key)) {
              continue;
            }
            const listener = listenerFor(gateway, hostname, ref.sectionName);
            const certRef = listener?.tls?.certificateRefs?.[0];
            const cert = certRef
              ? certificate(edge, certRef, gateway.metadata.namespace ?? GATEWAY_NAMESPACE)
              : undefined;
            seen.set(key, {
              gateway: gateway.metadata.name,
              listener: listener?.name ?? null,
              certificate: cert ? certificateModel(cert) : null,
              addresses: (gateway.status?.addresses ?? []).map((address) => address.value),
            });
          }
        }
        return [...seen.values()];
      },
      dns: async ({ hostname, routes, edge }: HostModel) => {
        const managed = routes.find((route) => {
          const annotations = route.metadata.annotations ?? {};
          return (
            annotations[`${ANNOTATION}managed`] === 'true' ||
            annotations[`${ANNOTATION}managed-unifi`] === 'true'
          );
        });
        const annotations = managed?.metadata.annotations ?? {};
        const provider = !managed
          ? null
          : annotations[`${ANNOTATION}managed-unifi`] === 'true'
            ? 'unifi'
            : 'cloudflare';
        const proxied =
          provider === 'cloudflare'
            ? annotations[`${ANNOTATION}cloudflare-proxied`] === 'true'
            : null;
        const gateway = routeGateways(edge, managed ?? routes[0]!)[0]?.gateway;
        const target = gateway?.metadata.annotations?.[`${ANNOTATION}target`] ?? null;

        const addresses = await resolve(hostname);
        const targetList = (target ?? '')
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean);
        const expected = (
          await Promise.all(
            targetList.map((entry) => (isIP(entry) ? Promise.resolve([entry]) : resolve(entry))),
          )
        ).flat();

        const pointsAtTarget =
          expected.length > 0 && addresses.every((address) => expected.includes(address));
        // an unmanaged host that reaches its gateway is usually covered by a wildcard record
        const status = !addresses.length
          ? 'UNRESOLVED'
          : proxied
            ? 'PROXIED'
            : pointsAtTarget
              ? 'MATCH'
              : provider
                ? 'MISMATCH'
                : 'UNMANAGED';

        return { provider, proxied, target, addresses, expected, status };
      },
    },
    GatewayRoute: {
      name: ({ route }: RouteModel) => route.metadata.name,
      namespace: ({ route }: RouteModel) => route.metadata.namespace ?? 'default',
      hostnames: ({ route }: RouteModel) => route.spec?.hostnames ?? [],
      gateways: ({ route, edge }: RouteModel) =>
        routeGateways(edge, route).map(({ gateway }) => gateway.metadata.name),
      paths: ({ route }: RouteModel) => [
        ...new Set(
          (route.spec?.rules ?? []).flatMap((rule) =>
            (rule.matches?.length ? rule.matches : [{ path: undefined }]).map((match) =>
              match.path?.value
                ? `${match.path.value}${match.path.type === 'Exact' ? '' : '*'}`
                : '/*',
            ),
          ),
        ),
      ],
      backends: ({ route }: RouteModel) => [
        ...new Set(
          (route.spec?.rules ?? []).flatMap((rule) =>
            (rule.backendRefs ?? []).map(
              (ref) =>
                `${ref.kind && ref.kind !== 'Service' ? `${ref.kind}/` : ''}${ref.name}${ref.port ? `:${ref.port}` : ''}`,
            ),
          ),
        ),
      ],
      accepted: ({ route }: RouteModel) => {
        const parents = currentParents(route);
        return (
          parents.length > 0 &&
          parents.every((parent) =>
            parent.conditions?.some((c) => c.type === 'Accepted' && c.status === 'True'),
          )
        );
      },
      message: ({ route }: RouteModel) => {
        for (const parent of currentParents(route)) {
          const failing = parent.conditions?.find((c) => c.status !== 'True');
          if (failing) {
            return failing.message ?? failing.reason ?? failing.type;
          }
        }
        return null;
      },
      policies: ({ route, edge }: RouteModel) => {
        const namespace = route.metadata.namespace ?? 'default';
        const gateways = routeGateways(edge, route).map(({ gateway }) => gateway);
        return edge.policies.flatMap((policy) => {
          const refs = targets(policy);
          const policyNamespace = policy.metadata.namespace ?? 'default';
          if (
            policyNamespace === namespace &&
            refs.some((ref) => ref.kind === 'HTTPRoute' && ref.name === route.metadata.name)
          ) {
            return [policyModel(policy, 'ROUTE')];
          }
          if (
            refs.some(
              (ref) =>
                ref.kind === 'Gateway' &&
                gateways.some(
                  (gateway) =>
                    gateway.metadata.name === ref.name &&
                    gateway.metadata.namespace === policyNamespace,
                ),
            )
          ) {
            return [policyModel(policy, 'GATEWAY')];
          }
          return [];
        });
      },
      traffic: async ({ route }: RouteModel) => {
        const found = (await prometheus.routes().catch(() => undefined))?.get(
          `${route.metadata.namespace}/${route.metadata.name}`,
        );
        return found
          ? {
              requestsPerSecond: found.requestsPerSecond ?? null,
              errorsPerSecond: found.errorsPerSecond ?? null,
              p95Ms: found.p95Ms ?? null,
            }
          : null;
      },
      fluxApp: ({ route }: RouteModel) => sources.objectApp(route),
    },
  };
}
