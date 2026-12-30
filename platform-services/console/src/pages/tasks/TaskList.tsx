import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Lock } from 'lucide-react';
import { useState } from 'react';
import { absolute, ago } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Avatar, DueBadge, LabelBadge, PriorityIcon, TaskLink, TypeIcon } from './parts';
import {
  PRIORITIES,
  PRIORITY_META,
  STATUS_LABEL,
  STATUS_LOZENGE,
  STATUSES,
  type Status,
} from './task';

export interface ListTask {
  readonly id: string;
  readonly ref: string;
  readonly type: string;
  readonly title: string;
  readonly status: string;
  readonly priority: string;
  readonly labels: readonly string[];
  readonly rank: string;
  readonly estimate: number | null | undefined;
  readonly dueDate: string | null | undefined;
  readonly updatedAt: string;
  readonly blocked: boolean;
  readonly parent: { readonly ref: string; readonly title: string } | null | undefined;
  readonly assignees: readonly { readonly kind: string; readonly name: string }[];
}

export interface ListGroup<T extends ListTask> {
  key: string;
  title: React.ReactNode;
  tasks: T[];
}

type SortKey =
  'rank' | 'ref' | 'title' | 'status' | 'priority' | 'assignee' | 'due' | 'points' | 'updated';

const refNumber = (ref: string) => Number(ref.slice(ref.lastIndexOf('-') + 1));

const compare: Record<SortKey, (a: ListTask, b: ListTask) => number> = {
  rank: (a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0),
  ref: (a, b) => refNumber(a.ref) - refNumber(b.ref),
  title: (a, b) => a.title.localeCompare(b.title),
  status: (a, b) => STATUSES.indexOf(a.status as Status) - STATUSES.indexOf(b.status as Status),
  priority: (a, b) =>
    PRIORITIES.indexOf(a.priority as (typeof PRIORITIES)[number]) -
    PRIORITIES.indexOf(b.priority as (typeof PRIORITIES)[number]),
  assignee: (a, b) => (a.assignees[0]?.name ?? '~').localeCompare(b.assignees[0]?.name ?? '~'),
  due: (a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
  points: (a, b) => (b.estimate ?? -1) - (a.estimate ?? -1),
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
};

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: 'ref', label: 'Key', className: 'w-28' },
  { key: 'title', label: 'Summary' },
  { key: 'status', label: 'Status', className: 'w-36' },
  { key: 'priority', label: 'Priority', className: 'w-28' },
  { key: 'assignee', label: 'Assignees', className: 'w-36' },
  { key: 'due', label: 'Due', className: 'w-28' },
  { key: 'points', label: 'Points', className: 'w-20 text-right' },
  { key: 'updated', label: 'Updated', className: 'w-28' },
];

