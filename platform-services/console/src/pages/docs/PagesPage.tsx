import {
  BookOpen,
  ChevronRight,
  FileText,
  History as HistoryIcon,
  Pencil,
  Trash2,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Prose } from '@/components/Prose';
import { Button, Card, Empty, Spinner } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { useCan } from '@/lib/me';
import { useLiveSubscription } from '@/lib/subscription';
import { inputClass } from '../flags/flags';
import { NoAccess, StatusLozenge, TaskLink, TypeIcon } from '../tasks/parts';
import { TaskPicker } from '../tasks/TaskPicker';
import { Applications, Labels } from '../tasks/TaskPage';
import { WRITE } from '../tasks/task';
import type { PagesPageCreateMutation } from './__generated__/PagesPageCreateMutation.graphql';
import type { PagesPageDeleteMutation } from './__generated__/PagesPageDeleteMutation.graphql';
import type { PagesPageMetaMutation } from './__generated__/PagesPageMetaMutation.graphql';
import type { PagesPageMoveMutation } from './__generated__/PagesPageMoveMutation.graphql';
import type { PagesPageQuery } from './__generated__/PagesPageQuery.graphql';
import type { PagesPageSpaceEventsSubscription } from './__generated__/PagesPageSpaceEventsSubscription.graphql';
import type { PagesPageSpacesQuery } from './__generated__/PagesPageSpacesQuery.graphql';
import type { PagesPageStatusMutation } from './__generated__/PagesPageStatusMutation.graphql';
import type { PagesPageTreeQuery } from './__generated__/PagesPageTreeQuery.graphql';
import { History } from './History';
import { PagePicker } from './LinkedPages';
import { useLinkPage, useRelatePage } from './links';
import { PAGE_STATUS_LABEL, PAGE_STATUSES, pagePath, type PageStatus } from './page';
import { PageStatusDot, PageStatusLozenge } from './status';
import { Tree, type Drop, type TreePage } from './Tree';

const PageEditor = lazy(() => import('./Editor').then((m) => ({ default: m.PageEditor })));

const createPage = graphql`
  mutation PagesPageCreateMutation($input: TasksCreatePageInput!) {
    tasksCreatePage(input: $input) {
      id
      path
    }
  }
`;

const movePage = graphql`
  mutation PagesPageMoveMutation($page: String!, $parent: String, $after: String, $before: String) {
    tasksMovePage(page: $page, parent: $parent, after: $after, before: $before) {
      id
      parentId
      position
    }
  }
`;

const setStatus = graphql`
  mutation PagesPageStatusMutation($page: String!, $status: TasksPageStatus!) {
    tasksSetPageStatus(page: $page, status: $status) {
      id
      status
      updatedBy
      updatedAt
    }
  }
`;

const setMeta = graphql`
  mutation PagesPageMetaMutation($input: TasksSetPageMetaInput!) {
    tasksSetPageMeta(input: $input) {
      id
      labels
      applications {
        name
        deleted
      }
    }
  }
`;

const deletePage = graphql`
  mutation PagesPageDeleteMutation($page: String!) {
    tasksDeletePage(page: $page)
  }
`;

const WIDTH_KEY = 'pages-sidebar-width';

export function PagesPage() {
  const { space } = useParams();
  if (!space) {
    return <SpaceRedirect />;
  }
  return <SpaceView key={space} space={space} />;
}

