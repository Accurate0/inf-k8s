import { ChevronDown, Pause, Play, RefreshCw } from 'lucide-react';
import { Suspense, useMemo, useState } from 'react';
import { graphql, useFragment, useLazyLoadQuery, useSubscription } from 'react-relay';
import { Link, Navigate, NavLink, useParams } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Action } from '@/components/Action';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Empty, External, Pill, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import {
  fluxKustomization,
  forgejoCommit,
  forgejoDir,
  grafanaLogs,
  grafanaMetrics,
  openbaoSecret,
  registryRepository,
  secretPaths,
} from '@/lib/links';
import { appHealth } from '@/lib/status';
import { DeploymentTab } from './app/DeploymentTab';
import { HistoryTab } from './app/HistoryTab';
import { AlertsTab } from './app/AlertsTab';
import { LogsTab } from './app/LogsTab';
import { PullsTab } from './app/PullsTab';
import { SecretsTab } from './app/SecretsTab';
import { SpecTab } from './app/SpecTab';
import { TreeTab } from './app/TreeTab';
import { WorkloadsTab } from './app/WorkloadsTab';
import { AppStorage } from './infra/StoragePage';
import type { AppPage_app$data, AppPage_app$key } from './__generated__/AppPage_app.graphql';
import type {
  AppPage_delivery$data,
  AppPage_delivery$key,
} from './__generated__/AppPage_delivery.graphql';
import type { AppPageQuery } from './__generated__/AppPageQuery.graphql';
import type { AppPageReconcileMutation } from './__generated__/AppPageReconcileMutation.graphql';
import type { AppPageResumeMutation } from './__generated__/AppPageResumeMutation.graphql';
import type { AppPageSubscription } from './__generated__/AppPageSubscription.graphql';
import type { AppPageSuspendMutation } from './__generated__/AppPageSuspendMutation.graphql';

export type AppData = AppPage_app$data;
export type AppDelivery = AppPage_delivery$data;
export type AppDeliveryKey = AppPage_delivery$key;

// the query and the live subscription select the same fields, so every push updates the page
const appFragment = graphql`
  fragment AppPage_app on FluxApp {
    id
    name
    ready
    reconciling
    message
    suspended
    revision
    lastDeployedAt
    helmReleases {
      name
      ready
      reconciling
      message
      chartVersion
      lastDeployedAt
    }
    workloads {
      kind
      name
      namespace
      ready
      desired
      images
      restarts
      waitingReason
      resources {
        cpu
        cpuRequest
        cpuLimit
        memory
        memoryPeak
        memoryRequest
        memoryLimit
      }
      pods {
        name
        phase
        node
        ready
        restarts
        startedAt
        containers {
          name
          image
          imageDigest
          ready
          restarts
          waitingReason
          lastTermination {
            reason
            exitCode
            finishedAt
          }
          resources {
            cpu
            cpuRequest
            cpuLimit
            memory
            memoryRequest
            memoryLimit
          }
        }
      }
      events(limit: 20) {
        type
        reason
        message
        count
        object
        lastSeenAt
      }
    }
    source {
      path
      revision
      url
      yaml
      repository
      resources {
        name
        type
        spec
      }
      routes {
        name
        gateway
        hosts
      }
    }
  }
`;

// forgejo runs, registry signatures and main's app.yaml are slow; the query defers them
const deliveryFragment = graphql`
  fragment AppPage_delivery on FluxApp {
    images {
      repository
      desiredTag
      selectedTag
      lastScanAt
      runningTags
      stage
      blocker
      commit {
        sha
        title
        author
        committedAt
        url
      }
      runningImages {
        id
        digest
        signedBy
        signedAt
        attested
        source {
          sha
          commit {
            url
          }
          workflowRun {
            number
            url
          }
        }
      }
      latestBuild {
        id
        number
        sha
        status
        title
        workflow
        startedAt
        stoppedAt
        url
        jobs {
          id
          name
          status
          url
        }
      }
    }
    source {
      changedOnMain
    }
  }
`;

const reconcile = graphql`
  mutation AppPageReconcileMutation($name: String!) {
    fluxReconcile(name: $name) {
      id
      ready
      reconciling
      message
    }
  }
`;

const suspend = graphql`
  mutation AppPageSuspendMutation($name: String!) {
    fluxSuspend(name: $name) {
      id
      suspended
    }
  }
`;

const resume = graphql`
  mutation AppPageResumeMutation($name: String!) {
    fluxResume(name: $name) {
      id
      suspended
    }
  }
`;

