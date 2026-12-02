import { request } from 'node:https';
import { recordCached, type TracedFetch, tracedFetch } from './tracing.ts';

export interface ProxmoxClusterEntry {
  type: 'cluster' | 'node';
  name: string;
  quorate?: number;
  version?: number;
  online?: number;
  ip?: string;
}

export interface ProxmoxResource {
  id: string;
  type: 'node' | 'qemu' | 'lxc' | 'storage' | string;
  node?: string;
  name?: string;
  vmid?: number;
  status?: string;
  cpu?: number;
  maxcpu?: number;
  mem?: number;
  maxmem?: number;
  disk?: number;
  maxdisk?: number;
  uptime?: number;
  template?: number;
  tags?: string;
  storage?: string;
  shared?: number;
  plugintype?: string;
  content?: string;
  hastate?: string;
  lock?: string;
}

export interface ProxmoxNodeStatus {
  kversion?: string;
  pveversion?: string;
  loadavg?: string[];
  cpuinfo?: { model?: string; cpus?: number; sockets?: number };
}

export interface ProxmoxTask {
  upid: string;
  node: string;
  type: string;
  id?: string;
  user?: string;
  starttime: number;
  endtime?: number;
  status?: string;
}

export interface ProxmoxOptions {
  tokenId: string;
  tokenSecret: string;
  // where links to the web ui point
  publicUrl: string;
  // the cluster's own ca, and the name its certificates carry instead of the address bridge dials
  ca?: string;
  servername?: string;
  fetcher?: typeof fetch;
}

const TIMEOUT_MS = 8_000;
const TTL_MS = 15_000;
const BACKUP_TTL_MS = 120_000;

// global fetch can't take a ca or servername, so pve's own-ca certificates are checked with node's https
export function pinnedFetch(ca: string | undefined, servername: string | undefined): typeof fetch {
  return ((input: string | URL, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const outgoing = request(
        new URL(String(input)),
        {
          method: init?.method ?? 'GET',
          headers: init?.headers as Record<string, string>,
          ca,
          servername,
          signal: init?.signal ?? undefined,
        },
        (response) => {
          const chunks: Buffer[] = [];
          response.on('data', (chunk: Buffer) => chunks.push(chunk));
          response.on('error', reject);
          response.on('end', () => {
            const headers = new Headers();
            for (const [key, value] of Object.entries(response.headers)) {
              if (typeof value === 'string') {
                headers.set(key, value);
              }
            }
            resolve(
              new Response(Buffer.concat(chunks), { status: response.statusCode ?? 502, headers }),
            );
          });
        },
      );
      outgoing.on('error', reject);
      outgoing.end();
    })) as typeof fetch;
}

// read-only: the token is a PVEAuditor's, so the cluster refuses anything but reads
export class Proxmox {
  readonly #url: string;
  readonly #auth: string;
  readonly #publicUrl: string;
  readonly #fetch: TracedFetch;
  readonly #cache = new Map<string, { at: number; ttl: number; value: Promise<unknown> }>();

  constructor(url: string, options: ProxmoxOptions) {
    this.#url = url.replace(/\/+$/, '');
    this.#auth = `PVEAPIToken=${options.tokenId}=${options.tokenSecret}`;
    this.#publicUrl = options.publicUrl.replace(/\/+$/, '');
    this.#fetch = tracedFetch(
      'proxmox',
      options.fetcher ?? pinnedFetch(options.ca, options.servername),
    );
  }

  get publicUrl(): string {
    return this.#publicUrl;
  }

  status(): Promise<ProxmoxClusterEntry[]> {
    return this.#get('/cluster/status', '/cluster/status');
  }

  resources(): Promise<ProxmoxResource[]> {
    return this.#get('/cluster/resources', '/cluster/resources');
  }

  nodeStatus(node: string): Promise<ProxmoxNodeStatus> {
    return this.#get(`/nodes/${encodeURIComponent(node)}/status`, '/nodes/{node}/status');
  }

  tasks(): Promise<ProxmoxTask[]> {
    return this.#get('/cluster/tasks', '/cluster/tasks');
  }

  #get<T>(path: string, template: string, ttl = TTL_MS): Promise<T> {
    return this.#cached(
      path,
      async () => {
        const response = await this.#fetch(`${this.#url}/api2/json${path}`, {
          template: `/api2/json${template}`,
          headers: { authorization: this.#auth, accept: 'application/json' },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) {
          throw new Error(`proxmox ${template} returned ${response.status}`);
        }

        return ((await response.json()) as { data: T }).data;
      },
      ttl,
    );
  }

  #cached<T>(key: string, load: () => Promise<T>, ttl: number): Promise<T> {
    const cached = this.#cache.get(key);
    if (cached && Date.now() - cached.at < cached.ttl) {
      recordCached('proxmox');
      return cached.value as Promise<T>;
    }

    const value = load();
    this.#cache.set(key, { at: Date.now(), ttl, value });
    value.catch(() => this.#cache.delete(key));
    return value;
  }
}

interface BackupGroup {
  'backup-type': string;
  'backup-id': string;
  'last-backup'?: number;
}

export interface BackupServerOptions {
  tokenId: string;
  tokenSecret: string;
  datastores: string[];
  ca?: string;
  servername?: string;
  fetcher?: typeof fetch;
}

// pve only lists backups to tokens that may also take them, so their times come from pbs with an audit token
export class ProxmoxBackupServer {
  readonly #url: string;
  readonly #auth: string;
  readonly #datastores: string[];
  readonly #fetch: TracedFetch;
  #cache?: { at: number; value: Promise<Map<number, number>> };

  constructor(url: string, options: BackupServerOptions) {
    this.#url = url.replace(/\/+$/, '');
    this.#auth = `PBSAPIToken=${options.tokenId}:${options.tokenSecret}`;
    this.#datastores = options.datastores;
    this.#fetch = tracedFetch(
      'pbs',
      options.fetcher ?? pinnedFetch(options.ca, options.servername),
    );
  }

  // newest vm or ct snapshot per vmid, as epoch seconds
  lastBackups(): Promise<Map<number, number>> {
    if (this.#cache && Date.now() - this.#cache.at < BACKUP_TTL_MS) {
      recordCached('pbs');
      return this.#cache.value;
    }

    const value = (async () => {
      const lists = await Promise.all(this.#datastores.map((store) => this.#groups(store)));
      const latest = new Map<number, number>();
      for (const group of lists.flat()) {
        const vmid = Number(group['backup-id']);
        const at = group['last-backup'];
        if (!['vm', 'ct'].includes(group['backup-type']) || !Number.isInteger(vmid) || !at) {
          continue;
        }
        latest.set(vmid, Math.max(latest.get(vmid) ?? 0, at));
      }
      return latest;
    })();
    this.#cache = { at: Date.now(), value };
    value.catch(() => (this.#cache = undefined));
    return value;
  }

  async #groups(store: string): Promise<BackupGroup[]> {
    const response = await this.#fetch(
      `${this.#url}/api2/json/admin/datastore/${encodeURIComponent(store)}/groups`,
      {
        template: '/api2/json/admin/datastore/{store}/groups',
        headers: { authorization: this.#auth, accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      throw new Error(`pbs datastore groups returned ${response.status}`);
    }

    return ((await response.json()) as { data: BackupGroup[] }).data;
  }
}
