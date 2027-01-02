import { fetchQuery, graphql } from 'react-relay';
import type { Environment } from 'relay-runtime';
import type { Health } from '@/lib/status';
import { releasePath } from '../releases/release';
import type { changesAlertsQuery } from './__generated__/changesAlertsQuery.graphql';
import type { changesFlagsQuery } from './__generated__/changesFlagsQuery.graphql';
import type { changesRegistryQuery } from './__generated__/changesRegistryQuery.graphql';
import type { changesReleasesQuery } from './__generated__/changesReleasesQuery.graphql';
import type { changesWafQuery } from './__generated__/changesWafQuery.graphql';

const LIMIT = 100;

export const WINDOWS = { '1h': 1, '6h': 6, '24h': 24, '7d': 168 } as const;

export type WindowKey = keyof typeof WINDOWS;

export type SourceId = 'deploys' | 'alerts' | 'flags' | 'waf' | 'registry';

export interface Change {
  at: string;
  source: SourceId;
  app: string | null;
  health: Health;
  title: string;
  detail: string;
  href?: string;
}

export interface Loaded {
  changes: Change[];
  full: boolean;
}

export interface Query {
  app: string | null;
  since: string;
  until: string;
  apps: readonly string[];
}

export interface Source {
  id: SourceId;
  label: string;
  scope: string;
  load: (environment: Environment, query: Query) => Promise<Loaded>;
}

export const changesPath = ({
  app,
  until,
  window,
}: {
  app?: string | null;
  until?: string;
  window?: WindowKey;
}) => {
  const params = new URLSearchParams();
  if (app) {
    params.set('app', app);
  }
  if (until) {
    params.set('until', until);
  }
  if (window) {
    params.set('window', window);
  }
  return `/changes${params.size ? `?${params}` : ''}`;
};

const words = (text: string) => text.replace(/[_.-]/g, ' ');

const unreadable = (field: string) => new Error(`${field} came back empty`);

async function deploys(environment: Environment, query: Query): Promise<Loaded> {
  const data = await fetchQuery<changesReleasesQuery>(
    environment,
    graphql`
      query changesReleasesQuery($app: String, $since: DateTime!, $until: DateTime!, $limit: Int!) {
        tasksReleases(app: $app, since: $since, until: $until, first: $limit) {
          pageInfo {
            hasNextPage
          }
          edges {
            node {
              id
              name
              app {
                name
              }
              commitCount
              tasks {
                ref
                title
              }
              createdAt
            }
          }
        }
      }
    `,
    { app: query.app, since: query.since, until: query.until, limit: LIMIT },
  ).toPromise();
  if (!data?.tasksReleases) {
    throw unreadable('tasksReleases');
  }

  return {
    full: data.tasksReleases.pageInfo.hasNextPage,
    changes: data.tasksReleases.edges.map(({ node }) => ({
      at: node.createdAt,
      source: 'deploys',
      app: node.app.name,
      health: 'ready',
      title: `Deployed ${node.name}`,
      detail: [
        `${node.commitCount} commit${node.commitCount === 1 ? '' : 's'}`,
        ...node.tasks.map((task) => `${task.ref} ${task.title}`),
      ].join(' · '),
      href: releasePath(node.id, query.app),
    })),
  };
}

async function alerts(environment: Environment, query: Query): Promise<Loaded> {
  const data = await fetchQuery<changesAlertsQuery>(
    environment,
    graphql`
      query changesAlertsQuery($app: String, $since: DateTime!, $until: DateTime!) {
        fluxAppAlertHistory(app: $app, since: $since, until: $until) {
          name
          severity
          namespace
          fluxApp {
            name
          }
          firedAt
          resolvedAt
        }
      }
    `,
    { app: query.app, since: query.since, until: query.until },
  ).toPromise();
  if (!data?.fluxAppAlertHistory) {
    throw unreadable('fluxAppAlertHistory');
  }

  return {
    full: false,
    changes: data.fluxAppAlertHistory.flatMap((period) => {
      const app = period.fluxApp?.name ?? null;
      const change = {
        source: 'alerts' as const,
        app,
        detail: [period.severity, period.namespace].filter(Boolean).join(' · ') || 'platform alert',
        href: app ? `/apps/${encodeURIComponent(app)}/alerts` : '/alerts',
      };

      const found: Change[] = [];
      if (period.firedAt) {
        found.push({
          ...change,
          at: period.firedAt,
          health: 'degraded',
          title: `${period.name} fired`,
        });
      }
      if (period.resolvedAt) {
        found.push({
          ...change,
          at: period.resolvedAt,
          health: 'ready',
          title: `${period.name} resolved`,
        });
      }
      if (!found.length) {
        found.push({
          ...change,
          at: query.since,
          health: 'degraded',
          title: `${period.name} firing the whole time`,
        });
      }
      return found;
    }),
  };
}

