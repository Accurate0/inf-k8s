import { X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Link } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button, External, Field, Meter, Pill, Spinner } from '@/components/ui';
import { ago, bytes, cores } from '@/lib/format';
import {
  fluxHelmRelease,
  fluxKustomization,
  grafanaLogs,
  openbaoSecret,
  secretPaths,
} from '@/lib/links';
import { appHealth, inProgress, workloadHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import { ContainerRow, Events, Json, LogTail, RestartButton } from './parts';

export type Selected =
  | { kind: 'app' }
  | { kind: 'resource'; index: number }
  | { kind: 'release'; name: string }
  | { kind: 'workload'; namespace: string; name: string }
  | { kind: 'pod'; namespace: string; workload: string; name: string };

export function NodeDrawer({
  app,
  selected,
  onClose,
}: {
  app: AppData;
  selected: Selected;
  onClose: () => void;
}) {
  return (
    <aside className="sticky top-4 max-h-[calc(100vh-2rem)] w-[460px] shrink-0 overflow-auto rounded-lg border border-line bg-panel">
      <div className="flex justify-end p-2">
        <button onClick={onClose} className="rounded p-1 text-muted hover:bg-subtle hover:text-fg">
          <X className="size-4" />
        </button>
      </div>
      <div className="space-y-4 px-4 pb-4">
        <Body app={app} selected={selected} />
      </div>
    </aside>
  );
}

// app.yaml's namespace isn't in the graph; the app's workloads run in it, or it's named after the app
const appNamespace = (app: AppData) => app.workloads?.[0]?.namespace ?? app.name;

const Title = ({ kind, name }: { kind: string; name: string }) => (
  <div>
    <p className="text-xs text-muted">{kind}</p>
    <h3 className="text-base font-semibold break-all">{name}</h3>
  </div>
);

function Body({ app, selected }: { app: AppData; selected: Selected }) {
  const [log, setLog] = useState<string | null>(null);

  switch (selected.kind) {
    case 'app':
      return (
        <>
          <Title kind="Application" name={app.name} />
          <Pill health={appHealth(app)} />
          <dl className="grid grid-cols-2 gap-3">
            <Field label="Revision">{app.revision ?? '—'}</Field>
            <Field label="Deployed">{ago(app.lastDeployedAt)}</Field>
            <Field label="Source">{app.source?.path ?? 'hand-written'}</Field>
            <Field label="Suspended">{app.suspended ? 'yes' : 'no'}</Field>
          </dl>
          {app.message ? (
            <p
              className={`font-mono text-xs ${inProgress(app.message) ? 'text-warn' : 'text-bad'}`}
            >
              {app.message}
            </p>
          ) : null}
          <External href={fluxKustomization(app.name)}>Open in Flux</External>
        </>
      );

    case 'resource': {
      const resource = app.source?.resources[selected.index];
      if (!resource) {
        return null;
      }
      return (
        <>
          <Title kind={`app.yaml ${resource.type}`} name={resource.name} />
          {resource.type === 'route'
            ? app.source?.routes
                .filter((r) => r.name === resource.name)
                .flatMap((r) => r.hosts)
                .map((host) => (
                  <External key={host} href={`https://${host}`} className="mr-3">
                    {host}
                  </External>
                ))
            : null}
          {resource.type === 'secret' ? (
            <div className="space-y-1">
              {secretPaths(appNamespace(app), resource).map(({ label, path }) => (
                <External
                  key={path}
                  href={openbaoSecret(path)}
                  className="flex w-fit font-mono text-xs"
                >
                  OpenBao {label}
                </External>
              ))}
            </div>
          ) : null}
          <Json value={resource.spec} />
          <Link to={`/apps/${app.name}/spec`} className="text-xs text-accent hover:underline">
            Show in app.yaml
          </Link>
        </>
      );
    }

    case 'release': {
      const release = app.helmReleases.find((r) => r.name === selected.name);
      if (!release) {
        return null;
      }
      return (
        <>
          <Title kind="HelmRelease" name={release.name} />
          <Pill
            health={
              release.ready ? 'ready' : inProgress(release.message) ? 'progressing' : 'degraded'
            }
          />
          <dl className="grid grid-cols-2 gap-3">
            <Field label="Chart version">{release.chartVersion ?? '—'}</Field>
            <Field label="Deployed">{ago(release.lastDeployedAt)}</Field>
          </dl>
          {release.message ? (
            <p className="font-mono text-xs break-words text-muted">{release.message}</p>
          ) : null}
          <External href={fluxHelmRelease(release.name)}>Open in Flux</External>
        </>
      );
    }

    case 'workload': {
      const workload = app.workloads?.find(
        (w) => w.namespace === selected.namespace && w.name === selected.name,
      );
      if (!workload) {
        return null;
      }
      const r = workload.resources;
      return (
        <>
          <Title kind={workload.kind} name={`${workload.namespace}/${workload.name}`} />
          <div className="flex items-center gap-2">
            <Pill health={workloadHealth(workload)}>
              {workload.desired ? `${workload.ready}/${workload.desired} ready` : 'idle'}
            </Pill>
            <RestartButton workload={workload} />
            <External href={grafanaLogs(workload.namespace, workload.name)}>Grafana logs</External>
          </div>
          {r ? (
            <div className="grid grid-cols-2 gap-4">
              <Meter value={r.cpu} request={r.cpuRequest} limit={r.cpuLimit} format={cores} />
              <Meter
                value={r.memory}
                request={r.memoryRequest}
                limit={r.memoryLimit}
                format={bytes}
              />
            </div>
          ) : null}
          <div className="space-y-1">
            {workload.images.map((image) => (
              <p key={image} className="font-mono text-xs break-all text-muted">
                {image}
              </p>
            ))}
          </div>
          <div className="-mx-4 border-t border-line">
            <p className="px-4 pt-3 text-xs font-medium text-muted">Events</p>
            <Events events={workload.events} />
          </div>
        </>
      );
    }

    case 'pod': {
      const pod = app.workloads
        ?.find((w) => w.namespace === selected.namespace && w.name === selected.workload)
        ?.pods?.find((p) => p.name === selected.name);
      if (!pod) {
        return <p className="text-muted">This pod is gone.</p>;
      }
      return (
        <>
          <Title kind="Pod" name={pod.name} />
          <dl className="grid grid-cols-3 gap-3">
            <Field label="Phase">{pod.phase ?? '—'}</Field>
            <Field label="Node">{pod.node ?? '—'}</Field>
            <Field label="Started">{ago(pod.startedAt)}</Field>
          </dl>
          <div className="space-y-2">
            {pod.containers.map((container) => (
              <div key={container.name} className="space-y-1.5">
                <ContainerRow container={container} />
                <Button
                  variant="ghost"
                  className="h-6 px-1.5 text-xs"
                  onClick={() => setLog(log === container.name ? null : container.name)}
                >
                  {log === container.name ? 'Hide log' : 'Show log'}
                </Button>
              </div>
            ))}
          </div>
          {log ? (
            <ErrorBoundary key={log}>
              <Suspense fallback={<Spinner label="Fetching log…" />}>
                <LogTail app={app.name} pod={pod.name} container={log} />
              </Suspense>
            </ErrorBoundary>
          ) : null}
        </>
      );
    }
  }
}
