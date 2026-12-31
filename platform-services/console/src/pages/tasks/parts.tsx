import { Bot, Boxes, CalendarDays, Lock, X, Zap } from 'lucide-react';
import { useFragment } from 'react-relay';
import { Link, useLocation, type Location, type LinkProps } from 'react-router';
import { Card, Empty, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { task_card$key } from './__generated__/task_card.graphql';
import {
  dueState,
  isTaskRef,
  formatDue,
  labelColor,
  PRIORITY_META,
  READ,
  STATUS_DOT,
  STATUS_LABEL,
  STATUS_LOZENGE,
  statusLabel,
  taskCardFragment,
  TYPE_META,
} from './task';

export const NoAccess = () => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>{READ}</Tag> scope. Sign out and
      back in after the scope is granted.
    </Empty>
  </Card>
);

export const StatusDot = ({ status, className }: { status: string; className?: string }) => (
  <span
    title={STATUS_LABEL[status] ?? status}
    className={cn('inline-block size-2 shrink-0 rounded-full', STATUS_DOT[status], className)}
  />
);

export const StatusLozenge = ({ status, type }: { status: string; type?: string }) => (
  <span
    className={cn(
      'inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase',
      STATUS_LOZENGE[status],
    )}
  >
    {type ? statusLabel(type, status) : (STATUS_LABEL[status] ?? status)}
  </span>
);

export function TypeIcon({ type, className }: { type: string; className?: string }) {
  const meta = TYPE_META[type] ?? TYPE_META.TASK!;
  const Icon = meta.icon;
  return (
    <span
      title={meta.label}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-[3px]',
        meta.className,
        className,
      )}
    >
      <Icon className="size-3" strokeWidth={2.5} />
    </span>
  );
}

export function PriorityIcon({ priority, className }: { priority: string; className?: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.MEDIUM!;
  const Icon = meta.icon;
  return (
    <span title={`${meta.label} priority`} className={cn('inline-flex shrink-0', meta.className)}>
      <Icon className={cn('size-4', className)} strokeWidth={2.5} />
    </span>
  );
}

const AVATAR_COLORS = [
  'bg-sky-600',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-amber-600',
  'bg-pink-600',
  'bg-teal-600',
];

export function Avatar({
  kind,
  name,
  className,
}: {
  kind: string;
  name: string;
  className?: string;
}) {
  const color =
    AVATAR_COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  const automation = kind === 'AUTOMATION';
  return (
    <span
      title={`${automation ? 'automation' : kind === 'AGENT' ? 'agent' : 'user'} ${name}`}
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white ring-2 ring-panel',
        automation ? 'bg-warn' : kind === 'AGENT' ? 'bg-accent' : color,
        className,
      )}
    >
      {automation ? (
        <Zap className="size-3.5" />
      ) : kind === 'AGENT' ? (
        <Bot className="size-3.5" />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

export function AssigneeChip({
  kind,
  name,
  onRemove,
}: {
  kind: string;
  name: string;
  onRemove?: () => void;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-subtle py-0.5 pr-2 pl-0.5 text-xs">
      <Avatar kind={kind} name={name} className="size-5 ring-0" />
      <span className="truncate">{name}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="text-muted hover:text-bad"
          aria-label={`unassign ${name}`}
        >
          <X className="size-3" />
        </button>
      ) : null}
    </span>
  );
}

export function LabelBadge({ label, onRemove }: { label: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-subtle/50 px-2 py-0.5 text-[11px] font-medium text-muted">
      <span className={cn('size-1.5 shrink-0 rounded-full', labelColor(label))} />
      <span className="truncate">{label}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="opacity-60 hover:opacity-100"
          aria-label={`remove label ${label}`}
        >
          <X className="size-3" />
        </button>
      ) : null}
    </span>
  );
}

export function AppBadge({
  name,
  deleted = false,
  onRemove,
}: {
  name: string;
  deleted?: boolean;
  onRemove?: () => void;
}) {
  return (
    <span
      title={deleted ? `${name} is no longer a Flux app` : undefined}
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium',
        deleted ? 'border-line bg-subtle text-muted' : 'border-accent/30 bg-accent/10 text-fg',
      )}
    >
      <Boxes className={cn('size-3 shrink-0', deleted ? 'text-muted' : 'text-accent')} />
      <span className="truncate">{name}</span>
      {deleted ? <span className="shrink-0">(deleted)</span> : null}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="opacity-60 hover:opacity-100"
          aria-label={`remove application ${name}`}
        >
          <X className="size-3" />
        </button>
      ) : null}
    </span>
  );
}

export function ParentBadge({
  parent,
}: {
  parent: { readonly ref: string; readonly title: string; readonly type: string };
}) {
  return (
    <span
      title={`parent ${parent.ref} ${parent.title}`}
      className="flex min-w-0 items-center gap-1.5 text-xs text-fg/80"
    >
      <TypeIcon type={parent.type} className="size-3.5" />
      <span className="shrink-0 font-mono text-muted">{parent.ref}</span>
      <span className="truncate">{parent.title}</span>
    </span>
  );
}

