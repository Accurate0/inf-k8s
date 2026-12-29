import {
  Bookmark,
  Bug,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  Equal,
  type LucideIcon,
  SquareCheck,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { graphql, useSubscription } from 'react-relay';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import type { taskBoardEventsSubscription } from './__generated__/taskBoardEventsSubscription.graphql';

export const READ = 'tasks:task:read';
export const WRITE = 'tasks:task:write';

export const STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Backlog',
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  REVIEW: 'Review',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
};

export const STATUS_DOT: Record<string, string> = {
  BACKLOG: 'bg-idle/60',
  TODO: 'bg-idle',
  IN_PROGRESS: 'bg-accent',
  REVIEW: 'bg-warn',
  DONE: 'bg-ok',
  CANCELLED: 'bg-idle/40',
};

export const STATUS_LOZENGE: Record<string, string> = {
  BACKLOG: 'bg-subtle text-muted',
  TODO: 'bg-subtle text-fg',
  IN_PROGRESS: 'bg-accent/15 text-accent',
  REVIEW: 'bg-warn/15 text-warn',
  DONE: 'bg-ok/15 text-ok',
  CANCELLED: 'bg-subtle text-muted line-through',
};

export const isClosed = (status: string) => status === 'DONE' || status === 'CANCELLED';

export const TYPES = ['TASK', 'BUG', 'STORY', 'EPIC'] as const;
export type TaskType = (typeof TYPES)[number];

export const TYPE_META: Record<string, { label: string; icon: LucideIcon; className: string }> = {
  TASK: { label: 'Task', icon: SquareCheck, className: 'bg-sky-500 text-white' },
  BUG: { label: 'Bug', icon: Bug, className: 'bg-red-500 text-white' },
  STORY: { label: 'Story', icon: Bookmark, className: 'bg-emerald-500 text-white' },
  EPIC: { label: 'Epic', icon: Zap, className: 'bg-violet-500 text-white' },
};

export const PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_META: Record<string, { label: string; icon: LucideIcon; className: string }> =
  {
    CRITICAL: { label: 'Critical', icon: ChevronsUp, className: 'text-red-500' },
    HIGH: { label: 'High', icon: ChevronUp, className: 'text-orange-500' },
    MEDIUM: { label: 'Medium', icon: Equal, className: 'text-amber-500' },
    LOW: { label: 'Low', icon: ChevronDown, className: 'text-sky-500' },
  };

export const LINK_KINDS = ['PR', 'COMMIT', 'BRANCH', 'RUN', 'REPO', 'URL'] as const;

const LABEL_COLORS = [
  'bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300',
  'bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300',
  'bg-violet-500/15 text-violet-700 ring-violet-500/30 dark:text-violet-300',
  'bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300',
  'bg-pink-500/15 text-pink-700 ring-pink-500/30 dark:text-pink-300',
  'bg-teal-500/15 text-teal-700 ring-teal-500/30 dark:text-teal-300',
  'bg-orange-500/15 text-orange-700 ring-orange-500/30 dark:text-orange-300',
  'bg-indigo-500/15 text-indigo-700 ring-indigo-500/30 dark:text-indigo-300',
];

// the same label keeps the same colour everywhere
export function labelColor(label: string): string {
  let hash = 0;
  for (const char of label) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return LABEL_COLORS[Math.abs(hash) % LABEL_COLORS.length]!;
}

export const isTaskRef = (value: string) => /^[a-z][a-z0-9]*-\d+$/i.test(value);

// ranks compare by code unit, as the service's C collation does
export const byRank = <T extends { readonly rank: string }>(a: T, b: T) =>
  a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0;

export function dueState(dueDate: string | null | undefined, status: string) {
  if (!dueDate || isClosed(status)) {
    return 'none';
  }
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today ? 'overdue' : dueDate === today ? 'today' : 'later';
}

export const formatDue = (dueDate: string) =>
  new Date(`${dueDate}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: dueDate.slice(0, 4) === String(new Date().getFullYear()) ? undefined : 'numeric',
  });

export const taskCardFragment = graphql`
  fragment task_card on TasksTask {
    id
    ref
    type
    title
    status
    priority
    labels
    blocked
    rank
    dueDate
    estimate
    updatedAt
    parent {
      ref
      title
    }
    assignees {
      kind
      name
    }
  }
`;

// changed tasks refresh in place through the store; a new task or a new shape of the board means a refetch
export function useBoardEvents(board: string | undefined, onStructure: () => void) {
  const config = useMemo<GraphQLSubscriptionConfig<taskBoardEventsSubscription>>(
    () => ({
      subscription: graphql`
        subscription taskBoardEventsSubscription($board: String!) {
          tasksBoardEvents(board: $board) {
            kind
            actor
            task {
              ...task_card
              body
              links {
                id
                kind
                ref
                url
                title
              }
            }
          }
        }
      `,
      variables: { board: board ?? '' },
      onNext: (event) => {
        const kind = event?.tasksBoardEvents.kind;
        if (
          kind === 'CREATED' ||
          kind === 'DEPENDENCY' ||
          kind === 'PARENT' ||
          kind === 'COMMENTED'
        ) {
          onStructure();
        }
      },
    }),
    [board, onStructure],
  );
  useSubscription(config);
}

export function parseAssignee(value: string): { kind: 'USER' | 'AGENT'; name: string } | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const [kind, ...rest] = trimmed.split(':');
  if (rest.length && (kind === 'agent' || kind === 'user')) {
    return { kind: kind === 'agent' ? 'AGENT' : 'USER', name: rest.join(':') };
  }
  return { kind: 'USER', name: trimmed };
}
