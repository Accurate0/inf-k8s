import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Action } from '@/components/Action';
import { Tail } from '@/components/Tail';
import { Button, Dot, Empty, Tag } from '@/components/ui';
import { WAITING_TEXT, waitingHealth } from '@/lib/status';
import { cn } from '@/lib/cn';
import { ago, bytes, cores, shortRef } from '@/lib/format';
import type { AppData } from '../AppPage';
import type { partsLogTailQuery } from './__generated__/partsLogTailQuery.graphql';
import type { partsRestartMutation } from './__generated__/partsRestartMutation.graphql';

export type Workload = NonNullable<AppData['workloads']>[number];
export type Pod = NonNullable<Workload['pods']>[number];
export type Container = Pod['containers'][number];

const restart = graphql`
  mutation partsRestartMutation($namespace: String!, $kind: String!, $name: String!) {
    kubernetesRestart(namespace: $namespace, kind: $kind, name: $name) {
      name
      ready
      desired
    }
  }
`;

const RESTARTABLE = new Set(['Deployment', 'StatefulSet', 'DaemonSet']);

export const RestartButton = ({ workload }: { workload: Workload }) =>
  RESTARTABLE.has(workload.kind) ? (
    <Action<partsRestartMutation>
      mutation={restart}
      variables={{ namespace: workload.namespace, kind: workload.kind, name: workload.name }}
      scope="kubernetes:workload:write"
      done={`Restarting ${workload.kind.toLowerCase()}/${workload.name}`}
      confirm={`Roll every pod of ${workload.kind.toLowerCase()}/${workload.name}?`}
    >
      <RotateCcw className="size-4" />
      Restart
    </Action>
  ) : null;

export function Events({ events }: { events: Workload['events'] }) {
  if (!events?.length) {
    return <Empty>No recent events.</Empty>;
  }
  return (
    <ul className="divide-y divide-line">
      {events.map((event, i) => (
        <li key={i} className="flex gap-3 px-4 py-2 text-xs">
          <span
            className={cn(
              'mt-1 size-1.5 shrink-0 rounded-full',
              event.type === 'Warning' ? 'bg-warn' : 'bg-idle',
            )}
          />
          <div className="min-w-0 flex-1">
            <p>
              <span className="font-medium">{event.reason}</span>{' '}
              <span className="font-mono text-muted">{event.object}</span>
              {event.count > 1 ? <span className="text-muted"> ×{event.count}</span> : null}
            </p>
            <p className="mt-0.5 break-words text-muted">{event.message}</p>
          </div>
          <span className="shrink-0 text-muted">{ago(event.lastSeenAt)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContainerRow({
  container,
  showImage = true,
}: {
  container: Container;
  showImage?: boolean;
}) {
  const r = container.resources;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <span className="flex items-center gap-2 font-mono">
        <Dot
          health={
            container.ready
              ? 'ready'
              : container.waitingReason
                ? waitingHealth(container.waitingReason)
                : 'progressing'
          }
        />
        {container.name}
      </span>
      {showImage ? (
        <span className="font-mono text-muted" title={container.image}>
          {shortRef(container.image)}
        </span>
      ) : null}
      {container.restarts ? <Tag>{container.restarts} restarts</Tag> : null}
      {container.waitingReason ? (
        <Tag className={WAITING_TEXT[waitingHealth(container.waitingReason)]}>
          {container.waitingReason}
        </Tag>
      ) : null}
      {container.lastTermination?.reason ? (
        <Tag className="text-warn">
          last exit {container.lastTermination.reason} ({container.lastTermination.exitCode}){' '}
          {ago(container.lastTermination.finishedAt)}
        </Tag>
      ) : null}
      {r ? (
        <span className="text-muted">
          cpu {cores(r.cpu)} · mem {bytes(r.memory)}
          {r.memoryLimit ? ` / ${bytes(r.memoryLimit)}` : ''}
        </span>
      ) : null}
    </div>
  );
}

// tails come from the api server, so they include a crashed run's last words with `previous`
export function LogTail({ app, pod, container }: { app: string; pod: string; container: string }) {
  const [previous, setPrevious] = useState(false);
  const [fetchKey, setFetchKey] = useState(0);
  const data = useLazyLoadQuery<partsLogTailQuery>(
    graphql`
      query partsLogTailQuery($name: String!, $previous: Boolean!) {
        fluxApp(name: $name) {
          workloads {
            pods {
              name
              containers {
                name
                logTail(lines: 200, previous: $previous)
              }
            }
          }
        }
      }
    `,
    { name: app, previous },
    { fetchKey, fetchPolicy: 'store-and-network' },
  );
  const tail = data.fluxApp?.workloads
    ?.flatMap((w) => w.pods ?? [])
    .find((p) => p.name === pod)
    ?.containers.find((c) => c.name === container)?.logTail;

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Button variant={previous ? 'default' : 'primary'} onClick={() => setPrevious(false)}>
          Current
        </Button>
        <Button variant={previous ? 'primary' : 'default'} onClick={() => setPrevious(true)}>
          Previous run
        </Button>
        <Button variant="ghost" onClick={() => setFetchKey((k) => k + 1)}>
          Refresh
        </Button>
      </div>
      <Tail text={tail} />
    </div>
  );
}

export const Json = ({ value }: { value: unknown }) => (
  <pre className="overflow-auto rounded-md bg-subtle p-3 font-mono text-[11px] leading-relaxed">
    {JSON.stringify(value, null, 2)}
  </pre>
);
