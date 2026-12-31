import {
  BookOpen,
  Bookmark,
  Bug,
  ChevronDown,
  CircleArrowUp,
  ChevronsUp,
  ChevronUp,
  Equal,
  type LucideIcon,
  SquareCheck,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { graphql } from 'react-relay';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { useLiveSubscription } from '../../lib/subscription';
import type { taskBoardEventsSubscription } from './__generated__/taskBoardEventsSubscription.graphql';

export const READ = 'tasks:task:read';
export const WRITE = 'tasks:task:write';

const WORK_STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED'] as const;

export const REFERENCE_STATUSES = ['ACTIVE', 'OUTDATED', 'OBSOLETE'] as const;

export type Status = (typeof WORK_STATUSES)[number] | (typeof REFERENCE_STATUSES)[number];

export const STATUSES: readonly Status[] = WORK_STATUSES;

export const STATUS_LABEL: Record<string, string> = {
  BACKLOG: 'Backlog',
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  REVIEW: 'Review',
  DONE: 'Done',
  CANCELLED: 'Cancelled',
  ACTIVE: 'Active',
  OUTDATED: 'Outdated',
  OBSOLETE: 'Obsolete',
};

export const STATUS_DOT: Record<string, string> = {
  BACKLOG: 'bg-idle/60',
  TODO: 'bg-idle',
  IN_PROGRESS: 'bg-accent',
  REVIEW: 'bg-warn',
  DONE: 'bg-ok',
  CANCELLED: 'bg-idle/40',
  ACTIVE: 'bg-ok',
  OUTDATED: 'bg-warn',
  OBSOLETE: 'bg-idle/40',
};

export const STATUS_LOZENGE: Record<string, string> = {
  BACKLOG: 'bg-subtle text-muted',
  TODO: 'bg-subtle text-fg',
  IN_PROGRESS: 'bg-accent/15 text-accent',
  REVIEW: 'bg-warn/15 text-warn',
  DONE: 'bg-ok/15 text-ok',
  CANCELLED: 'bg-subtle text-muted line-through',
  ACTIVE: 'bg-ok/15 text-ok',
  OUTDATED: 'bg-warn/15 text-warn',
  OBSOLETE: 'bg-subtle text-muted line-through',
};

export const isClosed = (status: string) =>
  status === 'DONE' || status === 'CANCELLED' || status === 'OBSOLETE';

export const TYPES = ['TASK', 'BUG', 'STORY', 'EPIC', 'UPGRADE', 'REFERENCE'] as const;
export type TaskType = (typeof TYPES)[number];

export const WORK_TYPES = TYPES.filter((t) => t !== 'REFERENCE');

export const STATUSES_BY_TYPE: Record<TaskType, readonly Status[]> = {
  TASK: STATUSES,
  BUG: STATUSES,
  STORY: STATUSES,
  EPIC: STATUSES,
  UPGRADE: STATUSES,
  REFERENCE: REFERENCE_STATUSES,
};

export const statusesOf = (type: string): readonly Status[] =>
  STATUSES_BY_TYPE[type as TaskType] ?? STATUSES;

export const TYPE_META: Record<string, { label: string; icon: LucideIcon; className: string }> = {
  TASK: { label: 'Task', icon: SquareCheck, className: 'bg-sky-500 text-white' },
  BUG: { label: 'Bug', icon: Bug, className: 'bg-red-500 text-white' },
  STORY: { label: 'Story', icon: Bookmark, className: 'bg-emerald-500 text-white' },
  EPIC: { label: 'Epic', icon: Zap, className: 'bg-violet-500 text-white' },
  UPGRADE: { label: 'Upgrade', icon: CircleArrowUp, className: 'bg-amber-500 text-white' },
  REFERENCE: { label: 'Reference', icon: BookOpen, className: 'bg-slate-500 text-white' },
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
  'bg-sky-500',
  'bg-emerald-500',
  'bg-violet-500',
  'bg-amber-500',
  'bg-pink-500',
  'bg-teal-500',
  'bg-orange-500',
  'bg-indigo-500',
];

export function labelColor(label: string): string {
  let hash = 0;
  for (const char of label) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return LABEL_COLORS[Math.abs(hash) % LABEL_COLORS.length]!;
}

export const isTaskRef = (value: string) => /^[a-z][a-z0-9]*-\d+$/i.test(value);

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
    applications {
      name
      deleted
    }
    blocked
    rank
    dueDate
    estimate
    updatedAt
    parent {
      ref
      title
      type
    }
    assignees {
      kind
      name
    }
  }
`;

export const taskColumnFragment = graphql`
  fragment task_column on TasksTaskConnection {
    totalCount
    edges {
      node {
        id
        ref
        type
        title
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
`;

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
  useLiveSubscription(config, onStructure);
}