const TABS = [
  { id: 'tree', label: 'Tree' },
  { id: 'deployment', label: 'Deployment' },
  { id: 'workloads', label: 'Workloads' },
  { id: 'logs', label: 'Logs' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'storage', label: 'Storage' },
  { id: 'secrets', label: 'Secrets' },
  { id: 'pulls', label: 'Pull requests' },
  { id: 'spec', label: 'app.yaml' },
  { id: 'history', label: 'History' },
] as const;

export function AppPage() {
  const { name = '', tab = 'tree' } = useParams();
  const known = TABS.some((t) => t.id === tab);
  const data = useLazyLoadQuery<AppPageQuery>(
    graphql`
      query AppPageQuery($name: String!) {
        fluxApp(name: $name) {
          ...AppPage_app
          ...AppPage_delivery @defer
        }
      }
    `,
    { name },
    { fetchPolicy: 'store-and-network' },
  );

  const config = useMemo<GraphQLSubscriptionConfig<AppPageSubscription>>(
    () => ({
      subscription: graphql`
        subscription AppPageSubscription($name: String!) {
          fluxAppUpdates(name: $name) {
            ...AppPage_app
            ...AppPage_delivery
          }
        }
      `,
      variables: { name },
    }),
    [name],
  );
  useSubscription(config);

  if (!data.fluxApp) {
    return (
      <Empty>
        No app named <span className="font-mono">{name}</span>.{' '}
        <Link to="/" className="text-accent">
          Back to applications
        </Link>
      </Empty>
    );
  }
  if (!known) {
    return <Navigate to={`/apps/${name}`} replace />;
  }
  return <AppView appRef={data.fluxApp} deliveryRef={data.fluxApp} tab={tab} />;
}

// hand-written components have no app.yaml, and flux reports their revision as the artifact digest
function AppView({
  appRef,
  deliveryRef,
  tab,
}: {
  appRef: AppPage_app$key;
  deliveryRef: AppDeliveryKey;
  tab: string;
}) {
  const app = useFragment(appFragment, appRef);
  const health = appHealth(app);
  const sha = app.source?.revision ?? app.revision?.split(':').pop();
  const tabs = TABS.filter((t) => t.id !== 'spec' || app.source);

  if (!tabs.some((t) => t.id === tab)) {
    return <Navigate to={`/apps/${app.name}`} replace />;
  }

  return (
    <div>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1600px] px-6 pt-5">
          <nav className="text-xs text-muted">
            <Link to="/" className="hover:text-fg">
              Applications
            </Link>{' '}
            / <span className="text-fg">{app.name}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight">{app.name}</h1>
            <Suspense fallback={<Pill health={health} />}>
              <DeliveryStatus app={app} deliveryRef={deliveryRef} />
            </Suspense>
            <div className="ml-auto flex items-center gap-2">
              <Links app={app} deliveryRef={deliveryRef} />
              {app.suspended ? (
                <Action<AppPageResumeMutation>
                  mutation={resume}
                  variables={{ name: app.name }}
                  scope="flux:app:write"
                  done={`Resumed ${app.name}`}
                >
                  <Play className="size-4" />
                  Resume
                </Action>
              ) : (
                <Action<AppPageSuspendMutation>
                  mutation={suspend}
                  variables={{ name: app.name }}
                  scope="flux:app:write"
                  done={`Suspended ${app.name}`}
                  confirm={`Suspend ${app.name}? Flux stops applying it until it's resumed.`}
                >
                  <Pause className="size-4" />
                  Suspend
                </Action>
              )}
              <Action<AppPageReconcileMutation>
                mutation={reconcile}
                variables={{ name: app.name }}
                scope="flux:app:write"
                variant="primary"
                done="Requested Flux reconcile"
              >
                <RefreshCw className="size-4" />
                Sync
              </Action>
            </div>
          </div>
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-xs">
            <Meta label="Source">
              {app.source ? (
                <External href={app.source.url}>{app.source.path}</External>
              ) : (
                'hand-written under kubernetes/'
              )}
            </Meta>
            <Meta label="Revision">
              {sha && /^[0-9a-f]{7,40}$/.test(sha) ? (
                <External href={forgejoCommit(sha)} className="font-mono">
                  {shortSha(sha)}
                </External>
              ) : (
                <span className="font-mono" title={app.revision ?? undefined}>
                  {shortDigest(app.revision)}
                </span>
              )}
            </Meta>
            <Meta label="Last deployed">
              <span title={absolute(app.lastDeployedAt)}>{ago(app.lastDeployedAt)}</span>
            </Meta>
            {app.source?.routes.flatMap((route) =>
              route.hosts.map((host) => (
                <Meta key={`${route.gateway}/${host}`} label={route.gateway}>
                  <External href={`https://${host}`}>{host}</External>
                </Meta>
              )),
            )}
          </dl>
          {app.message && health !== 'ready' ? (
            <p
              className={cn(
                'mt-3 rounded-md px-3 py-2 font-mono text-xs',
                health === 'progressing' ? 'bg-warn/8 text-warn' : 'bg-bad/8 text-bad',
              )}
            >
              {app.message}
            </p>
          ) : null}
          <nav className="mt-4 -mb-px flex gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.id}
                to={`/apps/${app.name}${t.id === 'tree' ? '' : `/${t.id}`}`}
                end
                className={cn(
                  'border-b-2 px-3 py-2 text-sm',
                  tab === t.id
                    ? 'border-accent font-medium text-fg'
                    : 'border-transparent text-muted hover:text-fg',
                )}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'tree' && <TreeTab app={app} />}
            {tab === 'deployment' && <DeploymentTab app={app} delivery={deliveryRef} />}
            {tab === 'workloads' && <WorkloadsTab app={app} />}
            {tab === 'logs' && <LogsTab app={app} />}
            {tab === 'alerts' && <AlertsTab app={app} />}
            {tab === 'storage' && <AppStorage name={app.name} />}
            {tab === 'secrets' && <SecretsTab app={app} />}
            {tab === 'pulls' && <PullsTab app={app} />}
            {tab === 'spec' && <SpecTab app={app} delivery={deliveryRef} />}
            {tab === 'history' && <HistoryTab app={app} />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

const shortDigest = (revision: string | null | undefined) => {
  if (!revision) {
    return '—';
  }

  const [ref, digest] = revision.split('@');
  return digest ? `${ref}@${shortSha(digest.split(':').pop())}` : revision;
};

const Meta = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-muted">{label}</dt>
    <dd className="mt-0.5">{children}</dd>
  </div>
);