export function TaskList<T extends ListTask>({
  groups,
  showEpic,
  onStatus,
}: {
  groups: ListGroup<T>[];
  showEpic: boolean;
  onStatus?: (ref: string, status: Status) => void;
}) {
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({
    key: 'rank',
    descending: false,
  });
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const ordered = (tasks: T[]) => {
    const list = [...tasks].sort(compare[sort.key]);
    return sort.descending ? list.reverse() : list;
  };

  const toggle = (key: string) =>
    setCollapsed((set) => {
      const next = new Set(set);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });

  const total = groups.reduce((sum, group) => sum + group.tasks.length, 0);

  return (
    <div className="overflow-x-auto rounded-md border border-line bg-panel">
      <table className="w-full min-w-[960px] table-fixed text-sm">
        <thead className="border-b border-line text-left text-xs font-semibold tracking-wide text-muted uppercase">
          <tr>
            <th className="w-10 px-3 py-2" />
            {COLUMNS.map((column) => {
              const active = sort.key === column.key;
              return (
                <th key={column.key} className={cn('px-3 py-2 font-semibold', column.className)}>
                  <button
                    type="button"
                    onClick={() =>
                      setSort((current) =>
                        current.key === column.key
                          ? current.descending
                            ? { key: 'rank', descending: false }
                            : { key: column.key, descending: true }
                          : { key: column.key, descending: false },
                      )
                    }
                    className={cn(
                      'inline-flex items-center gap-1 uppercase hover:text-fg',
                      active && 'text-fg',
                    )}
                  >
                    {column.label}
                    {active ? (
                      sort.descending ? (
                        <ArrowDown className="size-3" />
                      ) : (
                        <ArrowUp className="size-3" />
                      )
                    ) : null}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>

        {groups.map((group) => {
          const closed = collapsed.has(group.key);
          return (
            <tbody key={group.key} className="divide-y divide-line/60">
              {group.title !== null ? (
                <tr className="bg-subtle/40">
                  <td colSpan={COLUMNS.length + 1} className="px-3 py-1.5">
                    <button
                      type="button"
                      onClick={() => toggle(group.key)}
                      className="flex items-center gap-2 text-sm font-medium"
                    >
                      {closed ? (
                        <ChevronRight className="size-4 text-muted" />
                      ) : (
                        <ChevronDown className="size-4 text-muted" />
                      )}
                      {group.title}
                      <span className="text-xs font-normal text-muted">
                        {group.tasks.length} {group.tasks.length === 1 ? 'issue' : 'issues'}
                      </span>
                    </button>
                  </td>
                </tr>
              ) : null}

              {closed
                ? null
                : ordered(group.tasks).map((task) => (
                    <Row key={task.id} task={task} showEpic={showEpic} onStatus={onStatus} />
                  ))}
            </tbody>
          );
        })}
      </table>

      {total ? null : <p className="px-3 py-8 text-center text-sm text-muted">No issues match.</p>}
    </div>
  );
}

function Row({
  task,
  showEpic,
  onStatus,
}: {
  task: ListTask;
  showEpic: boolean;
  onStatus?: (ref: string, status: Status) => void;
}) {
  const priority = PRIORITY_META[task.priority];

  return (
    <tr className="hover:bg-subtle/40">
      <td className="px-3 py-2">
        <TypeIcon type={task.type} />
      </td>
      <td className="px-3 py-2 font-mono text-xs text-muted">
        <TaskLink to={`/tasks/${task.ref}`} className="hover:text-accent hover:underline">
          {task.ref}
        </TaskLink>
      </td>
      <td className="px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <TaskLink
            to={`/tasks/${task.ref}`}
            className="truncate hover:text-accent hover:underline"
          >
            {task.title}
          </TaskLink>
          {task.blocked ? (
            <span title="blocked" className="shrink-0 text-bad">
              <Lock className="size-3.5" />
            </span>
          ) : null}
          {showEpic && task.parent ? (
            <TaskLink
              to={`/tasks/${task.parent.ref}`}
              title={task.parent.ref}
              className="max-w-40 shrink-0 truncate rounded bg-violet-500/15 px-1.5 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300"
            >
              {task.parent.title}
            </TaskLink>
          ) : null}
          <span className="flex shrink-0 gap-1">
            {task.labels.map((label) => (
              <LabelBadge key={label} label={label} />
            ))}
          </span>
        </div>
      </td>
      <td className="px-3 py-2">
        {onStatus ? (
          <select
            value={task.status}
            onChange={(e) => onStatus(task.ref, e.target.value as Status)}
            className={cn(
              'cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase outline-none',
              STATUS_LOZENGE[task.status],
            )}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        ) : (
          <span
            className={cn(
              'rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase',
              STATUS_LOZENGE[task.status],
            )}
          >
            {STATUS_LABEL[task.status]}
          </span>
        )}
      </td>
      <td className="px-3 py-2">
        <span className="inline-flex items-center gap-1.5">
          <PriorityIcon priority={task.priority} />
          {priority?.label ?? task.priority}
        </span>
      </td>
      <td className="px-3 py-2">
        <span className="flex -space-x-1.5">
          {task.assignees.map((assignee) => (
            <Avatar
              key={`${assignee.kind}:${assignee.name}`}
              kind={assignee.kind}
              name={assignee.name}
            />
          ))}
        </span>
      </td>
      <td className="px-3 py-2">
        {task.dueDate ? <DueBadge dueDate={task.dueDate} status={task.status} /> : null}
      </td>
      <td className="px-3 py-2 text-right font-mono text-xs">{task.estimate ?? ''}</td>
      <td className="px-3 py-2 text-xs text-muted" title={absolute(task.updatedAt)}>
        {ago(task.updatedAt)}
      </td>
    </tr>
  );
}