export function DueBadge({ dueDate, status }: { dueDate: string; status: string }) {
  const state = dueState(dueDate, status);
  return (
    <span
      title={`due ${dueDate}`}
      className={cn(
        'inline-flex items-center gap-1 rounded px-1 py-0.5 text-[11px]',
        state === 'overdue' && 'bg-bad/15 font-medium text-bad',
        state === 'today' && 'bg-warn/15 font-medium text-warn',
        (state === 'later' || state === 'none') && 'text-muted',
      )}
    >
      <CalendarDays className="size-3" />
      {formatDue(dueDate)}
    </span>
  );
}

export const Estimate = ({ points }: { points: number }) => (
  <span
    title={`${points} story points`}
    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-subtle px-1.5 text-[11px] font-semibold text-muted"
  >
    {points}
  </span>
);

export type DropSide = 'before' | 'after';

export function TaskCard({
  task,
  draggable,
  onDragStart,
  onDragEnd,
  onDragOver,
  indicator,
  showEpic = true,
}: {
  task: task_card$key;
  draggable?: boolean;
  onDragStart?: (ref: string) => void;
  onDragEnd?: () => void;
  onDragOver?: (ref: string, side: DropSide) => void;
  indicator?: DropSide | null;
  showEpic?: boolean;
}) {
  const data = useFragment(taskCardFragment, task);
  return (
    <div
      className="relative"
      onDragOver={(event) => {
        if (!onDragOver) {
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        onDragOver(data.ref, event.clientY < box.top + box.height / 2 ? 'before' : 'after');
      }}
    >
      {indicator ? (
        <span
          className={cn(
            'pointer-events-none absolute inset-x-0 z-10 h-0.5 rounded-full bg-accent',
            indicator === 'before' ? '-top-1.5' : '-bottom-1.5',
          )}
        />
      ) : null}
      <TaskLink
        to={`/tasks/${data.ref}`}
        draggable={draggable}
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', data.ref);
          event.dataTransfer.effectAllowed = 'move';
          onDragStart?.(data.ref);
        }}
        onDragEnd={onDragEnd}
        className="block rounded-md border border-line bg-panel p-2.5 shadow-xs transition-colors hover:bg-subtle/60"
      >
        {showEpic && data.parent ? (
          <div className="mb-1.5">
            <ParentBadge parent={data.parent} />
          </div>
        ) : null}
        <div className="text-sm leading-snug">{data.title}</div>
        {data.labels.length || data.applications.length ? (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {data.applications.map((app) => (
              <AppBadge key={app.name} name={app.name} deleted={app.deleted} />
            ))}
            {data.labels.map((label) => (
              <LabelBadge key={label} label={label} />
            ))}
          </div>
        ) : null}
        <div className="mt-2.5 flex items-center gap-1.5">
          <TypeIcon type={data.type} />
          <span
            className={cn('font-mono text-xs text-muted', data.status === 'DONE' && 'line-through')}
          >
            {data.ref}
          </span>
          {data.blocked ? (
            <span title="waiting on another task" className="text-warn">
              <Lock className="size-3.5" />
            </span>
          ) : null}
          {data.dueDate ? <DueBadge dueDate={data.dueDate} status={data.status} /> : null}
          <span className="ml-auto flex items-center gap-1.5">
            {data.estimate !== null && data.estimate !== undefined ? (
              <Estimate points={data.estimate} />
            ) : null}
            <PriorityIcon priority={data.priority} />
            {data.assignees.length ? (
              <span className="flex -space-x-1.5">
                {data.assignees.slice(0, 3).map((assignee) => (
                  <Avatar key={`${assignee.kind}:${assignee.name}`} {...assignee} />
                ))}
              </span>
            ) : null}
          </span>
        </div>
      </TaskLink>
    </div>
  );
}

export function Header({
  crumb,
  title,
  actions,
  tabs,
}: {
  crumb?: React.ReactNode;
  title: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
}) {
  return (
    <header className={cn('border-b border-line bg-panel', !tabs && 'pb-5')}>
      <div className="mx-auto max-w-[1800px] px-6 pt-5">
        {crumb ? (
          <nav className="mb-2 flex items-center gap-1.5 text-xs text-muted">{crumb}</nav>
        ) : null}
        <div className="flex min-h-8 flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-xl font-semibold tracking-tight">{title}</h1>
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </div>
        {tabs ? <nav className="mt-4 -mb-px flex gap-1">{tabs}</nav> : null}
      </div>
    </header>
  );
}

export const Labeled = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="grid gap-1 text-xs">
    <span className="text-muted">{label}</span>
    {children}
  </label>
);

export interface PopupState {
  background?: Location;
}

const isBoardPath = (pathname: string) => {
  const [, section, key, ...rest] = pathname.split('/');
  return section === 'tasks' && Boolean(key) && !isTaskRef(key!) && !rest.length;
};

export function TaskLink({ state, ...props }: LinkProps) {
  const location = useLocation();
  const background =
    (location.state as PopupState | null)?.background ??
    (isBoardPath(location.pathname) ? location : undefined);

  return <Link {...props} state={background ? { ...state, background } : state} />;
}
