import { ChevronDown, ChevronRight, Columns3, List, Plus, Search, Settings, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { Button, Card, Empty } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { inputClass } from '../flags/flags';
import type { TasksPageCreateAgentMutation } from './__generated__/TasksPageCreateAgentMutation.graphql';
import type { TasksPageCreateBoardMutation } from './__generated__/TasksPageCreateBoardMutation.graphql';
import type { TasksPageCreateTaskMutation } from './__generated__/TasksPageCreateTaskMutation.graphql';
import type { TasksPageMoveMutation } from './__generated__/TasksPageMoveMutation.graphql';
import type { TasksPageQuery } from './__generated__/TasksPageQuery.graphql';
import type { TasksPageUpdateBoardMutation } from './__generated__/TasksPageUpdateBoardMutation.graphql';
import type { TasksPageUpdateUserMutation } from './__generated__/TasksPageUpdateUserMutation.graphql';
import {
  Avatar,
  type DropSide,
  Header,
  NoAccess,
  PriorityIcon,
  StatusDot,
  TaskCard,
  TypeIcon,
} from './parts';
import {
  byRank,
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
import { TaskList } from './TaskList';

const moveTask = graphql`
  mutation TasksPageMoveMutation(
    $ref: String!
    $status: TasksStatus
    $after: String
    $before: String
  ) {
    tasksMoveTask(ref: $ref, status: $status, after: $after, before: $before) {
      ...task_card
    }
  }
`;

const createTask = graphql`
  mutation TasksPageCreateTaskMutation($input: TasksCreateTaskInput!) {
    tasksCreateTask(input: $input) {
      ref
    }
  }
`;

const createBoard = graphql`
  mutation TasksPageCreateBoardMutation($input: TasksCreateBoardInput!) {
    tasksCreateBoard(input: $input) {
      key
    }
  }
`;

const createAgent = graphql`
  mutation TasksPageCreateAgentMutation($input: TasksCreateAgentInput!) {
    tasksCreateAgent(input: $input) {
      kind
      name
    }
  }
`;

const updateUser = graphql`
  mutation TasksPageUpdateUserMutation($input: TasksUpdateUserInput!) {
    tasksUpdateUser(input: $input) {
      kind
      name
      displayName
      disabled
    }
  }
`;

const updateBoard = graphql`
  mutation TasksPageUpdateBoardMutation($input: TasksUpdateBoardInput!) {
    tasksUpdateBoard(input: $input) {
      id
      key
      name
      repo
    }
  }
`;

type Group = 'none' | 'epic' | 'assignee' | 'priority';

export function TasksPage({ board }: { board?: string }) {
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);

  const data = useLazyLoadQuery<TasksPageQuery>(
    graphql`
      query TasksPageQuery($board: String!, $hasBoard: Boolean!) {
        tasksUsers(includeDisabled: true) {
          kind
          name
          displayName
          disabled
        }
        tasksBoards {
          id
          key
          name
          repo
        }
        tasksTasks(filter: { board: $board }, first: 500) @include(if: $hasBoard) {
          totalCount
          edges {
            node {
              id
              ref
              type
              title
              body
              status
              priority
              labels
              rank
              estimate
              dueDate
              updatedAt
              blocked
              parent {
                ref
                title
                type
              }
              assignees {
                kind
                name
              }
              ...task_card
            }
          }
        }
      }
    `,
    { board: board ?? '', hasBoard: Boolean(board) },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.tasksBoards) {
    return (
      <Shell>
        <NoAccess />
      </Shell>
    );
  }

  if (!board) {
    const first = data.tasksBoards[0];
    return first ? (
      <Navigate to={`/tasks/${first.key}`} replace />
    ) : (
      <Shell>
        <NewBoard />
      </Shell>
    );
  }

  const current = data.tasksBoards.find((b) => b.key === board);
  if (!current) {
    return (
      <Shell>
        <Card>
          <Empty>No board {board}.</Empty>
        </Card>
      </Shell>
    );
  }

  return (
    <Board
      board={current}
      boards={data.tasksBoards}
      users={data.tasksUsers ?? []}
      tasks={data.tasksTasks?.edges.map((edge) => edge.node) ?? []}
      refresh={refresh}
    />
  );
}

type BoardUser = NonNullable<TasksPageQuery['response']['tasksUsers']>[number];

type BoardTask = NonNullable<TasksPageQuery['response']['tasksTasks']>['edges'][number]['node'];

interface Lane {
  key: string;
  title: React.ReactNode;
  tasks: BoardTask[];
}

interface Target {
  status: Status;
  lane: string;
  ref?: string;
  side?: DropSide;
}

function lanesOf(group: Group, tasks: BoardTask[], epics: BoardTask[]): Lane[] {
  switch (group) {
    case 'none':
      return [{ key: 'all', title: null, tasks }];
    case 'epic': {
      const lanes: Lane[] = epics.map((epic) => ({
        key: epic.ref,
        title: (
          <>
            <TypeIcon type="EPIC" />
            <span className="font-mono text-xs text-muted">{epic.ref}</span>
            {epic.title}
          </>
        ),
        tasks: tasks.filter((task) => task.parent?.ref === epic.ref),
      }));
      const known = new Set(epics.map((epic) => epic.ref));
      lanes.push({
        key: 'none',
        title: 'No epic',
        tasks: tasks.filter((task) => !task.parent || !known.has(task.parent.ref)),
      });
      return lanes.filter((lane) => lane.tasks.length || lane.key !== 'none');
    }
    case 'assignee': {
      const names = [
        ...new Set(tasks.flatMap((task) => task.assignees.map((a) => `${a.kind}:${a.name}`))),
      ].sort();
      const lanes: Lane[] = names.map((key) => {
        const [kind, ...rest] = key.split(':');
        const name = rest.join(':');
        return {
          key,
          title: (
            <>
              <Avatar kind={kind!} name={name} className="size-5 ring-0" />
              {name}
            </>
          ),
          tasks: tasks.filter((task) => {
            const first = task.assignees[0];
            return first && `${first.kind}:${first.name}` === key;
          }),
        };
      });
      lanes.push({
        key: 'none',
        title: 'Unassigned',
        tasks: tasks.filter((task) => !task.assignees.length),
      });
      return lanes.filter((lane) => lane.tasks.length);
    }
    case 'priority':
      return PRIORITIES.map((priority) => ({
        key: priority,
        title: (
          <>
            <PriorityIcon priority={priority} />
            {PRIORITY_META[priority]!.label}
          </>
        ),
        tasks: tasks.filter((task) => task.priority === priority),
      })).filter((lane) => lane.tasks.length);
  }
}

function Board({
  board,
  boards,
  users,
  tasks,
  refresh,
}: {
  board: { key: string; name: string; repo: string | null | undefined };
  boards: readonly { key: string; name: string }[];
  users: readonly BoardUser[];
  tasks: readonly BoardTask[];
  refresh: () => void;
}) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'list' ? 'list' : 'board';
  const [search, setSearch] = useState('');
  const [assignee, setAssignee] = useState('');
  const [label, setLabel] = useState('');
  const [type, setType] = useState<TaskType | ''>('');
  const [group, setGroup] = useState<Group>('none');
  const [cancelled, setCancelled] = useState(false);
  const [creating, setCreating] = useState(false);
  const [settings, setSettings] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [dragging, setDragging] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const move = useAction<TasksPageMoveMutation>(moveTask, WRITE);
  useBoardEvents(board.key, refresh);

  const sorted = useMemo(() => [...tasks].sort(byRank), [tasks]);
  const epics = useMemo(() => sorted.filter((task) => task.type === 'EPIC'), [sorted]);
  const assignees = useMemo(() => {
    const assigned = new Set(
      tasks.flatMap((task) => task.assignees.map((a) => `${a.kind}:${a.name}`)),
    );
    return users.filter((user) => !user.disabled || assigned.has(`${user.kind}:${user.name}`));
  }, [users, tasks]);
  const labels = useMemo(() => [...new Set(tasks.flatMap((task) => task.labels))].sort(), [tasks]);

  const needle = search.trim().toLowerCase();
  const shown = sorted.filter(
    (task) =>
      (type ? task.type === type : task.type !== 'EPIC') &&
      (!needle ||
        task.title.toLowerCase().includes(needle) ||
        task.ref.includes(needle) ||
        task.body.toLowerCase().includes(needle)) &&
      (!assignee || task.assignees.some((a) => `${a.kind}:${a.name}` === assignee)) &&
      (!label || task.labels.includes(label)),
  );
  const columns = STATUSES.filter((status) => cancelled || status !== 'CANCELLED');
  const lanes = lanesOf(group, shown, epics);

  const endDrag = () => {
    setDragging(null);
    setTarget(null);
  };

  const drop = (list: BoardTask[]) => {
    const ref = dragging;
    const at = target;
    endDrag();
    const task = tasks.find((t) => t.ref === ref);
    if (!ref || !task || !at || !move.allowed) {
      return;
    }

    const others = list.filter((t) => t.ref !== ref);
    let after: string | undefined;
    let before: string | undefined;
    const index = at.ref ? others.findIndex((t) => t.ref === at.ref) : -1;
    if (index >= 0 && at.side === 'before') {
      before = others[index]!.ref;
      after = others[index - 1]?.ref;
    } else if (index >= 0) {
      after = others[index]!.ref;
      before = others[index + 1]?.ref;
    } else {
      after = others.at(-1)?.ref;
    }

    const status = task.status === at.status ? undefined : at.status;
    const ranked = after !== undefined || before !== undefined;
    const current = list.findIndex((t) => t.ref === ref);
    const unchanged =
      !status &&
      current >= 0 &&
      list[current - 1]?.ref === after &&
      (before === undefined || list[current + 1]?.ref === before);
    if (unchanged || (!status && !ranked)) {
      return;
    }
    move.run(
      { ref, status, after, before },
      status ? `${ref} moved to ${STATUS_LABEL[status]}` : `${ref} reordered`,
    );
  };

  const points = (list: BoardTask[]) => list.reduce((sum, task) => sum + (task.estimate ?? 0), 0);

  return (
    <div>
      <Header
        title={
          boards.length > 1 ? (
            <select
              value={board.key}
              onChange={(e) => navigate(`/tasks/${e.target.value}`)}
              className="rounded-md bg-transparent text-xl font-semibold tracking-tight outline-none"
            >
              {boards.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.name}
                </option>
              ))}
            </select>
          ) : (
            board.name
          )
        }
        actions={
          <>
            <Button
              variant="ghost"
              disabled={!move.allowed}
              onClick={() => setSettings((s) => !s)}
              title="board settings"
            >
              <Settings className="size-4" />
            </Button>
            <Button
              variant="primary"
              disabled={!move.allowed}
              title={move.denied}
              onClick={() => setCreating((c) => !c)}
            >
              {creating ? <X className="size-4" /> : <Plus className="size-4" />}
              {creating ? 'Cancel' : 'Create'}
            </Button>
          </>
        }
      />
      <div className="mx-auto max-w-[1800px] space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-8 overflow-hidden rounded-md border border-line bg-panel text-sm">
            {(
              [
                ['board', 'Board', Columns3],
                ['list', 'List', List],
              ] as const
            ).map(([key, name, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setParams(
                    (current) => {
                      const next = new URLSearchParams(current);
                      if (key === 'list') {
                        next.set('view', 'list');
                      } else {
                        next.delete('view');
                      }
                      return next;
                    },
                    { replace: true },
                  )
                }
                className={cn(
                  'flex items-center gap-1.5 px-2.5',
                  view === key ? 'bg-subtle font-medium text-fg' : 'text-muted hover:text-fg',
                )}
              >
                <Icon className="size-4" />
                {name}
              </button>
            ))}
          </div>
          <label className="flex h-8 w-64 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm">
            <Search className="size-4 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this board"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            />
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TaskType | '')}
            className={inputClass}
          >
            <option value="">All but epics</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_META[t]!.label}
              </option>
            ))}
          </select>
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className={inputClass}
          >
            <option value="">Anyone</option>
            {(['USER', 'AGENT'] as const).map((kind) => (
              <optgroup key={kind} label={kind === 'USER' ? 'People' : 'Agents'}>
                {assignees
                  .filter((user) => user.kind === kind)
                  .map((user) => (
                    <option key={`${kind}:${user.name}`} value={`${kind}:${user.name}`}>
                      {user.displayName ? `${user.displayName} (${user.name})` : user.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <select value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass}>
            <option value="">Any label</option>
            {labels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-sm text-muted">
            Group by
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value as Group)}
              className={inputClass}
            >
              <option value="none">None</option>
              <option value="epic">Epic</option>
              <option value="assignee">Assignee</option>
              <option value="priority">Priority</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-sm text-muted">
            <input
              type="checkbox"
              checked={cancelled}
              onChange={(e) => setCancelled(e.target.checked)}
            />
            Cancelled
          </label>
        </div>

        {settings ? (
          <>
            <BoardSettings board={board} onDone={() => setSettings(false)} />
            <Agents agents={users.filter((user) => user.kind === 'AGENT')} onChange={refresh} />
          </>
        ) : null}

        {creating ? (
          <NewTask
            board={board.key}
            epics={epics}
            onDone={() => {
              setCreating(false);
              refresh();
            }}
          />
        ) : null}

        {view === 'list' ? (
          <TaskList
            groups={lanes.map((lane) => ({
              ...lane,
              tasks: lane.tasks.filter((task) => columns.includes(task.status as Status)),
            }))}
            showEpic={group !== 'epic'}
            onStatus={
              move.allowed
                ? (ref, status) =>
                    move.run({ ref, status }, `${ref} moved to ${STATUS_LABEL[status]}`)
                : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(15rem, 1fr))` }}
            >
              {columns.map((status) => {
                const list = shown.filter((task) => task.status === status);
                const total = points(list);
                return (
                  <header
                    key={status}
                    className="flex items-center gap-2 rounded-md bg-subtle/60 px-3 py-2 text-xs font-semibold tracking-wide text-muted uppercase"
                  >
                    <StatusDot status={status} />
                    {STATUS_LABEL[status]}
                    <span className="font-mono">{list.length}</span>
                    {total ? (
                      <span className="ml-auto font-mono normal-case" title="story points">
                        {total} pts
                      </span>
                    ) : null}
                  </header>
                );
              })}
            </div>

            {lanes.map((lane) => {
              const closed = collapsed.has(lane.key);
              return (
                <div key={lane.key} className="mt-3">
                  {lane.title !== null ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsed((set) => {
                          const next = new Set(set);
                          if (next.has(lane.key)) {
                            next.delete(lane.key);
                          } else {
                            next.add(lane.key);
                          }
                          return next;
                        })
                      }
                      className="mb-2 flex items-center gap-2 text-sm font-medium"
                    >
                      {closed ? (
                        <ChevronRight className="size-4 text-muted" />
                      ) : (
                        <ChevronDown className="size-4 text-muted" />
                      )}
                      {lane.title}
                      <span className="text-xs font-normal text-muted">
                        {lane.tasks.length} {lane.tasks.length === 1 ? 'issue' : 'issues'}
                      </span>
                    </button>
                  ) : null}
                  {closed ? null : (
                    <div
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: `repeat(${columns.length}, minmax(15rem, 1fr))`,
                      }}
                    >
                      {columns.map((status) => {
                        const list = lane.tasks.filter((task) => task.status === status);
                        const here = target?.status === status && target.lane === lane.key;
                        return (
                          <section
                            key={status}
                            onDragOver={(event) => {
                              if (!dragging) {
                                return;
                              }
                              event.preventDefault();
                              if (!here || (!list.length && target?.ref)) {
                                setTarget({ status, lane: lane.key });
                              }
                            }}
                            onDrop={(event) => {
                              event.preventDefault();
                              drop(list);
                            }}
                            className={cn(
                              'flex max-h-[calc(100vh-13rem)] min-h-32 flex-col gap-2 overflow-y-auto rounded-md bg-subtle/30 p-1.5 transition-colors',
                              here && 'bg-accent/5 ring-1 ring-accent/40',
                            )}
                          >
                            {list.map((task) => (
                              <TaskCard
                                key={task.id}
                                task={task}
                                showEpic={group !== 'epic'}
                                draggable={move.allowed}
                                onDragStart={setDragging}
                                onDragEnd={endDrag}
                                onDragOver={(ref, side) => {
                                  if (
                                    dragging &&
                                    (target?.ref !== ref ||
                                      target.side !== side ||
                                      target.status !== status ||
                                      target.lane !== lane.key)
                                  ) {
                                    setTarget({ status, lane: lane.key, ref, side });
                                  }
                                }}
                                indicator={
                                  here && target?.ref === task.ref && dragging !== task.ref
                                    ? target.side
                                    : null
                                }
                              />
                            ))}
                          </section>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function NewTask({
  board,
  epics,
  onDone,
}: {
  board: string;
  epics: readonly BoardTask[];
  onDone: () => void;
}) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState<TaskType>('TASK');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [parent, setParent] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimate, setEstimate] = useState('');
  const [labels, setLabels] = useState('');
  const [status, setStatus] = useState<Status>('TODO');
  const create = useAction<TasksPageCreateTaskMutation>(createTask, WRITE);

  return (
    <Card title="Create issue">
      <form
        className="grid gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.run(
            {
              input: {
                board,
                title,
                body,
                type,
                status,
                priority,
                parent: parent || null,
                dueDate: dueDate || null,
                estimate: estimate === '' ? null : Number(estimate),
                labels: labels
                  .split(',')
                  .map((l) => l.trim())
                  .filter(Boolean),
              },
            },
            'issue created',
            (response) => {
              onDone();
              navigate(`/tasks/${response.tasksCreateTask.ref}`);
            },
          );
        }}
      >
        <div className="flex gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TaskType)}
            className={cn(inputClass, 'w-32')}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_META[t]!.label}
              </option>
            ))}
          </select>
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summary"
            className={cn(inputClass, 'flex-1')}
          />
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Description, in markdown"
          rows={5}
          className={cn(inputClass, 'h-auto py-1.5 font-mono text-xs')}
        />
        <div className="flex flex-wrap items-end gap-3">
          <Labeled label="Status">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              className={inputClass}
            >
              {STATUSES.filter((s) => s !== 'CANCELLED').map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </Labeled>
          <Labeled label="Priority">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className={inputClass}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p]!.label}
                </option>
              ))}
            </select>
          </Labeled>
          {type !== 'EPIC' ? (
            <Labeled label="Epic">
              <select
                value={parent}
                onChange={(e) => setParent(e.target.value)}
                className={cn(inputClass, 'max-w-56')}
              >
                <option value="">None</option>
                {epics.map((epic) => (
                  <option key={epic.ref} value={epic.ref}>
                    {epic.ref} {epic.title}
                  </option>
                ))}
              </select>
            </Labeled>
          ) : null}
          <Labeled label="Due">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </Labeled>
          <Labeled label="Points">
            <input
              type="number"
              min={0}
              value={estimate}
              onChange={(e) => setEstimate(e.target.value)}
              className={cn(inputClass, 'w-20')}
            />
          </Labeled>
          <Labeled label="Labels">
            <input
              value={labels}
              onChange={(e) => setLabels(e.target.value)}
              placeholder="comma separated"
              className={cn(inputClass, 'w-56')}
            />
          </Labeled>
          <Button variant="primary" type="submit" busy={create.busy} className="ml-auto">
            Create
          </Button>
        </div>
      </form>
    </Card>
  );
}

const Labeled = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="grid gap-1 text-xs text-muted">
    {label}
    {children}
  </label>
);

function BoardSettings({
  board,
  onDone,
}: {
  board: { key: string; name: string; repo: string | null | undefined };
  onDone: () => void;
}) {
  const [name, setName] = useState(board.name);
  const [repo, setRepo] = useState(board.repo ?? '');
  const update = useAction<TasksPageUpdateBoardMutation>(updateBoard, WRITE);

  return (
    <Card title="Board settings">
      <form
        className="flex flex-wrap items-end gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          update.run(
            { input: { key: board.key, name, repo: repo.trim() || null } },
            'board saved',
            onDone,
          );
        }}
      >
        <Labeled label="Name">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={cn(inputClass, 'w-64')}
          />
        </Labeled>
        <Labeled label="Forgejo repository, for bare commit, PR, branch and run links">
          <input
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="owner/name"
            pattern="[\w.\-]+/[\w.\-]+"
            className={cn(inputClass, 'w-64 font-mono')}
          />
        </Labeled>
        <Button variant="primary" type="submit" busy={update.busy}>
          Save
        </Button>
      </form>
    </Card>
  );
}

function Agents({ agents, onChange }: { agents: readonly BoardUser[]; onChange: () => void }) {
  const create = useAction<TasksPageCreateAgentMutation>(createAgent, WRITE);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');

  return (
    <Card title="Agents">
      <ul className="divide-y divide-line">
        {agents.map((agent) => (
          <AgentRow key={agent.name} agent={agent} onChange={onChange} />
        ))}
      </ul>
      <form
        className="flex flex-wrap items-end gap-3 border-t border-line p-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.run(
            { input: { name: name.trim(), displayName: displayName.trim() || null } },
            `agent ${name.trim()} registered`,
            () => {
              setName('');
              setDisplayName('');
              onChange();
            },
          );
        }}
      >
        <Labeled label="Name, as agents pass it">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value.toLowerCase())}
            placeholder="claude-code"
            pattern="[a-z0-9][a-z0-9._\-]{0,99}"
            className={cn(inputClass, 'w-56 font-mono')}
          />
        </Labeled>
        <Labeled label="Display name">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="optional"
            className={cn(inputClass, 'w-56')}
          />
        </Labeled>
        <Button variant="primary" type="submit" busy={create.busy} disabled={!create.allowed}>
          Register agent
        </Button>
      </form>
    </Card>
  );
}

function AgentRow({ agent, onChange }: { agent: BoardUser; onChange: () => void }) {
  const update = useAction<TasksPageUpdateUserMutation>(updateUser, WRITE);
  const [name, setName] = useState(agent.name);
  const [displayName, setDisplayName] = useState(agent.displayName ?? '');
  const changed = name.trim() !== agent.name || displayName.trim() !== (agent.displayName ?? '');

  return (
    <li
      className={cn('flex flex-wrap items-center gap-3 px-4 py-2', agent.disabled && 'opacity-60')}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value.toLowerCase())}
        aria-label="agent name"
        className={cn(inputClass, 'h-7 w-56 font-mono text-xs')}
      />
      <input
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="display name"
        aria-label="display name"
        className={cn(inputClass, 'h-7 w-56 text-xs')}
      />
      <Button
        disabled={!changed || !update.allowed}
        busy={update.busy}
        onClick={() =>
          update.run(
            {
              input: {
                kind: 'AGENT',
                name: agent.name,
                rename: name.trim(),
                displayName: displayName.trim() || null,
              },
            },
            name.trim() === agent.name ? 'agent saved' : `renamed ${agent.name} to ${name.trim()}`,
            onChange,
          )
        }
      >
        Save
      </Button>
      <Button
        variant="ghost"
        disabled={!update.allowed}
        onClick={() =>
          update.run(
            { input: { kind: 'AGENT', name: agent.name, disabled: !agent.disabled } },
            `${agent.name} ${agent.disabled ? 'enabled' : 'disabled'}`,
            onChange,
          )
        }
      >
        {agent.disabled ? 'Enable' : 'Disable'}
      </Button>
    </li>
  );
}

function NewBoard() {
  const navigate = useNavigate();
  const [key, setKey] = useState('');
  const [name, setName] = useState('');
  const [repo, setRepo] = useState('');
  const create = useAction<TasksPageCreateBoardMutation>(createBoard, WRITE);

  return (
    <Card title="Create the first board">
      <form
        className="flex flex-wrap items-center gap-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.run({ input: { key, name, repo: repo.trim() || null } }, 'board created', (r) =>
            navigate(`/tasks/${r.tasksCreateBoard.key}`),
          );
        }}
      >
        <input
          required
          value={key}
          onChange={(e) => setKey(e.target.value.toLowerCase())}
          placeholder="key, like k8s"
          pattern="[a-z][a-z0-9]{0,15}"
          className={cn(inputClass, 'w-40 font-mono')}
        />
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className={cn(inputClass, 'w-64')}
        />
        <input
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          placeholder="repo, like anurag/k8s"
          className={cn(inputClass, 'w-64 font-mono')}
        />
        <Button variant="primary" type="submit" busy={create.busy} disabled={!create.allowed}>
          Create
        </Button>
      </form>
    </Card>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Header title="Tasks" />
      <div className="mx-auto max-w-[1800px] p-6">{children}</div>
    </div>
  );
}