function SpaceRedirect() {
  const data = useLazyLoadQuery<PagesPageSpacesQuery>(
    graphql`
      query PagesPageSpacesQuery {
        tasksSpaces {
          key
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.tasksSpaces) {
    return <NoAccess />;
  }
  const first = data.tasksSpaces[0];
  if (!first) {
    return (
      <div className="p-6">
        <Card>
          <Empty>No spaces yet; an agent can create one with pages_create.</Empty>
        </Card>
      </div>
    );
  }
  return <Navigate replace to={`/pages/${first.key}`} />;
}

function useSpaceEvents(space: string, onChange: () => void) {
  const config = useMemo<GraphQLSubscriptionConfig<PagesPageSpaceEventsSubscription>>(
    () => ({
      subscription: graphql`
        subscription PagesPageSpaceEventsSubscription($space: String!) {
          tasksSpaceEvents(space: $space) {
            kind
            actor
            pageId
            page {
              id
              slug
              path
              title
              status
              version
              parentId
              position
              updatedBy
              updatedAt
            }
          }
        }
      `,
      variables: { space },
      onNext: (event) => {
        const kind = event?.tasksSpaceEvents.kind;
        if (kind === 'CREATED' || kind === 'MOVED' || kind === 'DELETED' || kind === 'LINKED') {
          onChange();
        }
      },
    }),
    [space, onChange],
  );
  useLiveSubscription(config, onChange);
}

function SpaceView({ space }: { space: string }) {
  const { slug, view } = useParams();
  const navigate = useNavigate();
  const canWrite = useCan(WRITE);
  const [fetchKey, setFetchKey] = useState(0);
  const refresh = useCallback(() => setFetchKey((n) => n + 1), []);
  const [width, setWidth] = useState(() => Number(localStorage.getItem(WIDTH_KEY)) || 288);
  const dragging = useRef(false);

  useSpaceEvents(space, refresh);

  const data = useLazyLoadQuery<PagesPageTreeQuery>(
    graphql`
      query PagesPageTreeQuery($space: String!) {
        tasksSpaces {
          key
          name
        }
        tasksSpace(key: $space) {
          id
          key
          name
          board {
            key
          }
          pages {
            id
            slug
            path
            title
            status
            parentId
            position
          }
        }
      }
    `,
    { space },
    { fetchPolicy: 'store-and-network', fetchKey },
  );

  const create = useAction<PagesPageCreateMutation>(createPage, WRITE);
  const move = useAction<PagesPageMoveMutation>(movePage, WRITE);

  if (!data.tasksSpaces) {
    return <NoAccess />;
  }
  const current = data.tasksSpace;
  if (!current) {
    return (
      <div className="p-6">
        <Card>
          <Empty>No space {space}.</Empty>
        </Card>
      </div>
    );
  }

  const addChild = (parent: TreePage | null) => {
    const title = window.prompt(parent ? `New page under ${parent.title}` : 'New page title');
    if (!title?.trim()) {
      return;
    }
    create.run(
      { input: { space: current.key, title: title.trim(), parent: parent?.id ?? null } },
      'page created',
      (response) => {
        refresh();
        navigate(pagePath(response.tasksCreatePage.path, '/edit'));
      },
    );
  };

  const onMove = (page: TreePage, drop: Drop) => {
    const variables =
      drop.kind === 'inside'
        ? { page: page.id, parent: drop.target.id }
        : {
            page: page.id,
            parent: drop.target.parentId ?? null,
            [drop.kind]: drop.target.id,
          };
    move.run(variables, 'page moved', refresh);
  };

  const startResize = (event: React.PointerEvent) => {
    dragging.current = true;
    const startX = event.clientX;
    const start = width;
    const onMoveResize = (e: PointerEvent) => {
      if (dragging.current) {
        setWidth(Math.min(560, Math.max(200, start + e.clientX - startX)));
      }
    };
    const onUp = (e: PointerEvent) => {
      dragging.current = false;
      const next = Math.min(560, Math.max(200, start + e.clientX - startX));
      localStorage.setItem(WIDTH_KEY, String(next));
      window.removeEventListener('pointermove', onMoveResize);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMoveResize);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="flex h-screen min-w-0">
      <aside
        className="relative flex shrink-0 flex-col border-r border-line bg-panel"
        style={{ width }}
      >
        <div className="flex h-14 items-center gap-2 border-b border-line px-3">
          <BookOpen className="size-4 text-accent" />
          {data.tasksSpaces.length > 1 ? (
            <select
              value={current.key}
              onChange={(e) => navigate(`/pages/${e.target.value}`)}
              className={cn(inputClass, 'h-8 flex-1')}
            >
              {data.tasksSpaces.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : (
            <NavLink to={`/pages/${current.key}`} className="font-semibold hover:underline">
              {current.name}
            </NavLink>
          )}
          <span className="ml-auto text-xs text-muted">{current.pages.length}</span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col pt-3">
          <Tree
            pages={current.pages}
            current={slug}
            canWrite={canWrite}
            onMove={onMove}
            onAddChild={addChild}
          />
        </div>
        <div
          onPointerDown={startResize}
          className="absolute top-0 -right-1 h-full w-2 cursor-col-resize hover:bg-accent/20"
        />
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto">
        <ErrorBoundary key={`${slug ?? ''}/${view ?? ''}`}>
          <Suspense fallback={<Spinner />}>
            {slug ? (
              <PageRoute
                space={current.key}
                board={current.board?.key ?? null}
                slug={slug}
                view={view}
                fetchKey={fetchKey}
                refresh={refresh}
              />
            ) : (
              <SpaceHome
                name={current.name}
                pages={current.pages.filter((page) => !page.parentId)}
                all={current.pages}
              />
            )}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}

function SpaceHome({
  name,
  pages,
  all,
}: {
  name: string;
  pages: readonly TreePage[];
  all: readonly TreePage[];
}) {
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const page of all) {
      if (page.parentId) {
        map.set(page.parentId, (map.get(page.parentId) ?? 0) + 1);
      }
    }
    return map;
  }, [all]);
  const outdated = all.filter((page) => page.status === 'OUTDATED');

  return (
    <div className="space-y-6 p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
        <p className="mt-1 text-sm text-muted">
          {all.length} pages. Pick one from the tree, or search with ⌘K.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {[...pages]
          .sort((a, b) => (a.position < b.position ? -1 : 1))
          .map((page) => (
            <NavLink
              key={page.id}
              to={pagePath(page.path)}
              className="rounded-lg border border-line bg-panel p-4 hover:border-accent/50"
            >
              <div className="flex items-center gap-2 font-medium">
                <FileText className="size-4 text-muted" />
                {page.title}
              </div>
              <p className="mt-1 text-xs text-muted">{counts.get(page.id) ?? 0} pages</p>
            </NavLink>
          ))}
      </div>
      {outdated.length ? (
        <Card title={`Outdated (${outdated.length})`}>
          <ul className="divide-y divide-line">
            {outdated.map((page) => (
              <li key={page.id}>
                <NavLink
                  to={pagePath(page.path)}
                  className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-subtle"
                >
                  <PageStatusDot status={page.status} />
                  {page.title}
                  <span className="ml-auto font-mono text-xs text-muted">{page.path}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

function PageRoute({
  space,
  board,
  slug,
  view,
  fetchKey,
  refresh,
}: {
  space: string;
  board: string | null;
  slug: string;
  view: string | undefined;
  fetchKey: number;
  refresh: () => void;
}) {
  const navigate = useNavigate();
  const path = `${space}/${slug}`;
  const data = useLazyLoadQuery<PagesPageQuery>(
    graphql`
      query PagesPageQuery($page: String!) {
        tasksPage(page: $page) {
          id
          slug
          path
          title
          body
          status
          labels
          version
          legacyRef
          createdBy
          createdAt
          updatedBy
          updatedAt
          applications {
            name
            deleted
          }
          ancestors {
            id
            path
            title
          }
          children {
            id
            path
            title
            status
          }
          tasks {
            id
            ref
            type
            title
            status
          }
          related {
            id
            path
            title
            status
          }
        }
      }
    `,
    { page: path },
    { fetchPolicy: 'store-and-network', fetchKey },
  );

  const page = data.tasksPage;
  if (!page) {
    return (
      <div className="p-8">
        <Card>
          <Empty>No page {path}.</Empty>
        </Card>
      </div>
    );
  }

  const crumbs = (
    <nav className="flex flex-wrap items-center gap-1 text-xs text-muted">
      <NavLink to={`/pages/${space}`} className="hover:text-fg">
        {space}
      </NavLink>
      {page.ancestors.map((ancestor) => (
        <span key={ancestor.id} className="flex items-center gap-1">
          <ChevronRight className="size-3" />
          <NavLink to={pagePath(ancestor.path)} className="hover:text-fg">
            {ancestor.title}
          </NavLink>
        </span>
      ))}
      {view === 'history' ? (
        <span className="flex items-center gap-1">
          <ChevronRight className="size-3" />
          <NavLink to={pagePath(page.path)} className="hover:text-fg">
            {page.title}
          </NavLink>
        </span>
      ) : null}
    </nav>
  );

  if (view === 'edit') {
    return (
      <div className="space-y-3 px-8 py-6">
        {crumbs}
        <PageEditor
          key={`${page.id}:${page.version}`}
          page={page}
          board={board}
          onDone={(next) => {
            refresh();
            navigate(pagePath(next ?? page.path));
          }}
        />
      </div>
    );
  }

  if (view === 'history') {
    return (
      <div className="space-y-4 px-8 py-6">
        {crumbs}
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">History</h1>
          <Button className="ml-auto" onClick={() => navigate(pagePath(page.path))}>
            Back to page
          </Button>
        </div>
        <History path={page.id} fetchKey={fetchKey} />
      </div>
    );
  }

  return <PageView page={page} board={board} crumbs={crumbs} refresh={refresh} />;
}

type PageData = NonNullable<PagesPageQuery['response']['tasksPage']>;

function PageView({
  page,
  board,
  crumbs,
  refresh,
}: {
  page: PageData;
  board: string | null;
  crumbs: React.ReactNode;
  refresh: () => void;
}) {
  const navigate = useNavigate();
  const canWrite = useCan(WRITE);
  const status = useAction<PagesPageStatusMutation>(setStatus, WRITE);
  const meta = useAction<PagesPageMetaMutation>(setMeta, WRITE);
  const remove = useAction<PagesPageDeleteMutation>(deletePage, WRITE);
  const links = useLinkPage();
  const relations = useRelatePage();
  const parent = page.ancestors[page.ancestors.length - 1];

  return (
    <div className="grid gap-8 px-8 py-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <article className="min-w-0 space-y-4">
        {crumbs}
        <div className="flex flex-wrap items-start gap-3">
          <h1
            className={cn(
              'min-w-0 flex-1 text-2xl font-semibold tracking-tight',
              page.status === 'OBSOLETE' && 'text-muted line-through',
            )}
          >
            {page.title}
          </h1>
          <div className="flex items-center gap-2">
            <Button onClick={() => navigate(pagePath(page.path, '/history'))}>
              <HistoryIcon className="size-3.5" />v{page.version}
            </Button>
            {canWrite ? (
              <Button variant="primary" onClick={() => navigate(pagePath(page.path, '/edit'))}>
                <Pencil className="size-3.5" />
                Edit
              </Button>
            ) : null}
          </div>
        </div>
        <p className="text-xs text-muted">
          Updated by {page.updatedBy}{' '}
          <span title={absolute(page.updatedAt)}>{ago(page.updatedAt)}</span>, created by{' '}
          {page.createdBy} <span title={absolute(page.createdAt)}>{ago(page.createdAt)}</span>
          {page.legacyRef ? <>, was {page.legacyRef}</> : null}
        </p>
        {page.status !== 'ACTIVE' ? (
          <div
            className={cn(
              'rounded-md border px-3 py-2 text-sm',
              page.status === 'OUTDATED'
                ? 'border-warn/40 bg-warn/10'
                : 'border-line bg-subtle text-muted',
            )}
          >
            {page.status === 'OUTDATED'
              ? 'This page is marked outdated: parts of it no longer match the component.'
              : 'This page is obsolete: the component it describes is retired.'}
          </div>
        ) : null}
        {page.body.trim() ? (
          <Prose anchors text={page.body} className="max-w-none text-[15px]" />
        ) : (
          <p className="text-sm text-muted">This page is empty.</p>
        )}
        {page.children.length ? (
          <section className="border-t border-line pt-4">
            <h2 className="mb-2 text-sm font-semibold">Child pages</h2>
            <ul className="grid gap-1 sm:grid-cols-2">
              {page.children.map((child) => (
                <li key={child.id}>
                  <NavLink
                    to={pagePath(child.path)}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-subtle"
                  >
                    <FileText className="size-3.5 text-muted" />
                    <span className="truncate">{child.title}</span>
                    {child.status !== 'ACTIVE' ? <PageStatusDot status={child.status} /> : null}
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>

      <aside className="space-y-4">
        <Card title="Details">
          <div className="space-y-4 p-4 text-sm">
            <div className="space-y-1.5">
              <p className="text-xs text-muted">Status</p>
              {canWrite ? (
                <select
                  value={page.status}
                  disabled={status.busy}
                  onChange={(e) =>
                    status.run(
                      { page: page.id, status: e.target.value as PageStatus },
                      `marked ${PAGE_STATUS_LABEL[e.target.value]?.toLowerCase()}`,
                      refresh,
                    )
                  }
                  className={cn(inputClass, 'h-8 w-full')}
                >
                  {PAGE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {PAGE_STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              ) : (
                <PageStatusLozenge status={page.status} />
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted">Labels</p>
              <Labels
                labels={page.labels}
                disabled={!meta.allowed}
                onChange={(labels) =>
                  meta.run({ input: { page: page.id, labels } }, 'labels saved')
                }
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted">Applications</p>
              <Applications
                applications={page.applications}
                disabled={!meta.allowed}
                onChange={(applications) =>
                  meta.run({ input: { page: page.id, applications } }, 'applications saved')
                }
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted">Path</p>
              <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs">{page.path}</code>
            </div>
          </div>
        </Card>

        <Card title="Related pages">
          <div className="space-y-3 p-4">
            {page.related.length ? (
              <ul className="space-y-1.5">
                {page.related.map((related) => (
                  <li key={related.id} className="flex items-center gap-2 text-sm">
                    <FileText className="size-3.5 shrink-0 text-muted" />
                    <NavLink
                      to={pagePath(related.path)}
                      className={cn(
                        'min-w-0 flex-1 truncate hover:underline',
                        related.status === 'OBSOLETE' && 'line-through opacity-70',
                      )}
                    >
                      {related.title}
                    </NavLink>
                    {related.status !== 'ACTIVE' ? <PageStatusDot status={related.status} /> : null}
                    {relations.unrelate.allowed ? (
                      <button
                        onClick={() =>
                          relations.unrelate.run(
                            { page: page.id, related: related.id },
                            'page unrelated',
                          )
                        }
                        className="text-muted hover:text-bad"
                        aria-label="unrelate page"
                      >
                        <span className="text-xs">✕</span>
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No related pages.</p>
            )}
            {relations.relate.allowed ? (
              <PagePicker
                space={page.path.split('/')[0] ?? null}
                exclude={[page.id, ...page.related.map((related) => related.id)]}
                placeholder="Relate a page"
                onPick={(id) =>
                  relations.relate.run({ page: page.id, related: id }, 'page related')
                }
              />
            ) : null}
          </div>
        </Card>

        <Card title="Linked tasks">
          <div className="space-y-3 p-4">
            {page.tasks.length ? (
              <ul className="space-y-1.5">
                {page.tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-2 text-sm">
                    <TypeIcon type={task.type} />
                    <TaskLink
                      to={`/tasks/${task.ref}`}
                      className="font-mono text-xs text-muted hover:underline"
                    >
                      {task.ref}
                    </TaskLink>
                    <span className="min-w-0 flex-1 truncate">{task.title}</span>
                    <StatusLozenge status={task.status} />
                    {links.unlink.allowed ? (
                      <button
                        onClick={() =>
                          links.unlink.run(
                            { ref: task.ref, page: page.id },
                            'task unlinked',
                            refresh,
                          )
                        }
                        className="text-muted hover:text-bad"
                        aria-label="unlink task"
                      >
                        <span className="text-xs">✕</span>
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No linked tasks.</p>
            )}
            {board && links.link.allowed ? (
              <ErrorBoundary fallback={() => null}>
                <TaskPicker
                  board={board}
                  exclude={page.tasks.map((task) => task.ref)}
                  placeholder="Link a task"
                  onPick={(ref) => links.link.run({ ref, page: page.id }, 'task linked', refresh)}
                />
              </ErrorBoundary>
            ) : null}
          </div>
        </Card>

        {canWrite ? (
          <Button
            variant="danger"
            busy={remove.busy}
            className="w-full justify-center"
            onClick={() => {
              if (
                window.confirm(
                  `Delete "${page.title}"? Its child pages move up to ${parent ? parent.title : 'the top of the space'}.`,
                )
              ) {
                remove.run({ page: page.id }, 'page deleted', () => {
                  refresh();
                  navigate(parent ? pagePath(parent.path) : `/pages/${page.path.split('/')[0]}`);
                });
              }
            }}
          >
            <Trash2 className="size-3.5" />
            Delete page
          </Button>
        ) : null}
      </aside>
    </div>
  );
}
