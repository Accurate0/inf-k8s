import { Fragment, Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Sparkline } from '@/components/Sparkline';
import { Card, Dot, Empty, External, Meter, Pill, Tag } from '@/components/ui';
import { ago, bytes, cores, shortRef } from '@/lib/format';
import { grafanaLogs, grafanaMetrics, registryImage } from '@/lib/links';
import { WAITING_TEXT, waitingHealth, workloadHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import type { WorkloadsTabHistoryQuery } from './__generated__/WorkloadsTabHistoryQuery.graphql';
import { ContainerRow, Events, RestartButton, type Workload } from './parts';

export function WorkloadsTab({ app }: { app: AppData }) {
  if (!app.workloads?.length) {
    return <Empty>This app runs no workloads.</Empty>;
  }
  return (
    <div className="space-y-4">
      {app.workloads.map((workload) => (
        <WorkloadCard
          key={`${workload.namespace}/${workload.kind}/${workload.name}`}
          appName={app.name}
          workload={workload}
        />
      ))}
    </div>
  );
}

type Usage = Record<
  'cpu' | 'cpuRequest' | 'cpuLimit' | 'memory' | 'memoryRequest' | 'memoryLimit',
  number | null
>;

const add = (a: number | null, b: number | null | undefined) => (b == null ? a : (a ?? 0) + b);

// a workload's sum hides which container sets what, so a sidecar's request can read as the app's
function perContainer(workload: Workload): (Usage & { name: string })[] {
  const byName = new Map<string, Usage>();
  for (const pod of workload.pods ?? []) {
    for (const container of pod.containers) {
      const sum = byName.get(container.name) ?? {
        cpu: null,
        cpuRequest: null,
        cpuLimit: null,
        memory: null,
        memoryRequest: null,
        memoryLimit: null,
      };
      const r = container.resources;
      byName.set(container.name, {
        cpu: add(sum.cpu, r?.cpu),
        cpuRequest: add(sum.cpuRequest, r?.cpuRequest),
        cpuLimit: add(sum.cpuLimit, r?.cpuLimit),
        memory: add(sum.memory, r?.memory),
        memoryRequest: add(sum.memoryRequest, r?.memoryRequest),
        memoryLimit: add(sum.memoryLimit, r?.memoryLimit),
      });
    }
  }
  return [...byName].map(([name, usage]) => ({ name, ...usage }));
}

function WorkloadCard({ appName, workload }: { appName: string; workload: Workload }) {
  const [events, setEvents] = useState(false);
  const r = workload.resources;
  const warnings = workload.events?.filter((e) => e.type === 'Warning').length ?? 0;

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Pill health={workloadHealth(workload)}>
            {workload.desired ? `${workload.ready}/${workload.desired}` : 'idle'}
          </Pill>
          <span className="text-xs font-normal text-muted">{workload.kind}</span>
          {workload.name}
          <span className="text-xs font-normal text-muted">in {workload.namespace}</span>
          {workload.waitingReason ? (
            <Tag className={WAITING_TEXT[waitingHealth(workload.waitingReason)]}>
              {workload.waitingReason}
            </Tag>
          ) : null}
        </span>
      }
      actions={
        <>
          <External href={grafanaLogs(workload.namespace, workload.name)} className="text-xs">
            Logs
          </External>
          <External href={grafanaMetrics(workload.namespace, workload.name)} className="text-xs">
            Metrics
          </External>
          <RestartButton workload={workload} />
        </>
      }
    >
      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_minmax(0,640px)]">
        <div className="min-w-0 space-y-4">
          <div className="space-y-1">
            {workload.images.map((image) => {
              const href = registryImage(image);
              return (
                <p key={image} className="truncate font-mono text-xs text-muted" title={image}>
                  {href ? <External href={href}>{shortRef(image)}</External> : shortRef(image)}
                </p>
              );
            })}
          </div>
          <ErrorBoundary fallback={() => null}>
            <Suspense fallback={<div className="h-14" />}>
              <UsageCharts appName={appName} workload={workload} />
            </Suspense>
          </ErrorBoundary>
        </div>
        {r ? (
          <div className="space-y-3">
            {perContainer(workload).length > 1 ? (
              <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {perContainer(workload).map((c) => (
                  <div key={c.name} className="space-y-2">
                    <Meter
                      label={c.name}
                      value={c.cpu}
                      request={c.cpuRequest}
                      limit={c.cpuLimit}
                      format={cores}
                    />
                    <Meter
                      value={c.memory}
                      request={c.memoryRequest}
                      limit={c.memoryLimit}
                      format={bytes}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <Meter value={r.cpu} request={r.cpuRequest} limit={r.cpuLimit} format={cores} />
                <Meter
                  value={r.memory}
                  request={r.memoryRequest}
                  limit={r.memoryLimit}
                  format={bytes}
                />
              </>
            )}
            {r.memoryPeak != null ? (
              <p className="text-xs text-muted">24h memory peak {bytes(r.memoryPeak)}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      {workload.pods?.length ? (
        <table className="w-full border-t border-line text-xs">
          <thead className="bg-subtle text-left text-muted">
            <tr>
              <th className="px-4 py-1.5 font-medium">Pod</th>
              <th className="px-4 py-1.5 font-medium">Node</th>
              <th className="px-4 py-1.5 font-medium">Started</th>
              <th className="px-4 py-1.5 font-medium">Containers</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {workload.pods.map((pod) => (
              <Fragment key={pod.name}>
                <tr className="align-top">
                  <td className="px-4 py-2">
                    <span
                      className="flex items-center gap-2 font-mono text-xs"
                      title={pod.phase ?? undefined}
                    >
                      <Dot
                        health={
                          pod.ready ? 'ready' : pod.phase === 'Pending' ? 'progressing' : 'degraded'
                        }
                      />
                      {pod.name}
                    </span>
                    {pod.ready && pod.phase === 'Running' ? null : (
                      <p className="mt-1 pl-4 text-xs text-muted">{pod.phase}</p>
                    )}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">{pod.node ?? '—'}</td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">{ago(pod.startedAt)}</td>
                  <td className="space-y-2 px-4 py-2">
                    {pod.containers.map((container) => (
                      <div key={container.name} className="flex items-center gap-2">
                        <ContainerRow
                          container={container}
                          showImage={!workload.images.includes(container.image)}
                        />
                      </div>
                    ))}
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      ) : null}

      <div className="border-t border-line">
        <button
          onClick={() => setEvents((e) => !e)}
          className="w-full px-4 py-2 text-left text-xs text-muted hover:text-fg"
        >
          {events ? 'Hide' : 'Show'} events ({workload.events?.length ?? 0}
          {warnings ? `, ${warnings} warnings` : ''})
        </button>
        {events ? <Events events={workload.events} /> : null}
      </div>
    </Card>
  );
}

// every card asks the same query, which relay sends once
function UsageCharts({ appName, workload }: { appName: string; workload: Workload }) {
  const data = useLazyLoadQuery<WorkloadsTabHistoryQuery>(
    graphql`
      query WorkloadsTabHistoryQuery($name: String!) {
        fluxApp(name: $name) {
          workloads {
            kind
            name
            namespace
            usageHistory(hours: 24) {
              cpu {
                at
                value
              }
              memory {
                at
                value
              }
            }
          }
        }
      }
    `,
    { name: appName },
    { fetchPolicy: 'store-or-network' },
  );

  const history = data.fluxApp?.workloads?.find(
    (w) =>
      w.kind === workload.kind && w.name === workload.name && w.namespace === workload.namespace,
  )?.usageHistory;
  if (!history) {
    return null;
  }

  return (
    <div className="grid max-w-3xl gap-x-6 gap-y-2 sm:grid-cols-2">
      <Sparkline points={history.cpu} label="CPU, 24h" format={(n) => cores(n)} />
      <Sparkline points={history.memory} label="Memory, 24h" format={(n) => bytes(n)} />
    </div>
  );
}