// health counts images still on their way out, and those wait on the deferred part
function DeliveryStatus({ app, deliveryRef }: { app: AppData; deliveryRef: AppDeliveryKey }) {
  const delivery = useFragment(deliveryFragment, deliveryRef);
  return (
    <>
      <Pill health={appHealth({ ...app, images: delivery.images })} />
      {delivery.source?.changedOnMain ? (
        <Tag className="text-warn">app.yaml changed on main since this was applied</Tag>
      ) : null}
    </>
  );
}

function Links({ app, deliveryRef }: { app: AppData; deliveryRef: AppDeliveryKey }) {
  const [open, setOpen] = useState(false);
  const namespace = app.workloads?.[0]?.namespace;
  const links: { label: string; href: string }[] = [
    ...(app.source ? [{ label: 'app.yaml in Forgejo', href: app.source.url }] : []),
    ...(app.source
      ? [{ label: 'App directory', href: forgejoDir(app.source.path.replace(/\/app\.yaml$/, '')) }]
      : []),
    ...(app.source?.repository
      ? [{ label: 'Source repository', href: app.source.repository }]
      : []),
    { label: 'Kustomization in Flux', href: fluxKustomization(app.name) },
    ...(app.source?.resources ?? [])
      .filter((resource) => resource.type === 'secret')
      .flatMap((resource) =>
        secretPaths(namespace ?? app.name, resource).map(({ label, path }) => ({
          label: `OpenBao ${label}`,
          href: openbaoSecret(path),
        })),
      ),
    ...(namespace
      ? [
          { label: 'Logs', href: grafanaLogs(namespace) },
          { label: 'Metrics', href: grafanaMetrics(namespace) },
        ]
      : []),
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-panel px-3 text-sm font-medium hover:bg-subtle"
      >
        Links
        <ChevronDown className="size-4" />
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-line bg-panel py-1 shadow-lg">
          <LinkItems links={links} />
          <Suspense fallback={null}>
            <ImageLinks deliveryRef={deliveryRef} />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}

function ImageLinks({ deliveryRef }: { deliveryRef: AppDeliveryKey }) {
  const { images } = useFragment(deliveryFragment, deliveryRef);
  const links = [
    ...images.flatMap((image) => {
      const href = registryRepository(image.repository);
      return href ? [{ label: `Registry: ${image.repository.split('/').pop()}`, href }] : [];
    }),
    ...images.flatMap((image) =>
      image.latestBuild ? [{ label: 'Latest build', href: image.latestBuild.url }] : [],
    ),
  ];
  return <LinkItems links={links} />;
}

const LinkItems = ({ links }: { links: { label: string; href: string }[] }) =>
  [...new Map(links.map((l) => [l.href, l])).values()].map((link) => (
    <a
      key={link.href}
      href={link.href}
      target="_blank"
      rel="noreferrer"
      className="block truncate px-3 py-1.5 hover:bg-subtle"
    >
      {link.label}
    </a>
  ));
