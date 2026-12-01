import { ScrollText } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Link } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button, Card, Empty, External, Meter, Pill, Spinner, Tag } from '@/components/ui';
import { ago, bytes, cores, shortRef } from '@/lib/format';
import { grafanaLogs, grafanaMetrics, registryRepository } from '@/lib/links';
import { workloadHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import { ContainerRow, Events, LogTail, RestartButton, type Workload } from './parts';

export function WorkloadsTab({ app }: { app: AppData }) {
  if (!app.workloads?.length) {
    return <Empty>This app runs no workloads.</Empty>;
  }
  return (
    <div className="space-y-4">
      {app.workloads.map((workload) => (
        <WorkloadCard
          key={`${workload.namespace}/${workload.kind}/${workload.name}`}
          app={app}
          workload={workload}
        />
      ))}
    </div>
  );
}

function WorkloadCard({ app, workload }: { app: AppData; workload: Workload }) {
  const [tail, setTail] = useState<{ pod: string; container: string } | null>(null);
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
          {workload.waitingReason ? <Tag className="text-bad">{workload.waitingReason}</Tag> : null}
        </span>
      }
      actions={
        <>
          <Link
            to={`/apps/${app.name}/logs?workload=${encodeURIComponent(workload.name)}`}
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            <ScrollText className="size-3.5" />
            Logs
          </Link>
          <External href={grafanaLogs(workload.namespace, workload.name)} className="text-xs">
            Loki
          </External>
          <External href={grafanaMetrics(workload.namespace, workload.name)} className="text-xs">
            Metrics
          </External>
          <RestartButton workload={workload} />
        </>
      }
    >
      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-1">
          {workload.images.map((image) => {
            const href = registryRepository(image.split(/[:@]/)[0] ?? image);
            return (
              <p key={image} className="truncate font-mono text-xs text-muted" title={image}>
                {href ? <External href={href}>{shortRef(image)}</External> : shortRef(image)}
              </p>
            );
          })}
        </div>
        {r ? (
          <div className="space-y-3">
            <Meter value={r.cpu} request={r.cpuRequest} limit={r.cpuLimit} format={cores} />
            <Meter
              value={r.memory}
              request={r.memoryRequest}
              limit={r.memoryLimit}
              format={bytes}
            />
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
              <tr key={pod.name} className="align-top">
                <td className="px-4 py-2">
                  <Pill
                    health={
                      pod.ready ? 'ready' : pod.phase === 'Pending' ? 'progressing' : 'degraded'
                    }
                  >
                    {pod.name}
                  </Pill>
                  <p className="mt-1 text-muted">{pod.phase}</p>
                </td>
                <td className="px-4 py-2 whitespace-nowrap text-muted">{pod.node ?? '—'}</td>
                <td className="px-4 py-2 whitespace-nowrap text-muted">{ago(pod.startedAt)}</td>
                <td className="space-y-2 px-4 py-2">
                  {pod.containers.map((container) => (
                    <div key={container.name} className="flex items-center gap-2">
                      <ContainerRow container={container} />
                      <Button
                        variant="ghost"
                        className="h-6 px-1.5 text-xs"
                        onClick={() =>
                          setTail(
                            tail?.pod === pod.name && tail.container === container.name
                              ? null
                              : { pod: pod.name, container: container.name },
                          )
                        }
                      >
                        tail
                      </Button>
                    </div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {tail ? (
        <div className="border-t border-line p-4">
          <p className="mb-2 text-xs text-muted">
            {tail.pod} / {tail.container}
          </p>
          <ErrorBoundary key={`${tail.pod}/${tail.container}`}>
            <Suspense fallback={<Spinner label="Fetching log…" />}>
              <LogTail app={app.name} pod={tail.pod} container={tail.container} />
            </Suspense>
          </ErrorBoundary>
        </div>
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
