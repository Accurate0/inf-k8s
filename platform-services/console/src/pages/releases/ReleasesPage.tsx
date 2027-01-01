import { FileText, X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, NavLink, useParams, useSearchParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Prose } from '@/components/Prose';
import { Button, Card, Empty, External, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import { useCan } from '@/lib/me';
import { inputClass } from '../flags/flags';
import { Table, Td, Th } from '../infra/parts';
import { pagePath } from '../docs/page';
import { NoAccess, PriorityIcon, StatusLozenge, TaskLink, TypeIcon } from '../tasks/parts';
import { READ } from '../tasks/task';
import { releaseId, releasePath } from './release';
import type { ReleasesPageDetailQuery } from './__generated__/ReleasesPageDetailQuery.graphql';
import type { ReleasesPageQuery } from './__generated__/ReleasesPageQuery.graphql';

const PAGE = 50;

export function ReleasesPage() {
  const allowed = useCan(READ);
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const app = params.get('app');

  const setApp = (value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) {
      next.set('app', value);
    } else {
      next.delete('app');
    }
    setParams(next, { replace: true });
  };

  if (!allowed) {
    return (
      <div className="p-6">
        <NoAccess />
      </div>
    );
  }

  return (
    <div className="p-6">
      <header className="mb-5">
        <h1 className="text-xl font-semibold tracking-tight">Releases</h1>
        <p className="mt-0.5 text-muted">
          Every deploy of a Flux app that brings commits to its directory or manifests: the tasks
          and commits it shipped, from its own repository too, with release notes under{' '}
          <Link to={pagePath('k8s/releases')}>k8s/releases</Link>
        </p>
      </header>

      <div className={cn('grid gap-6', id && 'xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]')}>
        <Suspense fallback={<Spinner />}>
          <ReleaseList app={app} selected={id ?? null} onApp={setApp} />
        </Suspense>
        {id ? (
          <ErrorBoundary key={id}>
            <Suspense fallback={<Spinner />}>
              <ReleaseDetail id={id} app={app} />
            </Suspense>
          </ErrorBoundary>
        ) : null}
      </div>
    </div>
  );
}

