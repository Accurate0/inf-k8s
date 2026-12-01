import { Ban, Check, RotateCw, ShieldCheck } from 'lucide-react';
import { Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Action } from '@/components/Action';
import { Ansi } from '@/components/Ansi';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button, Card, Empty, External, Field, Pill, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import { forgejoActions, registryRepository } from '@/lib/links';
import { runHealth, STAGE_LABEL, STAGES, stageHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import type { DeliveryTabCancelMutation } from './__generated__/DeliveryTabCancelMutation.graphql';
import type { DeliveryTabJobLogQuery } from './__generated__/DeliveryTabJobLogQuery.graphql';
import type { DeliveryTabRegistryQuery } from './__generated__/DeliveryTabRegistryQuery.graphql';
import type { DeliveryTabRerunMutation } from './__generated__/DeliveryTabRerunMutation.graphql';

type Image = AppData['images'][number];

const rerun = graphql`
  mutation DeliveryTabRerunMutation($id: ID!) {
    forgejoRerun(id: $id) {
      id
      status
    }
  }
`;

const cancel = graphql`
  mutation DeliveryTabCancelMutation($id: ID!) {
    forgejoCancel(id: $id) {
      id
      status
    }
  }
`;

export function DeliveryTab({ app }: { app: AppData }) {
  if (!app.images.length) {
    return <Empty>This app deploys no images.</Empty>;
  }
  return (
    <div className="space-y-4">
      {app.images.map((image) => (
        <ImageCard key={image.repository} image={image} />
      ))}
      <ErrorBoundary
        fallback={(error) => (
          <p className="text-xs text-muted">Registry provenance unavailable: {error.message}</p>
        )}
      >
        <Suspense fallback={<Spinner label="Loading registry provenance…" />}>
          <Registry name={app.name} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

function Pipeline({ stage }: { stage: string | null | undefined }) {
  const failedAt =
    stage === 'BUILD_FAILED' ? 0 : stage === 'DEGRADED' ? STAGES.indexOf('ROLLING_OUT') : -1;
  const reached =
    failedAt >= 0 ? failedAt : stage ? STAGES.indexOf(stage as (typeof STAGES)[number]) : -1;

  return (
    <ol className="flex items-center">
      {STAGES.map((s, i) => {
        const done = i < reached || (i === reached && s === 'LIVE');
        const current = i === reached && s !== 'LIVE';
        const failed = i === failedAt;
        return (
          <li key={s} className="flex items-center">
            {i > 0 ? (
              <span className={cn('h-0.5 w-8', i <= reached ? 'bg-accent' : 'bg-line')} />
            ) : null}
            <span className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full border-2 text-[10px]',
                  failed && 'border-bad bg-bad text-white',
                  !failed && done && 'border-ok bg-ok text-white',
                  !failed && current && 'animate-pulse border-warn bg-warn/15',
                  !failed && !done && !current && 'border-line',
                )}
              >
                {failed ? '!' : done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn('text-[11px]', current || failed ? 'font-medium' : 'text-muted')}>
                {failed ? STAGE_LABEL[stage ?? ''] : STAGE_LABEL[s]}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ImageCard({ image }: { image: Image }) {
  const [log, setLog] = useState<string | null>(null);
  const build = image.latestBuild;
  const registry = registryRepository(image.repository);
  const finished = build && ['success', 'failure', 'cancelled', 'skipped'].includes(build.status);

  return (
    <Card
      title={
        <span className="flex items-center gap-2 font-mono">
          {registry ? <External href={registry}>{image.repository}</External> : image.repository}
        </span>
      }
      actions={
        <Pill health={stageHealth(image.stage)}>{STAGE_LABEL[image.stage ?? ''] ?? 'Unknown'}</Pill>
      }
    >
      <div className="space-y-4 p-4">
        {image.stage ? <Pipeline stage={image.stage} /> : null}
        {image.blocker ? (
          <p className="rounded-md bg-warn/10 px-3 py-2 text-xs text-warn">{image.blocker}</p>
        ) : null}

        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Field label="In git (desired)">
            <span className="font-mono text-xs">{image.desiredTag ?? '—'}</span>
          </Field>
          <Field label="Selected by ImagePolicy">
            <span className="font-mono text-xs">{image.selectedTag ?? '—'}</span>
          </Field>
          <Field label="Running">
            <span className="font-mono text-xs">{image.runningTags?.join(', ') || '—'}</span>
          </Field>
          <Field label="Last scan">
            <span title={absolute(image.lastScanAt)}>{ago(image.lastScanAt)}</span>
          </Field>
        </dl>

        {image.commit ? (
          <div className="rounded-md border border-line px-3 py-2">
            <p className="text-xs text-muted">Built from</p>
            <p className="mt-0.5">
              <External href={image.commit.url} className="font-mono">
                {shortSha(image.commit.sha)}
              </External>{' '}
              {image.commit.title}
            </p>
            <p className="text-xs text-muted">
              {image.commit.author} · {ago(image.commit.committedAt)}
            </p>
          </div>
        ) : null}

        {build ? (
          <div className="rounded-md border border-line">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2">
              <Pill health={runHealth(build.status)}>{build.status}</Pill>
              <External href={build.url}>
                {build.workflow} #{build.number}
              </External>
              <span className="truncate text-xs text-muted">{build.title}</span>
              <span className="text-xs text-muted">{ago(build.stoppedAt ?? build.startedAt)}</span>
              <span className="ml-auto flex gap-2">
                <External href={forgejoActions(build.workflow)} className="text-xs">
                  All runs
                </External>
                {finished ? (
                  <Action<DeliveryTabRerunMutation>
                    mutation={rerun}
                    variables={{ id: build.id }}
                    scope="forgejo:run:write"
                    done={`Rerunning #${build.number}`}
                  >
                    <RotateCw className="size-4" />
                    Rerun
                  </Action>
                ) : (
                  <Action<DeliveryTabCancelMutation>
                    mutation={cancel}
                    variables={{ id: build.id }}
                    scope="forgejo:run:write"
                    variant="danger"
                    done={`Cancelled #${build.number}`}
                    confirm={`Cancel run #${build.number}?`}
                  >
                    <Ban className="size-4" />
                    Cancel
                  </Action>
                )}
              </span>
            </div>
            <ul className="divide-y divide-line">
              {build.jobs?.map((job) => (
                <li key={job.id} className="px-3 py-1.5">
                  <div className="flex items-center gap-3 text-xs">
                    <Pill health={runHealth(job.status)}>{job.name}</Pill>
                    <External href={job.url}>job</External>
                    <Button
                      variant="ghost"
                      className="h-6 px-1.5 text-xs"
                      onClick={() => setLog(log === job.id ? null : job.id)}
                    >
                      {log === job.id ? 'hide log' : 'log tail'}
                    </Button>
                  </div>
                  {log === job.id ? (
                    <ErrorBoundary>
                      <Suspense fallback={<Spinner label="Fetching job log…" />}>
                        <JobLog runId={build.id} jobId={job.id} />
                      </Suspense>
                    </ErrorBoundary>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function JobLog({ runId, jobId }: { runId: string; jobId: string }) {
  const data = useLazyLoadQuery<DeliveryTabJobLogQuery>(
    graphql`
      query DeliveryTabJobLogQuery($id: ID!) {
        node(id: $id) {
          ... on ForgejoRun {
            jobs {
              id
              logTail(lines: 120)
            }
          }
        }
      }
    `,
    { id: runId },
    { fetchPolicy: 'network-only' },
  );
  const tail = data.node?.jobs?.find((job) => job.id === jobId)?.logTail;
  return (
    <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-subtle p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
      {tail ? <Ansi text={tail} /> : 'No log.'}
    </pre>
  );
}

function Registry({ name }: { name: string }) {
  const data = useLazyLoadQuery<DeliveryTabRegistryQuery>(
    graphql`
      query DeliveryTabRegistryQuery($name: String!) {
        fluxApp(name: $name) {
          images {
            repository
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
                run {
                  number
                  url
                }
              }
            }
          }
        }
      }
    `,
    { name },
  );
  const running = data.fluxApp?.images.flatMap((image) =>
    (image.runningImages ?? []).map((ri) => ({ ...ri, repository: image.repository })),
  );
  if (!running?.length) {
    return null;
  }
  return (
    <Card title="Running images in the registry">
      <ul className="divide-y divide-line">
        {running.map((image) => (
          <li key={image.id} className="flex flex-wrap items-center gap-3 px-4 py-2 text-xs">
            <ShieldCheck className={cn('size-4', image.attested ? 'text-ok' : 'text-muted')} />
            <span className="font-mono">{image.repository.split('/').pop()}</span>
            <Tag>{image.digest.slice(0, 19)}</Tag>
            <span className="text-muted">
              signed by {image.signedBy} {ago(image.signedAt)}
            </span>
            {image.attested ? <Tag className="text-ok">SLSA provenance</Tag> : null}
            {image.source?.commit ? (
              <External href={image.source.commit.url} className="font-mono">
                {shortSha(image.source.sha)}
              </External>
            ) : null}
            {image.source?.run ? (
              <External href={image.source.run.url}>run #{image.source.run.number}</External>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
