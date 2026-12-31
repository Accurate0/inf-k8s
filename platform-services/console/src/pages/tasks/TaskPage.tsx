import { Bot, ChevronRight, Copy, Link2, Lock, Pencil, Trash2, User, X, Zap } from 'lucide-react';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { graphql, useFragment, useLazyLoadQuery } from 'react-relay';
import { Navigate, NavLink, useNavigate } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Prose } from '@/components/Prose';
import { Button, Card, Empty, External, Pill, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import { isAutomation } from './automation';
import { useMe } from '@/lib/me';
import { runHealth } from '@/lib/status';
import { inputClass } from '../flags/flags';
import type {
  TaskPage_detail$data,
  TaskPage_detail$key,
} from './__generated__/TaskPage_detail.graphql';
import type { TaskPageAddCommentMutation } from './__generated__/TaskPageAddCommentMutation.graphql';
import type { TaskPageAddLinkMutation } from './__generated__/TaskPageAddLinkMutation.graphql';
import type { TaskPageAssignMutation } from './__generated__/TaskPageAssignMutation.graphql';
import type { TaskPageCloneMutation } from './__generated__/TaskPageCloneMutation.graphql';
import type { TaskPageDeleteCommentMutation } from './__generated__/TaskPageDeleteCommentMutation.graphql';
import type { TaskPageEditCommentMutation } from './__generated__/TaskPageEditCommentMutation.graphql';
import type { TaskPageMoveMutation } from './__generated__/TaskPageMoveMutation.graphql';
import type { TaskPageQuery } from './__generated__/TaskPageQuery.graphql';
import type {
  TaskPageRelateMutation,
  TasksRelationKind,
} from './__generated__/TaskPageRelateMutation.graphql';
import type { TaskPageRemoveLinkMutation } from './__generated__/TaskPageRemoveLinkMutation.graphql';
import type { TaskPageUnrelateMutation } from './__generated__/TaskPageUnrelateMutation.graphql';
import type { TaskPageUnassignMutation } from './__generated__/TaskPageUnassignMutation.graphql';
import type { TaskPageUsersQuery } from './__generated__/TaskPageUsersQuery.graphql';
import type { TaskPageUpdateMutation } from './__generated__/TaskPageUpdateMutation.graphql';
import {
  AppBadge,
  AssigneeChip,
  Avatar,
  Estimate,
  Header,
  LabelBadge,
  NoAccess,
  PriorityIcon,
  StatusDot,
  StatusLozenge,
  TaskLink,
  TypeIcon,
} from './parts';
import { LinkedPages } from '../docs/LinkedPages';
import { releasePath } from '../releases/release';
import { pagePath } from '../docs/page';
import { AppPicker } from './AppPicker';
import { TaskPicker } from './TaskPicker';
import {
  dueState,
  isClosed,
  LINK_KINDS,
  PRIORITIES,
  type Priority,
  PRIORITY_META,
  STATUS_LABEL,
  STATUSES,
  type Status,
  TYPE_META,
  TYPES,
  type TaskType,
  useBoardEvents,
  WRITE,
} from './task';
import { useMove } from './workflow';

const detailFragment = graphql`
  fragment TaskPage_detail on TasksTask {
    id
    ref
    pages {
      id
      path
      title
      status
    }
    type
    title
    body
    status
    priority
    labels
    applications {
      name
      deleted
    }
    blocked
    dueDate
    estimate
    createdBy
    createdAt
    updatedAt
    board {
      key
      name
    }
    parent {
      ref
      title
      type
      status
    }
    children {
      id
      ref
      type
      title
      status
      priority
      estimate
      assignees {
        kind
        name
      }
    }
    assignees {
      kind
      name
      assignedBy
      assignedAt
    }
    relations {
      kind
      direction
      label
      task {
        id
        ref
        title
        status
      }
    }
    links {
      id
      kind
      role
      ref
      url
      title
    }
    workflowRuns {
      id
      number
      workflow
      title
      sha
      status
      startedAt
      url
    }
    comments {
      id
      author
      agent
      body
      editable
      createdAt
      updatedAt
    }
    events(first: 100) {
      id
      kind
      actor
      detail
      createdAt
    }
    releases {
      id
      name
      createdAt
    }
  }
`;

const updateTask = graphql`
  mutation TaskPageUpdateMutation($input: TasksUpdateTaskInput!) {
    tasksUpdateTask(input: $input) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const moveTask = graphql`
  mutation TaskPageMoveMutation($ref: String!, $status: TasksStatus!, $override: String) {
    tasksMoveTask(ref: $ref, status: $status, override: $override) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const assign = graphql`
  mutation TaskPageAssignMutation($ref: String!, $assignee: TasksAssigneeInput) {
    tasksAssign(ref: $ref, assignee: $assignee) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const unassign = graphql`
  mutation TaskPageUnassignMutation($ref: String!, $assignee: TasksAssigneeInput) {
    tasksUnassign(ref: $ref, assignee: $assignee) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const usersQuery = graphql`
  query TaskPageUsersQuery {
    tasksUsers {
      kind
      name
      displayName
    }
  }
`;

const addComment = graphql`
  mutation TaskPageAddCommentMutation($ref: String!, $body: String!) {
    tasksAddComment(ref: $ref, body: $body) {
      ...TaskPage_detail
    }
  }
`;

const editComment = graphql`
  mutation TaskPageEditCommentMutation($id: ID!, $body: String!) {
    tasksEditComment(id: $id, body: $body) {
      ...TaskPage_detail
    }
  }
`;

const deleteComment = graphql`
  mutation TaskPageDeleteCommentMutation($id: ID!) {
    tasksDeleteComment(id: $id) {
      ...TaskPage_detail
    }
  }
`;

const addLink = graphql`
  mutation TaskPageAddLinkMutation($ref: String!, $link: TasksLinkInput!) {
    tasksAddLink(ref: $ref, link: $link) {
      ...TaskPage_detail
    }
  }
`;

const removeLink = graphql`
  mutation TaskPageRemoveLinkMutation($id: ID!) {
    tasksRemoveLink(id: $id) {
      ...TaskPage_detail
    }
  }
`;

const relate = graphql`
  mutation TaskPageRelateMutation($ref: String!, $kind: TasksRelationKind!, $other: String!) {
    tasksRelate(ref: $ref, kind: $kind, other: $other) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const unrelate = graphql`
  mutation TaskPageUnrelateMutation($ref: String!, $kind: TasksRelationKind!, $other: String!) {
    tasksUnrelate(ref: $ref, kind: $kind, other: $other) {
      ...TaskPage_detail
      ...task_card
    }
  }
`;

const cloneTask = graphql`
  mutation TaskPageCloneMutation($ref: String!) {
    tasksCloneTask(ref: $ref) {
      ref
      ...task_card
    }
  }
`;

type Detail = TaskPage_detail$data;

export function TaskPage({ taskRef, actions }: { taskRef: string; actions?: React.ReactNode }) {
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);

  const data = useLazyLoadQuery<TaskPageQuery>(
    graphql`
      query TaskPageQuery($ref: String!) {
        tasksBoards {
          key
        }
        tasksTask(ref: $ref) {
          board {
            key
          }
          ...TaskPage_detail
        }
        legacyPage: tasksPage(page: $ref) {
          path
        }
      }
    `,
    { ref: taskRef },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.tasksBoards) {
    return <NoAccess />;
  }
  if (!data.tasksTask && data.legacyPage) {
    return <Navigate replace to={pagePath(data.legacyPage.path)} />;
  }
  if (!data.tasksTask) {
    return (
      <div className="mx-auto max-w-[1400px] p-6">
        <Card>
          <Empty>No task {taskRef}.</Empty>
        </Card>
      </div>
    );
  }

  return (
    <DetailView
      task={data.tasksTask}
      board={data.tasksTask.board.key}
      refresh={refresh}
      actions={actions}
    />
  );
}

function DetailView({
  task: key,
  board,
  refresh,
  actions,
}: {
  task: TaskPage_detail$key;
  board: string;
  refresh: () => void;
  actions?: React.ReactNode;
}) {
  const task = useFragment(detailFragment, key);
  useBoardEvents(board, refresh);

  const running = (task.workflowRuns ?? []).some((run) => !FINISHED_RUNS.includes(run.status));
  useEffect(() => {
    if (!running) {
      return;
    }

    const timer = setInterval(refresh, RUN_POLL_MS);
    return () => clearInterval(timer);
  }, [running, refresh]);

  const update = useAction<TaskPageUpdateMutation>(updateTask, WRITE);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(task.title);

  return (
    <div>
      <Header
        actions={actions}
        crumb={
          <>
            <NavLink to={`/tasks/${task.board.key}`} className="hover:text-fg">
              {task.board.name}
            </NavLink>
            <ChevronRight className="size-3" />
            {task.parent ? (
              <>
                <TaskLink
                  to={`/tasks/${task.parent.ref}`}
                  className="inline-flex items-center gap-1 hover:text-fg"
                  title={task.parent.title}
                >
                  <TypeIcon type={task.parent.type} className="size-3.5" />
                  {task.parent.ref}
                </TaskLink>
                <ChevronRight className="size-3" />
              </>
            ) : null}
            <span className="inline-flex items-center gap-1 text-fg">
              <TypeIcon type={task.type} className="size-3.5" />
              {task.ref}
            </span>
          </>
        }
        title={
          editingTitle ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                update.run({ input: { ref: task.ref, title } }, 'summary saved', () =>
                  setEditingTitle(false),
                );
              }}
            >
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => setEditingTitle(false)}
                onKeyDown={(e) => e.key === 'Escape' && setEditingTitle(false)}
                className={cn(inputClass, 'h-9 w-[min(48rem,80vw)] text-lg')}
              />
            </form>
          ) : (
            <button
              type="button"
              disabled={!update.allowed}
              onClick={() => {
                setTitle(task.title);
                setEditingTitle(true);
              }}
              className="text-left enabled:hover:text-accent"
              title={update.allowed ? 'edit summary' : update.denied}
            >
              {task.title}
            </button>
          )
        }
      />
      <div className="mx-auto grid max-w-[1400px] gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Body taskRef={task.ref} body={task.body} />
          {task.type === 'EPIC' || task.children.length ? <Children task={task} /> : null}
          <Activity task={task} />
        </div>
        <aside className="space-y-4">
          <StatusPicker task={task} />
          <Details task={task} />
          <Relations
            taskRef={task.ref}
            board={task.board.key}
            relations={task.relations}
            onChange={refresh}
          />
          <Links taskRef={task.ref} links={task.links} />
          <LinkedPages
            taskRef={task.ref}
            space={task.board.key}
            pages={task.pages}
            onChange={refresh}
          />
          {task.workflowRuns?.length ? <Runs runs={task.workflowRuns} /> : null}
        </aside>
      </div>
    </div>
  );
}

function StatusPicker({ task }: { task: Detail }) {
  const move = useMove<TaskPageMoveMutation>(moveTask, WRITE);
  const clone = useAction<TaskPageCloneMutation>(cloneTask, WRITE);
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-3">
      <label className="flex items-center gap-2 text-sm">
        <StatusDot status={task.status} />
        <select
          value={task.status}
          disabled={!move.allowed || move.busy}
          onChange={(e) =>
            move.run(
              { ref: task.ref, status: e.target.value as Status },
              `moved to ${STATUS_LABEL[e.target.value] ?? e.target.value}`,
            )
          }
          className={cn(inputClass, 'font-medium')}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABEL[status]}
            </option>
          ))}
        </select>
      </label>
      {task.blocked ? (
        <span className="inline-flex items-center gap-1 text-xs text-warn">
          <Lock className="size-3.5" />
          blocked
        </span>
      ) : null}
      <Button
        variant="ghost"
        className="ml-auto"
        disabled={!clone.allowed}
        busy={clone.busy}
        title={clone.allowed ? 'copy into a new task that clones this one' : clone.denied}
        onClick={() =>
          clone.run({ ref: task.ref }, 'issue cloned', (response) =>
            navigate(`/tasks/${response.tasksCloneTask.ref}`),
          )
        }
      >
        <Copy className="size-3.5" />
        Clone
      </Button>
    </div>
  );
}

function Body({ taskRef, body }: { taskRef: string; body: string }) {
  const update = useAction<TaskPageUpdateMutation>(updateTask, WRITE);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(body);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Description</h3>
        {editing ? null : (
          <Button
            variant="ghost"
            disabled={!update.allowed}
            title={update.denied}
            onClick={() => {
              setDraft(body);
              setEditing(true);
            }}
          >
            <Pencil className="size-3.5" />
            Edit
          </Button>
        )}
      </div>
      {editing ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            update.run({ input: { ref: taskRef, body: draft } }, 'description saved', () =>
              setEditing(false),
            );
          }}
        >
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={Math.max(8, draft.split('\n').length + 1)}
            className={cn(inputClass, 'h-auto w-full py-2 font-mono text-xs')}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" busy={update.busy}>
              Save
            </Button>
          </div>
        </form>
      ) : body.trim() ? (
        <Prose text={body} />
      ) : (
        <p className="text-sm text-muted">Add a description…</p>
      )}
    </section>
  );
}

function Children({ task }: { task: Detail }) {
  const done = task.children.filter((child) => isClosed(child.status)).length;
  const total = task.children.length;
  const points = task.children.reduce((sum, child) => sum + (child.estimate ?? 0), 0);

  return (
    <section>
      <div className="mb-2 flex items-center gap-3">
        <h3 className="text-sm font-semibold">Child issues</h3>
        {total ? (
          <span className="text-xs text-muted">
            {done} of {total} done{points ? `, ${points} pts` : ''}
          </span>
        ) : null}
      </div>
      {total ? (
        <>
          <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-subtle">
            <div className="h-full bg-ok" style={{ width: `${(done / total) * 100}%` }} />
          </div>
          <ul className="divide-y divide-line rounded-md border border-line">
            {task.children.map((child) => (
              <li key={child.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                <TypeIcon type={child.type} />
                <TaskLink
                  to={`/tasks/${child.ref}`}
                  className={cn(
                    'font-mono text-xs text-accent hover:underline',
                    child.status === 'DONE' && 'line-through',
                  )}
                >
                  {child.ref}
                </TaskLink>
                <span className="min-w-0 flex-1 truncate">{child.title}</span>
                <PriorityIcon priority={child.priority} />
                {child.estimate !== null && child.estimate !== undefined ? (
                  <Estimate points={child.estimate} />
                ) : null}
                <span className="flex -space-x-1.5">
                  {child.assignees.slice(0, 3).map((a) => (
                    <Avatar key={`${a.kind}:${a.name}`} {...a} className="size-5" />
                  ))}
                </span>
                <StatusLozenge status={child.status} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-muted">
          No child issues yet; set this {TYPE_META[task.type]?.label.toLowerCase()} as the parent of
          a task.
        </p>
      )}
    </section>
  );
}

type Event = Detail['events'][number];

function describe(event: Event): React.ReactNode {
  const detail = (event.detail ?? {}) as Record<string, unknown>;
  const ref = (value: unknown) => (
    <TaskLink to={`/tasks/${value}`} className="font-mono text-xs text-accent hover:underline">
      {String(value)}
    </TaskLink>
  );
  switch (event.kind) {
    case 'CREATED':
      return 'created the issue';
    case 'STATUS':
      return (
        <>
          changed the status from {STATUS_LABEL[String(detail.from).toUpperCase()]} to{' '}
          <span className="text-fg">{STATUS_LABEL[String(detail.to).toUpperCase()]}</span>
        </>
      );
    case 'ASSIGNED':
    case 'UNASSIGNED':
      return (
        <>
          {event.kind === 'ASSIGNED' ? 'assigned' : 'unassigned'}{' '}
          {detail.kind === 'agent' ? 'agent ' : ''}
          <span className="text-fg">{String(detail.name)}</span>
        </>
      );
    case 'PARENT':
      return detail.to ? (
        <>moved it under {ref(detail.to)}</>
      ) : (
        <>removed it from {ref(detail.from)}</>
      );
    case 'LINK':
      return (
        <>
          {detail.action === 'remove' ? 'removed' : 'added'} {String(detail.kind)} link{' '}
          {typeof detail.url === 'string' && /^https?:\/\//.test(detail.url) ? (
            <External href={detail.url} className="font-mono text-xs">
              {String(detail.ref)}
            </External>
          ) : (
            <span className="font-mono text-xs">{String(detail.ref)}</span>
          )}
        </>
      );
    case 'RELATION': {
      const label =
        RELATION_LABEL[String(detail.kind)]?.[detail.direction === 'inward' ? 1 : 0] ??
        String(detail.kind);
      return (
        <>
          {detail.action === 'remove' ? 'removed' : 'added'}{' '}
          <span className="text-fg">{label}</span> {ref(detail.other)}
        </>
      );
    }
    case 'EDITED':
      return `changed the ${((detail.fields as string[] | undefined) ?? []).join(', ')}`;
    default:
      return event.kind.toLowerCase();
  }
}

const Who = ({ user, agent }: { user: string; agent?: string | null }) =>
  isAutomation(user) ? (
    <>
      <Zap className="mr-1 inline size-3.5 -translate-y-px text-warn" />
      <span className="font-medium text-fg">{agent || user}</span>
      {agent ? ' for automation' : null}
    </>
  ) : (
    <>
      {agent ? (
        <Bot className="mr-1 inline size-3.5 -translate-y-px text-accent" />
      ) : (
        <User className="mr-1 inline size-3.5 -translate-y-px" />
      )}
      <span className="font-medium text-fg">{agent || user}</span>
      {agent ? ` for ${user}` : null}
    </>
  );

function Activity({ task }: { task: Detail }) {
  const [tab, setTab] = useState<'comments' | 'history'>('comments');

  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">Activity</h3>
      <div className="mb-4 flex gap-1 border-b border-line text-sm">
        {(
          [
            ['comments', `Comments (${task.comments.length})`],
            ['history', 'History'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              '-mb-px border-b-2 px-3 py-1.5',
              tab === key
                ? 'border-accent font-medium text-fg'
                : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'comments' ? <Comments task={task} /> : <History events={task.events} />}
    </section>
  );
}

function Comments({ task }: { task: Detail }) {
  const add = useAction<TaskPageAddCommentMutation>(addComment, WRITE);
  const [draft, setDraft] = useState('');

  return (
    <div className="space-y-4">
      {add.allowed ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            add.run({ ref: task.ref, body: draft }, 'comment added', () => setDraft(''));
          }}
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a comment, in markdown"
            rows={3}
            className={cn(inputClass, 'h-auto w-full py-2 text-sm')}
          />
          <div className="flex justify-end">
            <Button variant="primary" type="submit" busy={add.busy} disabled={!draft.trim()}>
              Comment
            </Button>
          </div>
        </form>
      ) : null}
      {task.comments.length ? (
        <ol className="space-y-4">
          {[...task.comments].reverse().map((comment) => (
            <Comment key={comment.id} comment={comment} />
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted">No comments yet.</p>
      )}
    </div>
  );
}

function Comment({ comment }: { comment: Detail['comments'][number] }) {
  const edit = useAction<TaskPageEditCommentMutation>(editComment, WRITE);
  const remove = useAction<TaskPageDeleteCommentMutation>(deleteComment, WRITE);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);

  return (
    <li className="flex gap-3">
      <Avatar
        kind={isAutomation(comment.author) ? 'AUTOMATION' : comment.agent ? 'AGENT' : 'USER'}
        name={comment.agent || comment.author}
        className="mt-0.5 ring-0"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 text-sm text-muted">
          <span>
            <Who user={comment.author} agent={comment.agent} />
          </span>
          <span className="text-xs" title={absolute(comment.createdAt)}>
            {ago(comment.createdAt)}
          </span>
          {comment.updatedAt !== comment.createdAt ? (
            <span className="text-xs" title={absolute(comment.updatedAt)}>
              (edited)
            </span>
          ) : null}
        </div>
        {editing ? (
          <form
            className="mt-1 space-y-2"
            onSubmit={(event) => {
              event.preventDefault();
              edit.run({ id: comment.id, body: draft }, 'comment saved', () => setEditing(false));
            }}
          >
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={Math.max(3, draft.split('\n').length + 1)}
              className={cn(inputClass, 'h-auto w-full py-2 text-sm')}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" type="button" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" busy={edit.busy} disabled={!draft.trim()}>
                Save
              </Button>
            </div>
          </form>
        ) : (
          <>
            <Prose text={comment.body} className="mt-1" />
            {comment.editable && edit.allowed ? (
              <div className="mt-1 flex gap-3 text-xs text-muted">
                <button
                  type="button"
                  className="hover:text-fg"
                  onClick={() => {
                    setDraft(comment.body);
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 hover:text-bad"
                  onClick={() => {
                    if (window.confirm('Delete this comment?')) {
                      remove.run({ id: comment.id }, 'comment deleted');
                    }
                  }}
                >
                  <Trash2 className="size-3" />
                  Delete
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}

function History({ events }: { events: readonly Event[] }) {
  return (
    <ol className="space-y-3">
      {events.map((event) => {
        const [user, agent] = event.actor.split('/');
        return (
          <li key={event.id} className="flex items-baseline gap-3 text-sm">
            <p className="min-w-0 flex-1 text-muted">
              <Who user={user!} agent={agent} /> {describe(event)}
            </p>
            <span className="shrink-0 text-xs text-muted" title={absolute(event.createdAt)}>
              {ago(event.createdAt)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-3">
    <dt className="pt-1.5 text-xs text-muted">{label}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

function Details({ task }: { task: Detail }) {
  const update = useAction<TaskPageUpdateMutation>(updateTask, WRITE);
  const save = (
    input: Omit<TaskPageUpdateMutation['variables']['input'], 'ref'>,
    message: string,
  ) => update.run({ input: { ref: task.ref, ...input } }, message);

  return (
    <Card title="Details">
      <dl className="space-y-3 p-4 text-sm">
        <Row label="Assignees">
          <Assignees taskRef={task.ref} assignees={task.assignees} />
        </Row>
        <Row label="Labels">
          <Labels
            labels={task.labels}
            disabled={!update.allowed}
            onChange={(labels) => save({ labels }, 'labels saved')}
          />
        </Row>
        <Row label="Applications">
          <Applications
            applications={task.applications}
            disabled={!update.allowed}
            onChange={(applications) => save({ applications }, 'applications saved')}
          />
        </Row>
        <Row label="Priority">
          <div className="flex items-center gap-1.5">
            <PriorityIcon priority={task.priority} />
            <select
              value={task.priority}
              disabled={!update.allowed}
              onChange={(e) => save({ priority: e.target.value as Priority }, 'priority saved')}
              className={cn(inputClass, 'min-w-0 flex-1')}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p]!.label}
                </option>
              ))}
            </select>
          </div>
        </Row>
        <Row label="Type">
          <div className="flex items-center gap-1.5">
            <TypeIcon type={task.type} />
            <select
              value={task.type}
              disabled={!update.allowed}
              onChange={(e) => save({ type: e.target.value as TaskType }, 'type saved')}
              className={cn(inputClass, 'min-w-0 flex-1')}
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_META[t]!.label}
                </option>
              ))}
            </select>
          </div>
        </Row>
        <Row label="Parent">
          <ParentField task={task} disabled={!update.allowed} onSave={save} />
        </Row>
        <Row label="Due date">
          <input
            type="date"
            key={task.dueDate ?? ''}
            defaultValue={task.dueDate ?? ''}
            disabled={!update.allowed}
            onChange={(e) => save({ dueDate: e.target.value || null }, 'due date saved')}
            className={cn(
              inputClass,
              'w-full',
              dueState(task.dueDate, task.status) === 'overdue' && 'border-bad/60 text-bad',
            )}
          />
        </Row>
        <Row label="Story points">
          <input
            type="number"
            min={0}
            key={task.estimate ?? ''}
            defaultValue={task.estimate ?? ''}
            disabled={!update.allowed}
            onBlur={(e) => {
              const value = e.target.value === '' ? null : Number(e.target.value);
              if (value !== (task.estimate ?? null)) {
                save({ estimate: value }, 'estimate saved');
              }
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            placeholder="None"
            className={cn(inputClass, 'w-full')}
          />
        </Row>
        {task.releases.length ? (
          <Row label="Released in">
            <ul className="space-y-1 pt-1">
              {task.releases.map((release) => (
                <li key={release.id} className="flex items-baseline justify-between gap-2">
                  <NavLink to={releasePath(release.id)} className="truncate hover:underline">
                    {release.name}
                  </NavLink>
                  <span className="shrink-0 text-xs text-muted" title={absolute(release.createdAt)}>
                    {ago(release.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        <div className="space-y-1 border-t border-line pt-3 text-xs text-muted">
          <p title={absolute(task.createdAt)}>
            Created {ago(task.createdAt)} by {task.createdBy}
          </p>
          <p title={absolute(task.updatedAt)}>Updated {ago(task.updatedAt)}</p>
        </div>
      </dl>
    </Card>
  );
}

function ParentField({
  task,
  disabled,
  onSave,
}: {
  task: Detail;
  disabled: boolean;
  onSave: (input: { parent: string | null }, message: string) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <TaskPicker
        autoFocus
        board={task.board.key}
        exclude={[task.ref, ...(task.parent ? [task.parent.ref] : [])]}
        prefer="EPIC"
        placeholder="search for a parent"
        onPick={(ref) => {
          onSave({ parent: ref }, 'parent saved');
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="flex min-h-8 items-center gap-2">
      {task.parent ? (
        <TaskLink
          to={`/tasks/${task.parent.ref}`}
          className="inline-flex min-w-0 items-center gap-1.5 hover:underline"
          title={task.parent.title}
        >
          <TypeIcon type={task.parent.type} />
          <span className="font-mono text-xs">{task.parent.ref}</span>
          <span className="truncate">{task.parent.title}</span>
        </TaskLink>
      ) : (
        <span className="text-muted">None</span>
      )}
      {disabled ? null : (
        <span className="ml-auto flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-muted hover:text-fg"
            aria-label="change parent"
          >
            <Pencil className="size-3.5" />
          </button>
          {task.parent ? (
            <button
              type="button"
              onClick={() => onSave({ parent: null }, 'parent removed')}
              className="text-muted hover:text-bad"
              aria-label="remove parent"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </span>
      )}
    </div>
  );
}

export function Labels({
  labels,
  disabled,
  onChange,
}: {
  labels: readonly string[];
  disabled: boolean;
  onChange: (labels: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const next = draft
      .split(',')
      .map((label) => label.trim().toLowerCase())
      .filter((label) => label && !labels.includes(label));
    setDraft('');
    if (next.length) {
      onChange([...labels, ...next]);
    }
  };

  return (
    <div className="space-y-2">
      {labels.length ? (
        <div className="flex flex-wrap gap-1">
          {labels.map((label) => (
            <LabelBadge
              key={label}
              label={label}
              onRemove={disabled ? undefined : () => onChange(labels.filter((l) => l !== label))}
            />
          ))}
        </div>
      ) : null}
      {disabled ? (
        labels.length ? null : (
          <span className="text-muted">None</span>
        )
      ) : (
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={labels.length ? 'Add label' : 'None; type to add'}
          className={cn(inputClass, 'h-7 w-full text-xs')}
        />
      )}
    </div>
  );
}

export function Applications({
  applications,
  disabled,
  onChange,
}: {
  applications: readonly { readonly name: string; readonly deleted: boolean }[];
  disabled: boolean;
  onChange: (applications: string[]) => void;
}) {
  const names = applications.map((app) => app.name);

  return (
    <div className="space-y-2">
      {applications.length ? (
        <div className="flex flex-wrap gap-1">
          {applications.map((app) => {
            const badge = (
              <AppBadge
                name={app.name}
                deleted={app.deleted}
                onRemove={
                  disabled ? undefined : () => onChange(names.filter((other) => other !== app.name))
                }
              />
            );
            return app.deleted ? (
              <span key={app.name} className="max-w-full">
                {badge}
              </span>
            ) : (
              <NavLink
                key={app.name}
                to={`/apps/${app.name}`}
                className="max-w-full hover:underline"
              >
                {badge}
              </NavLink>
            );
          })}
        </div>
      ) : null}
      {disabled ? (
        applications.length ? null : (
          <span className="text-muted">None</span>
        )
      ) : (
        <ErrorBoundary fallback={() => null}>
          <AppPicker
            exclude={names}
            placeholder={applications.length ? 'Add application' : 'None; pick an app'}
            onPick={(name) => onChange([...names, name])}
          />
        </ErrorBoundary>
      )}
    </div>
  );
}

function Assignees({ taskRef, assignees }: { taskRef: string; assignees: Detail['assignees'] }) {
  const me = useMe();
  const add = useAction<TaskPageAssignMutation>(assign, WRITE);
  const remove = useAction<TaskPageUnassignMutation>(unassign, WRITE);
  const assignedToMe = assignees.some((a) => a.kind === 'USER' && a.name === me.username);

  return (
    <div className="space-y-2">
      {assignees.length ? (
        <div className="flex flex-wrap gap-1.5">
          {assignees.map((a) => (
            <span key={`${a.kind}:${a.name}`} title={`assigned by ${a.assignedBy}`}>
              <AssigneeChip
                kind={a.kind}
                name={a.name}
                onRemove={
                  remove.allowed
                    ? () =>
                        remove.run(
                          {
                            ref: taskRef,
                            assignee: { kind: a.kind as 'USER' | 'AGENT', name: a.name },
                          },
                          `unassigned ${a.name}`,
                        )
                    : undefined
                }
              />
            </span>
          ))}
        </div>
      ) : (
        <p className="pt-1.5 text-muted">Unassigned</p>
      )}
      {add.allowed ? (
        <div className="flex items-center gap-2">
          <Suspense
            fallback={
              <select disabled className={cn(inputClass, 'h-7 min-w-0 flex-1 text-xs')}>
                <option>Loading…</option>
              </select>
            }
          >
            <AssigneePicker
              assigned={assignees}
              onPick={(assignee) =>
                add.run({ ref: taskRef, assignee }, `assigned ${assignee.name}`)
              }
            />
          </Suspense>
          {assignedToMe ? null : (
            <button
              type="button"
              className="shrink-0 text-xs text-accent hover:underline"
              onClick={() => add.run({ ref: taskRef, assignee: null }, 'assigned to you')}
            >
              Assign to me
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function AssigneePicker({
  assigned,
  onPick,
}: {
  assigned: Detail['assignees'];
  onPick: (assignee: { kind: 'USER' | 'AGENT'; name: string }) => void;
}) {
  const { tasksUsers } = useLazyLoadQuery<TaskPageUsersQuery>(
    usersQuery,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  const taken = new Set(assigned.map((a) => `${a.kind}:${a.name}`));
  const free = (tasksUsers ?? []).filter((user) => !taken.has(`${user.kind}:${user.name}`));
  const groups = [
    { label: 'People', users: free.filter((user) => user.kind === 'USER') },
    { label: 'Agents', users: free.filter((user) => user.kind === 'AGENT') },
  ].filter((group) => group.users.length);

  return (
    <select
      value=""
      disabled={!free.length}
      onChange={(e) => {
        const [kind, ...name] = e.target.value.split(':');
        if (kind === 'USER' || kind === 'AGENT') {
          onPick({ kind, name: name.join(':') });
        }
      }}
      className={cn(inputClass, 'h-7 min-w-0 flex-1 text-xs')}
    >
      <option value="">{free.length ? 'Add assignee…' : 'Everyone is assigned'}</option>
      {groups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.users.map((user) => (
            <option key={`${user.kind}:${user.name}`} value={`${user.kind}:${user.name}`}>
              {user.displayName ? `${user.displayName} (${user.name})` : user.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

type Relation = Detail['relations'][number];

const RELATION_LABEL: Record<string, readonly [string, string]> = {
  blocks: ['blocked by', 'blocks'],
  duplicates: ['duplicates', 'duplicated by'],
  relates: ['relates to', 'relates to'],
  caused_by: ['caused by', 'causes'],
  clones: ['clones', 'cloned by'],
};

const RELATION_CHOICES: readonly { label: string; kind: TasksRelationKind; outward: boolean }[] = [
  { label: 'blocked by', kind: 'BLOCKS', outward: true },
  { label: 'blocks', kind: 'BLOCKS', outward: false },
  { label: 'duplicates', kind: 'DUPLICATES', outward: true },
  { label: 'duplicated by', kind: 'DUPLICATES', outward: false },
  { label: 'relates to', kind: 'RELATES', outward: true },
  { label: 'caused by', kind: 'CAUSED_BY', outward: true },
  { label: 'causes', kind: 'CAUSED_BY', outward: false },
];

function relationArgs(kind: TasksRelationKind, outward: boolean, self: string, other: string) {
  const subject = kind === 'BLOCKS' ? !outward : outward;
  return subject ? { ref: self, kind, other } : { ref: other, kind, other: self };
}

function Relations({
  taskRef,
  board,
  relations,
  onChange,
}: {
  taskRef: string;
  board: string;
  relations: readonly Relation[];
  onChange: () => void;
}) {
  const add = useAction<TaskPageRelateMutation>(relate, WRITE);
  const remove = useAction<TaskPageUnrelateMutation>(unrelate, WRITE);
  const [choice, setChoice] = useState(0);
  const picked = RELATION_CHOICES[choice]!;

  const groups = new Map<string, Relation[]>();
  for (const relation of relations) {
    groups.set(relation.label, [...(groups.get(relation.label) ?? []), relation]);
  }

  return (
    <Card title="Relations">
      <div className="space-y-3 p-4">
        {groups.size ? (
          [...groups].map(([label, rows]) => (
            <div key={label}>
              <h4 className="mb-1.5 text-xs text-muted first-letter:uppercase">{label}</h4>
              <ul className="space-y-1.5">
                {rows.map((relation) => (
                  <li
                    key={`${relation.kind}:${relation.direction}:${relation.task.id}`}
                    className="flex items-center gap-2 text-sm"
                  >
                    <StatusDot status={relation.task.status} />
                    <TaskLink
                      to={`/tasks/${relation.task.ref}`}
                      className="font-mono text-xs text-accent hover:underline"
                    >
                      {relation.task.ref}
                    </TaskLink>
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate',
                        isClosed(relation.task.status) && 'text-muted line-through',
                      )}
                    >
                      {relation.task.title}
                    </span>
                    {remove.allowed ? (
                      <button
                        type="button"
                        onClick={() =>
                          remove.run(
                            relationArgs(
                              relation.kind,
                              relation.direction === 'OUTWARD',
                              taskRef,
                              relation.task.ref,
                            ),
                            `no longer ${relation.label} ${relation.task.ref}`,
                            onChange,
                          )
                        }
                        className="text-muted hover:text-bad"
                        aria-label="remove relation"
                      >
                        <X className="size-3.5" />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">No related issues.</p>
        )}
        {add.allowed ? (
          <div className="flex gap-2">
            <select
              value={choice}
              onChange={(e) => setChoice(Number(e.target.value))}
              className={cn(inputClass, 'w-32 px-1')}
              aria-label="relation"
            >
              {RELATION_CHOICES.map((option, index) => (
                <option key={option.label} value={index}>
                  {option.label}
                </option>
              ))}
            </select>
            <TaskPicker
              board={board}
              exclude={[taskRef]}
              placeholder="search for a task"
              onPick={(ref) =>
                add.run(
                  relationArgs(picked.kind, picked.outward, taskRef, ref),
                  `${picked.label} ${ref}`,
                  onChange,
                )
              }
            />
          </div>
        ) : null}
      </div>
    </Card>
  );
}

const FINISHED_RUNS = ['success', 'failure', 'cancelled', 'skipped'];
const RUN_POLL_MS = 15_000;

function Runs({ runs }: { runs: NonNullable<Detail['workflowRuns']> }) {
  return (
    <Card title="CI runs">
      <ul className="divide-y divide-line">
        {runs.map((run) => (
          <li key={run.id} className="space-y-1 px-4 py-2 text-sm">
            <div className="flex items-center gap-2">
              <External href={run.url} className="min-w-0 flex-1 truncate font-mono text-xs">
                {run.workflow} #{run.number}
              </External>
              <Pill health={runHealth(run.status)}>{run.status}</Pill>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="font-mono">{shortSha(run.sha)}</span>
              <span className="min-w-0 flex-1 truncate" title={run.title}>
                {run.title}
              </span>
              {run.startedAt ? (
                <span title={absolute(run.startedAt)}>{ago(run.startedAt)}</span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Links({ taskRef, links }: { taskRef: string; links: Detail['links'] }) {
  const add = useAction<TaskPageAddLinkMutation>(addLink, WRITE);
  const remove = useAction<TaskPageRemoveLinkMutation>(removeLink, WRITE);
  const [kind, setKind] = useState<(typeof LINK_KINDS)[number]>('PR');
  const [role, setRole] = useState<'WORK' | 'CAUSE'>('WORK');
  const [target, setTarget] = useState('');

  return (
    <Card title="Links">
      <div className="space-y-3 p-4">
        {links.length ? (
          <ul className="space-y-1.5">
            {links.map((link) => {
              const label = link.title || link.ref;
              return (
                <li key={link.id} className="flex items-center gap-2 text-sm">
                  <Tag className="shrink-0">{link.kind.toLowerCase()}</Tag>
                  {link.role === 'CAUSE' ? <Tag className="shrink-0 text-bad">cause</Tag> : null}
                  <span className="min-w-0 flex-1 truncate" title={link.ref}>
                    {link.url ? (
                      <External href={link.url} className="font-mono text-xs">
                        {label}
                      </External>
                    ) : (
                      <span className="font-mono text-xs">{label}</span>
                    )}
                  </span>
                  {remove.allowed ? (
                    <button
                      type="button"
                      onClick={() => remove.run({ id: link.id }, 'link removed')}
                      className="text-muted hover:text-bad"
                      aria-label="remove link"
                    >
                      <X className="size-3.5" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">No links.</p>
        )}
        {add.allowed ? (
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const value = target.trim();
              const url = /^https?:\/\//.test(value) ? value : null;
              add.run({ ref: taskRef, link: { kind, role, ref: value, url } }, 'link added', () =>
                setTarget(''),
              );
            }}
          >
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as (typeof LINK_KINDS)[number])}
              className={cn(inputClass, 'w-20 px-1')}
            >
              {LINK_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k.toLowerCase()}
                </option>
              ))}
            </select>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'WORK' | 'CAUSE')}
              className={cn(inputClass, 'w-20 px-1')}
              aria-label="role"
              title="work done for the task, or what caused it"
            >
              <option value="WORK">work</option>
              <option value="CAUSE">cause</option>
            </select>
            <input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="sha, #12, url…"
              className={cn(inputClass, 'min-w-0 flex-1')}
            />
            <Button type="submit" busy={add.busy} disabled={!target.trim()}>
              <Link2 className="size-4" />
            </Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}
