import { alertRules, type FiringSeries, type RawRule, type RuleGroups } from './rules.ts';
import { type TracedFetch, tracedFetch } from './tracing.ts';

export interface Usage {
  cpu?: number;
  memory?: number;
  memoryPeak?: number;
}

export interface DragonflyMember {
  pod: string;
  role?: string;
  memory?: number;
  memoryMax?: number;
  clients: number;
  keys: { db: string; keys: number }[];
}

export interface NodeUsage {
  cpu?: number;
  memory?: number;
  memoryTotal?: number;
  disk?: number;
  diskTotal?: number;
}

interface Sample {
  metric: Record<string, string | undefined>;
  value: [number, string];
}

interface RangeSample {
  metric: Record<string, string | undefined>;
  values: [number, string][];
}

export interface Point {
  at: string;
  value: number;
}

export interface UsageHistory {
  cpu: Point[];
  memory: Point[];
}

export interface Traffic {
  requestsPerSecond?: number;
  errorsPerSecond?: number;
  p95Ms?: number;
}

export interface SloStatus {
  name: string;
  namespace: string;
  target: number;
  window: string;
  errorRatio?: number;
  budgetRemaining?: number;
  burnRate1h?: number;
  burnRate6h?: number;
  history: Point[];
}

export interface GraphTraffic {
  total: Traffic;
  rateLimitedPerSecond?: number;
  buildFailures?: number;
  subgraphs: Map<string, Traffic>;
  operations: Map<string, Traffic>;
  errorsByCode: Map<string, number>;
}

const HAPROXY = '{job="haproxy-metrics"}';
const byProxy = (expression: string) => `sum by (proxy) (${expression})`;
const byServer = (expression: string) => `sum by (proxy, server) (${expression})`;

const HAPROXY_FRONTEND_QUERIES = {
  sessions: byProxy(`haproxy_frontend_current_sessions${HAPROXY}`),
  sessionLimit: byProxy(`haproxy_frontend_limit_sessions${HAPROXY}`),
  connectionsPerSecond: byProxy(`rate(haproxy_frontend_connections_total${HAPROXY}[5m])`),
  bytesInPerSecond: byProxy(`rate(haproxy_frontend_bytes_in_total${HAPROXY}[5m])`),
  bytesOutPerSecond: byProxy(`rate(haproxy_frontend_bytes_out_total${HAPROXY}[5m])`),
  // flood-level connection rejects plus the logged content rejects
  deniedLastDay: `${byProxy(`increase(haproxy_frontend_denied_connections_total${HAPROXY}[24h])`)} + ${byProxy(`increase(haproxy_frontend_requests_denied_total${HAPROXY}[24h])`)}`,
  errorsLastDay: byProxy(`increase(haproxy_frontend_request_errors_total${HAPROXY}[24h])`),
} as const;

const HAPROXY_SERVER_QUERIES = {
  sessions: byServer(`haproxy_server_current_sessions${HAPROXY}`),
  sinceChangeSeconds: byServer(`haproxy_server_check_last_change_seconds${HAPROXY}`),
  connectionErrorsLastDay: byServer(
    `increase(haproxy_server_connection_errors_total${HAPROXY}[24h])`,
  ),
} as const;

const HAPROXY_PROCESS_QUERIES = {
  uptimeSeconds: `max(haproxy_process_uptime_seconds${HAPROXY})`,
  connections: `sum(haproxy_process_current_connections${HAPROXY})`,
  maxConnections: `sum(haproxy_process_hard_max_connections${HAPROXY})`,
} as const;

const HAPROXY_CONNECTIONS = `sum(rate(haproxy_frontend_connections_total${HAPROXY}[5m]))`;
const HAPROXY_DENIED = `sum(rate(haproxy_frontend_denied_connections_total${HAPROXY}[5m])) + sum(rate(haproxy_frontend_requests_denied_total${HAPROXY}[5m]))`;

type Fields<Q> = Partial<Record<keyof Q, number>>;

export type HaproxyFrontend = Fields<typeof HAPROXY_FRONTEND_QUERIES> & {
  name: string;
  status?: string;
};