function ReleaseList({
  app,
  selected,
  onApp,
}: {
  app: string | null;
  selected: string | null;
  onApp: (app: string | null) => void;
}) {
  const [first, setFirst] = useState(PAGE);
  const data = useLazyLoadQuery<ReleasesPageQuery>(
    graphql`
      query ReleasesPageQuery($app: String, $first: Int!) {
        tasksApplications(includeDeleted: true) {
          name
        }
        tasksReleases(app: $app, first: $first) {
          totalCount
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
              taskCount
              commitCount
              truncated
              createdAt
            }
          }
        }
      }
    `,
    { app, first },
    { fetchPolicy: 'store-and-network' },
  );

  const releases = data.tasksReleases?.edges.map((edge) => edge.node) ?? [];
  const apps = (data.tasksApplications ?? []).map((entry) => entry.name);

  return (
    <Card
      title={`${data.tasksReleases?.totalCount ?? 0} releases`}
      actions={
        <select
          value={app ?? ''}
          onChange={(e) => onApp(e.target.value || null)}
          className={cn(inputClass, 'w-48')}
          aria-label="app"
        >
          <option value="">All apps</option>
          {apps.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      }
    >
      {releases.length === 0 ? (
        <Empty>{app ? `No releases of ${app} yet.` : 'No releases yet.'}</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Release</Th>
              {selected ? null : <Th>App</Th>}
              <Th className="text-right">Tasks</Th>
              <Th className="text-right">Commits</Th>
              <Th>Created</Th>
            </>
          }
        >
          {releases.map((release) => (
            <tr key={release.id} className={cn(releaseId(release.id) === selected && 'bg-subtle')}>
              <Td>
                <NavLink to={releasePath(release.id, app)} className="font-medium hover:underline">
                  {release.name}
                </NavLink>
              </Td>
              {selected ? null : (
                <Td>
                  <Link to={`/apps/${release.app.name}`} className="text-muted hover:underline">
                    {release.app.name}
                  </Link>
                </Td>
              )}
              <Td className="text-right tabular-nums">{release.taskCount}</Td>
              <Td className="text-right tabular-nums">
                {release.commitCount}
                {release.truncated ? '+' : ''}
              </Td>
              <Td className="text-xs whitespace-nowrap text-muted">
                <span title={absolute(release.createdAt)}>{ago(release.createdAt)}</span>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {data.tasksReleases?.pageInfo.hasNextPage ? (
        <div className="border-t border-line p-3 text-center">
          <Button onClick={() => setFirst(first + PAGE)}>Show more</Button>
        </div>
      ) : null}
    </Card>
  );
}

function ReleaseDetail({ id, app }: { id: string; app: string | null }) {
  const data = useLazyLoadQuery<ReleasesPageDetailQuery>(
    graphql`
      query ReleasesPageDetailQuery($id: ID!) {
        tasksRelease(id: $id) {
          id
          name
          createdAt
          truncated
          app {
            name
            deleted
          }
          revision {
            repository
            sha
            url
          }
          previousRevision {
            sha
            url
          }
          heads {
            repository
            sha
            role
            url
            image
            previousSha
            previousUrl
          }
          tasks {
            id
            ref
            type
            title
            status
            priority
          }
          commits {
            repository
            sha
            title
            author
            committedAt
            url
          }
          page {
            path
            title
            body
          }
        }
      }
    `,
    { id },
    { fetchPolicy: 'store-and-network' },
  );

  const release = data.tasksRelease;
  if (!release) {
    return (
      <Card>
        <Empty>No release {id}.</Empty>
      </Card>
    );
  }

  const severalRepositories = new Set(release.commits.map((commit) => commit.repository)).size > 1;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">{release.name}</h2>
          <p className="text-xs text-muted">
            <Link to={`/apps/${release.app.name}`} className="hover:underline">
              {release.app.name}
            </Link>
            {release.app.deleted ? ' (deleted)' : ''} · deployed{' '}
            <span title={absolute(release.createdAt)}>{ago(release.createdAt)}</span>
          </p>
        </div>
        <NavLink to={app ? `/releases?app=${encodeURIComponent(app)}` : '/releases'}>
          <Button aria-label="close">
            <X className="size-3.5" />
          </Button>
        </NavLink>
      </div>

      <Card title="Heads">
        <ul className="divide-y divide-line text-sm">
          <li className="flex flex-wrap items-center gap-2 px-4 py-2">
            <span className="font-medium">Revision</span>
            <Sha sha={release.previousRevision.sha} url={release.previousRevision.url} />
            <span className="text-muted">→</span>
            <Sha sha={release.revision.sha} url={release.revision.url} />
            <span className="text-xs text-muted">in {release.revision.repository}</span>
          </li>
          {release.heads
            .filter((head) => head.role === 'IMAGE')
            .map((head) => (
              <li
                key={`${head.image}:${head.repository}@${head.sha}`}
                className="flex flex-wrap items-center gap-2 px-4 py-2"
              >
                <span className="font-medium" title={head.image ?? undefined}>
                  {head.image?.split('/').pop() ?? 'Image'}
                </span>
                {head.previousSha ? (
                  <>
                    <Sha sha={head.previousSha} url={head.previousUrl} />
                    <span className="text-muted">→</span>
                  </>
                ) : null}
                <Sha sha={head.sha} url={head.url} />
                <span className="text-xs text-muted">built from {head.repository}</span>
              </li>
            ))}
        </ul>
      </Card>

      <Card title={`Shipped · ${release.tasks.length}`}>
        {release.tasks.length === 0 ? (
          <Empty>No task shipped in this deploy.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Task</Th>
                <Th>Status</Th>
              </>
            }
          >
            {release.tasks.map((task) => (
              <tr key={task.id}>
                <Td>
                  <TaskLink
                    to={`/tasks/${task.ref}`}
                    className="inline-flex min-w-0 items-center gap-1.5 hover:underline"
                  >
                    <TypeIcon type={task.type} />
                    <PriorityIcon priority={task.priority} />
                    <span className="font-mono text-xs text-muted">{task.ref}</span>
                    <span className="truncate font-medium text-fg">{task.title}</span>
                  </TaskLink>
                </Td>
                <Td>
                  <StatusLozenge status={task.status} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card
        title={`Commits · ${release.commits.length}${release.truncated ? '+' : ''}`}
        actions={release.truncated ? <Tag>newest only</Tag> : null}
      >
        {release.commits.length === 0 ? (
          <Empty>No commits.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Commit</Th>
                {severalRepositories ? <Th>Repository</Th> : null}
                <Th>Title</Th>
                <Th>Author</Th>
                <Th>When</Th>
              </>
            }
          >
            {release.commits.map((commit) => (
              <tr key={`${commit.repository}@${commit.sha}`}>
                <Td className="whitespace-nowrap">
                  <Sha sha={commit.sha} url={commit.url} />
                </Td>
                {severalRepositories ? (
                  <Td className="text-xs whitespace-nowrap text-muted">{commit.repository}</Td>
                ) : null}
                <Td>
                  <span className="text-sm">{commit.title}</span>
                </Td>
                <Td className="text-xs whitespace-nowrap text-muted">{commit.author}</Td>
                <Td className="text-xs whitespace-nowrap text-muted">
                  {commit.committedAt ? (
                    <span title={absolute(commit.committedAt)}>{ago(commit.committedAt)}</span>
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card
        title="Release notes"
        actions={
          release.page ? (
            <NavLink
              to={pagePath(release.page.path)}
              className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
            >
              <FileText className="size-3.5" />
              {release.page.path}
            </NavLink>
          ) : null
        }
      >
        {release.page ? (
          <div className="p-4">
            <Prose text={release.page.body} className="max-w-none" />
          </div>
        ) : (
          <Empty>This release has no notes page.</Empty>
        )}
      </Card>
    </div>
  );
}

function Sha({ sha, url }: { sha: string; url: string | null | undefined }) {
  return url ? (
    <External href={url} className="font-mono text-xs" icon={false}>
      {shortSha(sha)}
    </External>
  ) : (
    <span className="font-mono text-xs">{shortSha(sha)}</span>
  );
}