const owner = (name: string, apps: readonly string[]): string | null =>
  apps
    .filter((app) => name === app || name.startsWith(`${app}-`))
    .sort((a, b) => b.length - a.length)[0] ?? null;

const signedImage = (
  action: string,
  detail: unknown,
): { repository: string; digest: string } | null => {
  if (action !== 'harbor.sign' || typeof detail !== 'object' || detail === null) {
    return null;
  }

  const { repository, digest } = detail as { repository?: unknown; digest?: unknown };
  return typeof repository === 'string' && typeof digest === 'string'
    ? { repository, digest }
    : null;
};

async function flags(environment: Environment, query: Query): Promise<Loaded> {
  const data = await fetchQuery<changesFlagsQuery>(
    environment,
    graphql`
      query changesFlagsQuery($since: DateTime!, $until: DateTime!, $limit: Int!) {
        featureFlagsHistory(since: $since, until: $until, limit: $limit) {
          actor
          action
          targetKind
          targetKey
          createdAt
        }
      }
    `,
    { since: query.since, until: query.until, limit: LIMIT },
  ).toPromise();
  if (!data?.featureFlagsHistory) {
    throw unreadable('featureFlagsHistory');
  }

  return {
    full: data.featureFlagsHistory.length >= LIMIT,
    changes: data.featureFlagsHistory.map((change) => ({
      at: change.createdAt,
      source: 'flags',
      app: owner(change.targetKey, query.apps),
      health: 'progressing',
      title: `${words(change.action)} ${change.targetKey}`,
      detail: change.actor,
      href:
        change.targetKind === 'flag'
          ? `/flags/${encodeURIComponent(change.targetKey)}`
          : '/flags/-/history',
    })),
  };
}

async function waf(environment: Environment, query: Query): Promise<Loaded> {
  const data = await fetchQuery<changesWafQuery>(
    environment,
    graphql`
      query changesWafQuery($since: DateTime!, $until: DateTime!, $limit: Int!) {
        wafAudit(since: $since, until: $until, limit: $limit) {
          total
          entries {
            at
            actor
            action
            target
            detail
          }
        }
      }
    `,
    { since: query.since, until: query.until, limit: LIMIT },
  ).toPromise();
  if (!data?.wafAudit) {
    throw unreadable('wafAudit');
  }

  return {
    full: data.wafAudit.total > data.wafAudit.entries.length,
    changes: data.wafAudit.entries.map((entry) => ({
      at: entry.at,
      source: 'waf',
      app: null,
      health: 'progressing',
      title: `${words(entry.action)} ${entry.target}`,
      detail: [entry.actor, entry.detail].filter(Boolean).join(' · '),
      href: '/waf/audit',
    })),
  };
}

async function registry(environment: Environment, query: Query): Promise<Loaded> {
  const data = await fetchQuery<changesRegistryQuery>(
    environment,
    graphql`
      query changesRegistryQuery($since: DateTime!, $until: DateTime!, $limit: Int!) {
        registryAudit(since: $since, until: $until, credentials: false, limit: $limit) {
          at
          actor
          action
          packageName
          version
          detail
        }
      }
    `,
    { since: query.since, until: query.until, limit: LIMIT },
  ).toPromise();
  if (!data?.registryAudit) {
    throw unreadable('registryAudit');
  }

  return {
    full: data.registryAudit.length >= LIMIT,
    changes: data.registryAudit.map((entry) => {
      const image = signedImage(entry.action, entry.detail);
      if (image) {
        return {
          at: entry.at,
          source: 'registry',
          app: owner(image.repository.split('/').slice(1).join('/'), query.apps),
          health: 'progressing',
          title: `Signed ${image.repository}`,
          detail: `${image.digest.replace('sha256:', '').slice(0, 12)} · ${entry.actor}`,
          href: '/registry/-/audit',
        };
      }

      const name = entry.packageName
        ? `${entry.packageName}${entry.version ? `@${entry.version}` : ''}`
        : '';
      return {
        at: entry.at,
        source: 'registry',
        app: null,
        health: 'progressing',
        title: `${words(entry.action)} ${name}`.trim(),
        detail: entry.actor,
        href: entry.packageName
          ? `/registry/${encodeURIComponent(entry.packageName)}`
          : '/registry/-/audit',
      };
    }),
  };
}

export const SOURCES: Source[] = [
  { id: 'deploys', label: 'Deploys', scope: 'tasks:task:read', load: deploys },
  { id: 'alerts', label: 'Alerts', scope: 'flux:app:read', load: alerts },
  { id: 'flags', label: 'Flags', scope: 'feature-flags:flag:read', load: flags },
  { id: 'waf', label: 'WAF', scope: 'waf:block:read', load: waf },
  { id: 'registry', label: 'Registry', scope: 'registry:audit:read', load: registry },
];

export const merge = (loaded: readonly Loaded[]): Change[] =>
  loaded
    .flatMap(({ changes }) => changes)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