export type HaproxyServer = Fields<typeof HAPROXY_SERVER_QUERIES> & {
  name: string;
  status?: string;
  check?: string;
};

export interface HaproxyBackend {
  name: string;
  status?: string;
  servers: HaproxyServer[];
}

export type Haproxy = Fields<typeof HAPROXY_PROCESS_QUERIES> & {
  up: boolean;
  node?: string;
  version?: string;
  frontends: HaproxyFrontend[];
  backends: HaproxyBackend[];
  connectionHistory: Point[];
  deniedHistory: Point[];
};

const HISTORY_POINTS = 120;
const ALERT_POINTS = 2_000;
const ALERT_STEP_SECONDS = 60;

const windowHours = (window: string) => {
  const match = /^([0-9]+)([hd])$/.exec(window);
  return match ? Number(match[1]) * (match[2] === 'd' ? 24 : 1) : 24;
};

const ROUTER = 'namespace="graph",http_route="/v1/graphql"';
const SUBGRAPH = 'namespace="graph"';
const ENVOY_ROUTE = (series: string, extra = '') =>
  `label_replace(rate(${series}{envoy_cluster_name=~"httproute/.*"${extra}}[5m]), "route", "$1/$2", "envoy_cluster_name", "httproute/([^/]+)/([^/]+)/.*")`;

const TIMEOUT_MS = 8_000;
const TTL_MS = 15_000;

const QUERIES = {
  cpu: (namespace: string) =>
    `node_namespace_pod_container:container_cpu_usage_seconds_total:sum_rate5m{namespace=${JSON.stringify(namespace)}}`,
  memory: (namespace: string) =>
    `node_namespace_pod_container:container_memory_working_set_bytes{namespace=${JSON.stringify(namespace)}}`,
  memoryPeak: (namespace: string) =>
    `max by (pod, container) (max_over_time(container_memory_working_set_bytes{namespace=${JSON.stringify(namespace)},container!=""}[24h]))`,
} as const;

// node-exporter has no node label, so each series takes its nodename from node_uname_info
const byNode = (expression: string) =>
  `(${expression}) * on(instance) group_left(nodename) node_uname_info`;
const ROOT = 'mountpoint="/",fstype!="rootfs"';

const NODE_QUERIES = {
  cpu: byNode('1 - avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m]))'),
  memory: byNode('node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes'),
  memoryTotal: byNode('node_memory_MemTotal_bytes'),
  disk: byNode(`node_filesystem_size_bytes{${ROOT}} - node_filesystem_avail_bytes{${ROOT}}`),
  diskTotal: byNode(`node_filesystem_size_bytes{${ROOT}}`),
} as const;

