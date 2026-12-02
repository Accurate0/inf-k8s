import {
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Clock,
  Loader2,
  type LucideIcon,
  MinusCircle,
  Package,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Workflow,
  XCircle,
} from 'lucide-react';
import { type ReactNode, Suspense, useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Action } from '@/components/Action';
import { Tail } from '@/components/Tail';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, External, Pill, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import { forgejoActions, registryArtifact, registryRepository } from '@/lib/links';
import { runHealth, STAGE_LABEL, STAGES, stageHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import type { DeploymentTabCancelMutation } from './__generated__/DeploymentTabCancelMutation.graphql';
import type { DeploymentTabJobLogQuery } from './__generated__/DeploymentTabJobLogQuery.graphql';
import type { DeploymentTabRegistryQuery } from './__generated__/DeploymentTabRegistryQuery.graphql';
import type { DeploymentTabUpdateImagesMutation } from './__generated__/DeploymentTabUpdateImagesMutation.graphql';
import type { DeploymentTabRerunMutation } from './__generated__/DeploymentTabRerunMutation.graphql';

type Image = AppData['images'][number];

const updateImages = graphql`
  mutation DeploymentTabUpdateImagesMutation($name: String!) {
    fluxUpdateImages(name: $name) {
      id
    }
  }
`;

// stuck before git has the tag: a rescan or an automation run moves it along
const NUDGEABLE = ['SCAN_PENDING', 'SELECTED'];

const rerun = graphql`
  mutation DeploymentTabRerunMutation($id: ID!) {
    forgejoRerun(id: $id) {
      id
      status
    }
  }
`;

const cancel = graphql`
  mutation DeploymentTabCancelMutation($id: ID!) {
    forgejoCancel(id: $id) {
      id
      status
    }
  }
`;

export function DeploymentTab({ app }: { app: AppData }) {
  if (!app.images.length) {
    return <Empty>This app deploys no images.</Empty>;
  }
  return (
    <div className="space-y-4">
      {app.images.map((image) => (
        <ImageCard key={image.repository} app={app.name} image={image} />
      ))}
    </div>
  );
}

const STEP: Record<string, string> = {
  BUILDING: 'Build',
  SCAN_PENDING: 'Scan',
  SELECTED: 'Select',
  COMMITTED: 'Commit',
  ROLLING_OUT: 'Roll out',
  LIVE: 'Live',
};

function Pipeline({ image }: { image: Image }) {
  const stage = image.stage;
  const failedAt =
    stage === 'BUILD_FAILED' ? 0 : stage === 'DEGRADED' ? STAGES.indexOf('ROLLING_OUT') : -1;
  const reached =
    failedAt >= 0 ? failedAt : stage ? STAGES.indexOf(stage as (typeof STAGES)[number]) : -1;

  const detail: Record<string, { value: ReactNode; title?: string; mono?: boolean }> = {
    BUILDING: { value: image.commit ? shortSha(image.commit.sha) : null, mono: true },
    SCAN_PENDING: { value: ago(image.lastScanAt), title: absolute(image.lastScanAt) },
    SELECTED: { value: image.selectedTag, title: 'Selected by ImagePolicy', mono: true },
    COMMITTED: { value: image.desiredTag, title: 'In git (desired)', mono: true },
    LIVE: { value: image.runningTags?.join(', '), title: 'Running', mono: true },
  };

  return (
    <ol
      className="grid w-full"
      style={{ gridTemplateColumns: `repeat(${STAGES.length}, minmax(0, 1fr))` }}
    >
      {STAGES.map((s, i) => {
        const done = i < reached || (i === reached && s === 'LIVE');
        const current = i === reached && s !== 'LIVE';
        const failed = i === failedAt;
        const d = detail[s];

        return (
          <li key={s} className="relative flex min-w-0 flex-col items-center gap-1 px-1">
            {i > 0 ? (
              <span
                aria-hidden
                className={cn(
                  'absolute top-[11px] right-[calc(50%+18px)] left-[calc(-50%+18px)] h-0.5',
                  i <= reached ? 'bg-accent' : 'bg-line',
                )}
              />
            ) : null}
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
            <span
              className={cn(
                'text-center text-[11px] whitespace-nowrap',
                current || failed ? 'font-medium' : 'text-muted',
              )}
            >
              {failed ? STAGE_LABEL[stage ?? ''] : STEP[s]}
            </span>
            {d ? (
              <span
                title={d.title}
                className={cn('max-w-full truncate text-center text-xs', d.mono && 'font-mono')}
              >
                {d.value || '—'}
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ImageCard({ app, image }: { app: string; image: Image }) {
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
        <Pipeline image={image} />
        {image.blocker ? (
          <div className="flex items-center gap-3 rounded-md bg-warn/10 px-3 py-2 text-xs text-warn">
            <p className="flex-1">{image.blocker}</p>
            {NUDGEABLE.includes(image.stage ?? '') ? (
              <Action<DeploymentTabUpdateImagesMutation>
                mutation={updateImages}
                variables={{ name: app }}
                scope="flux:app:write"
                done={`Asked Flux to rescan and update ${app}'s images`}
              >
                <RefreshCw className="size-4" />
                Update images
              </Action>
            ) : null}
          </div>
        ) : null}

        <Section icon={Package} title="Image" hint={image.selectedTag ?? undefined}>
          <div className="divide-y divide-line rounded-md border border-line">
            {image.commit ? (
              <div className="px-3 py-2">
                <p>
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
            <ErrorBoundary
              fallback={(error) => (
                <p className="px-3 py-2 text-xs text-muted">
                  Registry provenance unavailable: {error.message}
                </p>
              )}
            >
              <Suspense
                fallback={
                  <div className="px-3 py-2">
                    <Spinner label="Loading registry provenance…" />
                  </div>
                }
              >
                <Provenance app={app} repository={image.repository} sha={image.commit?.sha} />
              </Suspense>
            </ErrorBoundary>
          </div>
        </Section>

        {build ? (
          <Section
            icon={Workflow}
            title="Last CI run"
            hint={
              image.commit && build.sha !== image.commit.sha
                ? 'newer than the selected image'
                : undefined
            }
          >
            <div className="rounded-md border border-line">
              <div className="flex items-start gap-3 border-b border-line px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Pill health={runHealth(build.status)}>{build.status}</Pill>
                    <span className="truncate font-medium">{build.title}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                    <External href={build.url}>
                      {build.workflow} #{build.number}
                    </External>
                    <span>·</span>
                    <span title={absolute(build.stoppedAt ?? build.startedAt)}>
                      {build.stoppedAt ? 'finished' : 'started'}{' '}
                      {ago(build.stoppedAt ?? build.startedAt)}
                    </span>
                    <span>·</span>
                    <External href={forgejoActions(build.workflow)}>all runs</External>
                  </p>
                </div>
                {finished ? (
                  <Action<DeploymentTabRerunMutation>
                    mutation={rerun}
                    variables={{ id: build.id }}
                    scope="forgejo:run:write"
                    done={`Rerunning #${build.number}`}
                  >
                    <RotateCw className="size-4" />
                    Rerun
                  </Action>
                ) : (
                  <Action<DeploymentTabCancelMutation>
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
              </div>
              <ul className="divide-y divide-line">
                {build.jobs?.map((job) => {
                  const open = log === job.id;
                  return (
                    <li key={job.id}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setLog(open ? null : job.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setLog(open ? null : job.id);
                          }
                        }}
                        className="flex cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-subtle/60"
                      >
                        <JobIcon status={job.status} />
                        <span className="font-medium">{job.name}</span>
                        <span className="text-xs text-muted">{job.status}</span>
                        <span className="ml-auto flex items-center gap-4 text-xs">
                          <span onClick={(e) => e.stopPropagation()}>
                            <External href={job.url}>View job</External>
                          </span>
                          <span className="inline-flex items-center gap-1 text-muted">
                            Log
                            <ChevronDown
                              className={cn('size-3.5 transition-transform', open && 'rotate-180')}
                            />
                          </span>
                        </span>
                      </div>
                      {open ? (
                        <div className="px-3 pb-3">
                          <ErrorBoundary>
                            <Suspense fallback={<Spinner label="Fetching job log…" />}>
                              <JobLog runId={build.id} jobId={job.id} />
                            </Suspense>
                          </ErrorBoundary>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Section>
        ) : null}
      </div>
    </Card>
  );
}

function JobIcon({ status }: { status: string }) {
  if (status === 'success') {
    return <CheckCircle2 className="size-4 shrink-0 text-ok" />;
  }
  if (status === 'failure') {
    return <XCircle className="size-4 shrink-0 text-bad" />;
  }
  if (status === 'running') {
    return <Loader2 className="size-4 shrink-0 animate-spin text-warn" />;
  }
  if (status === 'waiting' || status === 'blocked') {
    return <Clock className="size-4 shrink-0 text-warn" />;
  }
  if (status === 'cancelled' || status === 'skipped') {
    return <MinusCircle className="size-4 shrink-0 text-idle" />;
  }
  return <CircleDashed className="size-4 shrink-0 text-muted" />;
}

const LIVE_LOG_MS = 3_000;
const FINISHED = ['success', 'failure', 'cancelled', 'skipped'];

// refreshes in the background while the job still runs, keeping the lines on screen
function JobLog({ runId, jobId }: { runId: string; jobId: string }) {
  const [tick, setTick] = useState(0);
  const data = useLazyLoadQuery<DeploymentTabJobLogQuery>(
    graphql`
      query DeploymentTabJobLogQuery($id: ID!) {
        node(id: $id) {
          ... on ForgejoRun {
            jobs {
              id
              status
              logTail(lines: 200)
            }
          }
        }
      }
    `,
    { id: runId },
    { fetchKey: tick, fetchPolicy: 'store-and-network' },
  );
  const job = data.node?.jobs?.find((j) => j.id === jobId);
  const live = Boolean(job && !FINISHED.includes(job.status));

  useEffect(() => {
    if (!live) {
      return;
    }
    const timer = setInterval(() => setTick((t) => t + 1), LIVE_LOG_MS);
    return () => clearInterval(timer);
  }, [live]);

  return (
    <div>
      {live ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
          <Loader2 className="size-3 animate-spin" />
          live · refreshes every {LIVE_LOG_MS / 1000}s
        </p>
      ) : null}
      <Tail text={job?.logTail} className="mt-2 max-h-80" />
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs text-muted">
        <Icon className="size-3.5" />
        <span className="font-medium tracking-wide uppercase">{title}</span>
        {hint ? <span className="truncate font-mono">· {hint}</span> : null}
      </h3>
      {children}
    </section>
  );
}

function Provenance({ app, repository, sha }: { app: string; repository: string; sha?: string }) {
  const data = useLazyLoadQuery<DeploymentTabRegistryQuery>(
    graphql`
      query DeploymentTabRegistryQuery($name: String!) {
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
    { name: app },
  );
  const running = data.fluxApp?.images.find((i) => i.repository === repository)?.runningImages;
  if (!running?.length) {
    return null;
  }

  return running.map((image) => (
    <div key={image.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-xs">
      <ShieldCheck className={cn('size-4', image.attested ? 'text-ok' : 'text-muted')} />
      {(() => {
        const href = registryArtifact(repository, image.digest);
        const tag = <Tag>{image.digest.slice(0, 19)}</Tag>;
        return href ? <External href={href}>{tag}</External> : tag;
      })()}
      <span className="text-muted">
        signed by {image.signedBy} {ago(image.signedAt)}
      </span>
      {image.attested ? <Tag className="text-ok">SLSA provenance</Tag> : null}
      {image.source?.commit && image.source.sha !== sha ? (
        <External href={image.source.commit.url} className="font-mono">
          {shortSha(image.source.sha)}
        </External>
      ) : null}
      {image.source?.run ? (
        <External href={image.source.run.url}>run #{image.source.run.number}</External>
      ) : null}
    </div>
  ));
}