const number = (value: [number, string]) => {
  const parsed = Number(value[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
};

function merge<K extends string>(
  series: Partial<Record<K, Map<string, number>>>,
): Map<string, Partial<Record<K, number>>> {
  const merged = new Map<string, Partial<Record<K, number>>>();
  for (const [field, values] of Object.entries(series) as [K, Map<string, number>][]) {
    for (const [key, value] of values) {
      merged.set(key, { ...merged.get(key), [field]: value });
    }
  }
  return merged;
}

// usage is fetched per namespace, so every container in a response shares one round of queries
export class Prometheus {
  readonly #url: string;
  readonly #fetch: TracedFetch;
  readonly #cache = new Map<string, { at: number; value: Promise<unknown> }>();

  constructor(url: string, fetcher: typeof fetch = fetch) {
    this.#url = url.replace(/\/+$/, '');
    this.#fetch = tracedFetch('prometheus', fetcher);
  }

  // summed over the workload's pods, past and present, through kube-prometheus's pod owner rule
  workloadHistory(
    namespace: string,
    kind: string,
    name: string,
    hours: number,
  ): Promise<UsageHistory> {
    const owner = `namespace_workload_pod:kube_pod_owner:relabel{namespace=${JSON.stringify(namespace)},workload=${JSON.stringify(name)},workload_type=${JSON.stringify(kind.toLowerCase())}}`;
    const scope = `namespace=${JSON.stringify(namespace)}`;
    const sum = (series: string) =>
      `sum(${series}{${scope}} * on(namespace, pod) group_left(workload) ${owner})`;

    return this.#cached(`history:${namespace}/${kind}/${name}/${hours}`, async () => {
      const [cpu, memory] = await Promise.all([
        this.#lastHours(
          sum('node_namespace_pod_container:container_cpu_usage_seconds_total:sum_rate5m'),
          hours,
        ),
        this.#lastHours(
          sum('node_namespace_pod_container:container_memory_working_set_bytes'),
          hours,
        ),
      ]);
      return { cpu, memory };
    });
  }

  namespaceUsage(namespace: string): Promise<Map<string, Usage>> {
    return this.#cached(`namespace:${namespace}`, () => this.#usage(namespace));
  }

  // by nodename, which matches the kubernetes node and the proxmox node names
  nodeUsage(): Promise<Map<string, NodeUsage>> {
    return this.#cached('nodes', () => this.#fields(NODE_QUERIES, (m) => m.nodename));
  }

  // bytes used by `namespace/claim`, as kubelet last measured them
  volumeUsage(): Promise<Map<string, number>> {
    return this.#cached('volumes', () =>
      this.#series(
        'max by (namespace, persistentvolumeclaim) (kubelet_volume_stats_used_bytes)',
        (m) =>
          m.namespace && m.persistentvolumeclaim
            ? `${m.namespace}/${m.persistentvolumeclaim}`
            : undefined,
      ),
    );
  }

  // seconds each standby trails its primary, by `namespace/pod`
  replicationLag(): Promise<Map<string, number>> {
    return this.#cached('replication', () =>
      this.#series('max by (namespace, pod) (cnpg_pg_replication_lag)', (m) =>
        m.namespace && m.pod ? `${m.namespace}/${m.pod}` : undefined,
      ),
    );
  }

  // bytes per database name, as the primary reports them
  databaseSizes(): Promise<Map<string, number>> {
    return this.#cached('database-sizes', () =>
      this.#series('max by (datname) (cnpg_pg_database_size_bytes)', (m) => m.datname),
    );
  }

  // open connections per database name, summed across instances
  databaseConnections(): Promise<Map<string, number>> {
    return this.#cached('database-connections', () =>
      this.#series('sum by (datname) (cnpg_backends_total)', (m) => m.datname),
    );
  }

  // garage buckets by their global alias, from the bucket-metrics sidecar
  garageBuckets(): Promise<Map<string, { bytes?: number; objects?: number; quotaBytes?: number }>> {
    return this.#cached('garage-buckets', async () => {
      const [bytes, objects, quota] = await Promise.all(
        ['garage_bucket_bytes', 'garage_bucket_objects', 'garage_bucket_quota_bytes'].map((query) =>
          this.#query(`max by (bucket) (${query})`),
        ),
      );

      const buckets = new Map<string, { bytes?: number; objects?: number; quotaBytes?: number }>();
      const set = (samples: Sample[], key: 'bytes' | 'objects' | 'quotaBytes') => {
        for (const { metric, value } of samples) {
          if (metric.bucket) {
            buckets.set(metric.bucket, { ...buckets.get(metric.bucket), [key]: number(value) });
          }
        }
      };
      set(bytes!, 'bytes');
      set(objects!, 'objects');
      set(quota!, 'quotaBytes');
      return buckets;
    });
  }

  // each dragonfly instance by its app label, with what every pod reports
  dragonfly(): Promise<Map<string, DragonflyMember[]>> {
    return this.#cached('dragonfly', async () => {
      const [memory, memoryMax, clients, keys] = await Promise.all(
        [
          'dragonfly_memory_used_bytes',
          'dragonfly_memory_max_bytes',
          'sum by (app, pod, role) (dragonfly_connected_clients)',
          'dragonfly_db_keys',
        ].map((query) => this.#query(query)),
      );

      const members = new Map<string, DragonflyMember>();
      const member = (metric: Sample['metric']) => {
        const key = `${metric.app}/${metric.pod}`;
        let found = members.get(key);
        if (!found) {
          found = { pod: metric.pod ?? '', role: metric.role, clients: 0, keys: [] };
          members.set(key, found);
        }
        return found;
      };

      for (const { metric, value } of memory!) {
        member(metric).memory = number(value);
      }
      for (const { metric, value } of memoryMax!) {
        member(metric).memoryMax = number(value);
      }
      for (const { metric, value } of clients!) {
        member(metric).clients = number(value) ?? 0;
      }
      for (const { metric, value } of keys!) {
        member(metric).keys.push({ db: metric.db ?? '', keys: number(value) ?? 0 });
      }

      const instances = new Map<string, DragonflyMember[]>();
      for (const [key, found] of members) {
        const app = key.slice(0, key.indexOf('/'));
        instances.set(app, [...(instances.get(app) ?? []), found]);
      }
      return instances;
    });
  }

  slos(app: string, namespaces: Set<string>): Promise<SloStatus[]> {
    return this.#cached(`slos:${app}`, async () => {
      const selector = `app=${JSON.stringify(app)}`;
      const keyOf = (m: Sample['metric']) =>
        m.slo && m.namespace && namespaces.has(m.namespace) ? `${m.namespace}/${m.slo}` : undefined;

      const [objectives, windowed, hour, sixHours, rules] = await Promise.all([
        this.#query(`slo:objective:ratio{${selector}}`),
        this.#series(`{__name__=~"slo:sli_error:ratio_rate(7d|14d)",${selector}}`, keyOf),
        this.#series(`slo:sli_error:ratio_rate1h{${selector}}`, keyOf),
        this.#series(`slo:sli_error:ratio_rate6h{${selector}}`, keyOf),
        this.#windowRules(),
      ]);

      const found = objectives.flatMap(({ metric, value }) => {
        const key = keyOf(metric);
        const objective = number(value);
        if (!key || objective === undefined || objective >= 1 || !metric.window) {
          return [];
        }
        return [{ key, metric, objective, window: metric.window }];
      });

      const statuses = await Promise.all(
        found.map(async ({ key, metric, objective, window }) => {
          const budget = 1 - objective;
          const burn = (ratio?: number) => (ratio === undefined ? undefined : ratio / budget);
          const errorRatio = windowed.get(key);
          const recorded = `slo:sli_error:ratio_rate${window}{${selector},namespace=${JSON.stringify(metric.namespace)},slo=${JSON.stringify(metric.slo)}}`;
          const series = rules.get(`${app}/${key}`) ?? recorded;

          return {
            name: metric.slo!,
            namespace: metric.namespace!,
            target: Number((objective * 100).toPrecision(6)),
            window,
            errorRatio,
            budgetRemaining: errorRatio === undefined ? undefined : 1 - errorRatio / budget,
            burnRate1h: burn(hour.get(key)),
            burnRate6h: burn(sixHours.get(key)),
            history: await this.#lastHours(`1 - (${series}) / ${budget}`, windowHours(window)),
          };
        }),
      );

      return statuses.sort((a, b) => a.name.localeCompare(b.name));
    });
  }

  // the router's own request metrics, as the graph-router dashboard reads them; latency in ms
  graph(): Promise<GraphTraffic> {
    return this.#cached('graph', async () => {
      const seconds = (series: Map<string, number>) =>
        new Map([...series].map(([key, value]) => [key, value * 1000]));
      const [
        total,
        totalP95,
        rateLimited,
        buildFailures,
        subgraphRate,
        subgraphP95,
        subgraphErrors,
        operationRate,
        operationP95,
        errorsByCode,
      ] = await Promise.all([
        this.#scalar(`sum(rate(http_server_request_duration_seconds_count{${ROUTER}}[5m]))`),
        this.#scalar(
          `histogram_quantile(0.95, sum by (le) (rate(http_server_request_duration_seconds_bucket{${ROUTER}}[5m])))`,
        ),
        this.#scalar(
          `sum(rate(http_server_request_duration_seconds_count{${ROUTER},http_response_status_code="429"}[5m]))`,
        ),
        this.#scalar(
          `sum(increase(hive_router_supergraph_process_duration_seconds_count{${SUBGRAPH},status!="ok"}[1h]))`,
        ),
        this.#series(
          `sum by (subgraph_name) (rate(http_client_request_duration_seconds_count{${SUBGRAPH}}[5m]))`,
          (m) => m.subgraph_name,
        ),
        this.#series(
          `histogram_quantile(0.95, sum by (le, subgraph_name) (rate(http_client_request_duration_seconds_bucket{${SUBGRAPH}}[5m])))`,
          (m) => m.subgraph_name,
        ).then(seconds),
        this.#series(
          `sum by (subgraph_name) (rate(http_client_request_duration_seconds_count{${SUBGRAPH},graphql_response_status="error"}[5m]))`,
          (m) => m.subgraph_name,
        ),
        this.#series(
          `sum by (graphql_operation_name) (rate(http_server_request_duration_seconds_count{${ROUTER}}[1h]))`,
          (m) => m.graphql_operation_name,
        ),
        this.#series(
          `histogram_quantile(0.95, sum by (le, graphql_operation_name) (rate(http_server_request_duration_seconds_bucket{${ROUTER}}[1h])))`,
          (m) => m.graphql_operation_name,
        ).then(seconds),
        this.#series(
          `sum by (code) (rate(hive_router_graphql_errors_total{${SUBGRAPH}}[1h]))`,
          (m) => m.code,
        ),
      ]);

      return {
        total: {
          requestsPerSecond: total,
          p95Ms: totalP95 === undefined ? undefined : totalP95 * 1000,
        },
        rateLimitedPerSecond: rateLimited ?? 0,
        buildFailures: buildFailures ?? 0,
        subgraphs: merge({
          requestsPerSecond: subgraphRate,
          p95Ms: subgraphP95,
          errorsPerSecond: subgraphErrors,
        }),
        operations: merge({ requestsPerSecond: operationRate, p95Ms: operationP95 }),
        errorsByCode,
      };
    });
  }

  // envoy's per-route upstream stats, by `namespace/route`; latency in ms
  routes(): Promise<Map<string, Traffic>> {
    return this.#cached('routes', () =>
      this.#fields(
        {
          requestsPerSecond: `sum by (route) (${ENVOY_ROUTE('envoy_cluster_upstream_rq_total')})`,
          errorsPerSecond: `sum by (route) (${ENVOY_ROUTE('envoy_cluster_upstream_rq_xx', ',envoy_response_code_class="5"')})`,
          p95Ms: `histogram_quantile(0.95, sum by (le, route) (${ENVOY_ROUTE('envoy_cluster_upstream_rq_time_bucket')}))`,
        },
        (m) => m.route,
      ),
    );
  }

  // the haproxy edge from its built-in exporter; null when it was never scraped
  haproxy(): Promise<Haproxy | null> {
    return this.#cached('haproxy', async () => {
      const proxy = (m: Sample['metric']) => m.proxy;
      const server = (m: Sample['metric']) =>
        m.proxy && m.server ? `${m.proxy}/${m.server}` : undefined;

      const [
        up,
        process,
        node,
        version,
        frontends,
        frontendStates,
        backendStates,
        servers,
        serverStates,
        serverChecks,
        connectionHistory,
        deniedHistory,
      ] = await Promise.all([
        this.#scalar(`max(up${HAPROXY})`),
        this.#fields(HAPROXY_PROCESS_QUERIES, () => 'process'),
        this.#label(`haproxy_process_node${HAPROXY}`, () => 'process', 'node'),
        this.#label(`haproxy_process_build_info${HAPROXY}`, () => 'process', 'version'),
        this.#fields(HAPROXY_FRONTEND_QUERIES, proxy),
        this.#label(`haproxy_frontend_status${HAPROXY} == 1`, proxy, 'state'),
        this.#label(`haproxy_backend_status${HAPROXY} == 1`, proxy, 'state'),
        this.#fields(HAPROXY_SERVER_QUERIES, server),
        this.#label(`haproxy_server_status${HAPROXY} == 1`, server, 'state'),
        this.#label(`haproxy_server_check_status${HAPROXY} == 1`, server, 'state'),
        this.#lastHours(HAPROXY_CONNECTIONS, 24),
        this.#lastHours(HAPROXY_DENIED, 24),
      ]);

      if (up === undefined) {
        return null;
      }

      const names = (...maps: Map<string, unknown>[]) =>
        [...new Set(maps.flatMap((map) => [...map.keys()]))].sort();
      const serverKeys = names(servers, serverStates);

      return {
        ...process.get('process'),
        up: up === 1,
        node: node.get('process'),
        version: version.get('process'),
        frontends: names(frontends, frontendStates).map((name) => ({
          ...frontends.get(name),
          name,
          status: frontendStates.get(name),
        })),
        backends: [
          ...new Set([...backendStates.keys(), ...serverKeys.map((key) => key.split('/')[0]!)]),
        ]
          .sort()
          .map((name) => ({
            name,
            status: backendStates.get(name),
            servers: serverKeys
              .filter((key) => key.startsWith(`${name}/`))
              .map((key) => ({
                ...servers.get(key),
                name: key.slice(name.length + 1),
                status: serverStates.get(key),
                check: serverChecks.get(key),
              })),
          })),
        connectionHistory,
        deniedHistory,
      };
    });
  }

  // every alerting rule prometheus evaluates, with the instances each has active
  alertRules(): Promise<RawRule[]> {
    return this.#cached('alert-rules', async () => {
      const response = await this.#fetch(`${this.#url}/api/v1/rules?type=alert`, {
        template: '/api/v1/rules',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`prometheus rules returned ${response.status}`);
      }

      return alertRules((await response.json()) as RuleGroups);
    });
  }

  async firing(start: number, end: number): Promise<{ step: number; series: FiringSeries[] }> {
    const step = Math.max(ALERT_STEP_SECONDS, Math.ceil((end - start) / ALERT_POINTS));
    const query = `max by (alertname, namespace, app, severity) (last_over_time(ALERTS{alertstate="firing",alertname!~"Watchdog|InfoInhibitor",severity!="info"}[${step}s]))`;

    const samples = await this.#range(query, start, end, step);
    return {
      step,
      series: samples.flatMap(({ metric, values }) =>
        metric.alertname
          ? [
              {
                name: metric.alertname,
                severity: metric.severity,
                namespace: metric.namespace,
                app: metric.app,
                at: values.map(([at]) => at),
              },
            ]
          : [],
      ),
    };
  }

  #windowRules(): Promise<Map<string, string>> {
    return this.#cached('slo-rules', async () => {
      const response = await this.#fetch(`${this.#url}/api/v1/rules?type=record`, {
        template: '/api/v1/rules',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`prometheus rules returned ${response.status}`);
      }

      const body = (await response.json()) as RuleGroups;
      const found = new Map<string, string>();
      for (const rule of (body.data?.groups ?? []).flatMap((group) => group.rules ?? [])) {
        const { app, namespace, slo } = rule.labels ?? {};
        if (/^slo:sli_error:ratio_rate(7d|14d)$/.test(rule.name) && app && namespace && slo) {
          found.set(`${app}/${namespace}/${slo}`, rule.query);
        }
      }
      return found;
    });
  }

  async #scalar(query: string): Promise<number | undefined> {
    const [first] = await this.#query(query);
    return first ? number(first.value) : undefined;
  }

  // one query per field, merged into a record per key
  async #fields<K extends string>(
    queries: Record<K, string>,
    keyOf: (metric: Sample['metric']) => string | undefined,
  ): Promise<Map<string, Partial<Record<K, number>>>> {
    const keys = Object.keys(queries) as K[];
    const results = await Promise.all(keys.map((key) => this.#series(queries[key], keyOf)));
    return merge(
      Object.fromEntries(keys.map((key, index) => [key, results[index]!])) as Record<
        K,
        Map<string, number>
      >,
    );
  }

  // a label's value per key, for info and state series
  async #label(
    query: string,
    keyOf: (metric: Sample['metric']) => string | undefined,
    label: string,
  ): Promise<Map<string, string>> {
    const found = new Map<string, string>();
    for (const { metric } of await this.#query(query)) {
      const key = keyOf(metric);
      const value = metric[label];
      if (key && value) {
        found.set(key, value);
      }
    }
    return found;
  }

  #lastHours(query: string, hours: number): Promise<Point[]> {
    const end = Math.floor(Date.now() / 1000);
    const step = Math.max(15, Math.floor((hours * 3600) / HISTORY_POINTS));
    return this.#queryRange(query, end - hours * 3600, end, step);
  }

  async #series(
    query: string,
    keyOf: (metric: Sample['metric']) => string | undefined,
  ): Promise<Map<string, number>> {
    const found = new Map<string, number>();
    for (const { metric, value } of await this.#query(query)) {
      const key = keyOf(metric);
      const parsed = number(value);
      if (key && parsed !== undefined) {
        found.set(key, parsed);
      }
    }
    return found;
  }

  #cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const cached = this.#cache.get(key);
    if (cached && Date.now() - cached.at < TTL_MS) {
      return cached.value as Promise<T>;
    }

    const value = load();
    this.#cache.set(key, { at: Date.now(), value });
    value.catch(() => this.#cache.delete(key));
    return value;
  }

  async #usage(namespace: string): Promise<Map<string, Usage>> {
    const keys = Object.keys(QUERIES) as (keyof typeof QUERIES)[];
    const results = await Promise.all(keys.map((key) => this.#query(QUERIES[key](namespace))));

    const usage = new Map<string, Usage>();
    keys.forEach((key, index) => {
      for (const { metric, value } of results[index]!) {
        if (!metric.pod || !metric.container) {
          continue;
        }

        const found = number(value);
        if (found === undefined) {
          continue;
        }

        const id = `${metric.pod}/${metric.container}`;
        usage.set(id, { ...usage.get(id), [key]: found });
      }
    });
    return usage;
  }

  async #queryRange(query: string, start: number, end: number, step: number): Promise<Point[]> {
    const [first] = await this.#range(query, start, end, step);
    return (first?.values ?? []).flatMap(([at, raw]) => {
      const value = Number(raw);
      return Number.isFinite(value) ? [{ at: new Date(at * 1000).toISOString(), value }] : [];
    });
  }

  async #range(query: string, start: number, end: number, step: number): Promise<RangeSample[]> {
    const params = new URLSearchParams({
      query,
      start: String(start),
      end: String(end),
      step: String(step),
      nocache: '1',
    });
    const response = await this.#fetch(`${this.#url}/api/v1/query_range?${params}`, {
      template: '/api/v1/query_range',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`prometheus range query returned ${response.status}`);
    }

    const body = (await response.json()) as { data?: { result?: RangeSample[] } };
    return body.data?.result ?? [];
  }

  async #query(query: string): Promise<Sample[]> {
    const response = await this.#fetch(
      `${this.#url}/api/v1/query?${new URLSearchParams({ query })}`,
      {
        template: '/api/v1/query',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      throw new Error(`prometheus query returned ${response.status}`);
    }

    const body = (await response.json()) as { data?: { result?: Sample[] } };
    return body.data?.result ?? [];
  }
}

export function parseQuantity(value: string | number | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value === 'number') {
    return value;
  }

  const match = /^([0-9.]+(?:e[0-9]+)?)([a-zA-Z]*)$/.exec(value.trim());
  if (!match) {
    return undefined;
  }

  const units: Record<string, number> = {
    '': 1,
    n: 1e-9,
    u: 1e-6,
    m: 1e-3,
    k: 1e3,
    M: 1e6,
    G: 1e9,
    T: 1e12,
    Ki: 2 ** 10,
    Mi: 2 ** 20,
    Gi: 2 ** 30,
    Ti: 2 ** 40,
  };
  const unit = units[match[2]!];
  return unit === undefined ? undefined : Number(match[1]) * unit;
}
