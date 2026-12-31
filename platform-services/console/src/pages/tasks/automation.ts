export const AUTOMATION_WRITE = 'tasks:automation:write';

export const AUTOMATION_USER = 'automation';

export const isAutomation = (user: string) => user === AUTOMATION_USER;

export const TRIGGER_LABEL: Record<string, string> = {
  TASK_CREATED: 'Task created',
  TASK_STATUS: 'Status changed',
  TASK_ASSIGNED: 'Task assigned',
  TASK_LINKED: 'Link added',
  TASK_LIVE: 'Linked commits are deployed',
  TASK_TRANSITION: 'Status about to change',
  ALERT_FIRING: 'Alert firing',
  ALERT_RESOLVED: 'Alert resolved',
  COMMIT_PUSHED: 'Commit pushed',
  APP_LIVE: 'App live',
  RELEASE_CREATED: 'Release created',
  PR_OPENED: 'Pull request opened',
  PR_CLOSED: 'Pull request closed',
};

export const triggerLabel = (trigger: string) => TRIGGER_LABEL[trigger] ?? trigger;

export const TASK_TRIGGERS = new Set([
  'TASK_CREATED',
  'TASK_STATUS',
  'TASK_ASSIGNED',
  'TASK_LINKED',
  'TASK_LIVE',
]);

export const TRANSITION = 'TASK_TRANSITION';

export const isWorkflowRule = (trigger: string) => trigger === TRANSITION;

export const OPERATORS = [
  { op: 'eq', label: 'is' },
  { op: 'ne', label: 'is not' },
  { op: 'in', label: 'is one of' },
  { op: 'not_in', label: 'is none of' },
  { op: 'contains', label: 'contains' },
  { op: 'matches', label: 'matches regex' },
  { op: 'exists', label: 'is set' },
  { op: 'not_exists', label: 'is not set' },
] as const;

export type Operator = (typeof OPERATORS)[number]['op'];

export const LIST_OPERATORS = new Set<Operator>(['in', 'not_in']);
export const UNARY_OPERATORS = new Set<Operator>(['exists', 'not_exists']);

export const ACTION_LABEL: Record<string, string> = {
  create_task: 'Create a task',
  comment: 'Comment',
  move: 'Move',
  assign: 'Assign',
  label: 'Change labels',
  add_applications: 'Add affected apps',
  link_commit: 'Link the commit',
  link_pr: 'Link the pull request',
  require: 'Block the move',
  assign_mover: 'Assign whoever moves it',
};

const WORKFLOW_ACTIONS = new Set(['require', 'assign_mover']);

export const PR_TRIGGERS = new Set(['PR_OPENED', 'PR_CLOSED']);

export const actionFits = (type: string, trigger: string) =>
  isWorkflowRule(trigger)
    ? WORKFLOW_ACTIONS.has(type)
    : WORKFLOW_ACTIONS.has(type)
      ? false
      : type === 'link_commit'
        ? trigger === 'COMMIT_PUSHED'
        : type === 'link_pr'
          ? PR_TRIGGERS.has(trigger)
          : true;

export const ACTION_TYPES = Object.keys(ACTION_LABEL);

export const STATUS_VALUES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED'];
export const PRIORITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
export const TYPE_VALUES = ['TASK', 'BUG', 'STORY', 'EPIC', 'UPGRADE'];

export const splitList = (text: string) =>
  text
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

export const joinList = (value: unknown) =>
  Array.isArray(value) ? value.map(String).join(', ') : typeof value === 'string' ? value : '';

export function describeAction(action: Record<string, unknown>): string {
  switch (action.type) {
    case 'create_task':
      return `create ${String(action.taskType ?? 'TASK').toLowerCase()} "${String(action.title ?? '')}"`;
    case 'comment':
      return 'comment';
    case 'move':
      return `move to ${String(action.status ?? '')
        .toLowerCase()
        .replace('_', ' ')}`;
    case 'assign':
      return `assign ${String(action.name ?? '')}`;
    case 'label': {
      const add = joinList(action.add);
      const remove = joinList(action.remove);
      return [add && `label +${add}`, remove && `-${remove}`].filter(Boolean).join(' ');
    }
    case 'add_applications':
      return `add apps ${joinList(action.applications)}`;
    case 'link_commit':
      return 'link the commit';
    case 'link_pr':
      return 'link the pull request';
    case 'require':
      return `block: ${String(action.message ?? '')}`;
    case 'assign_mover':
      return 'assign whoever moves it';
    default:
      return String(action.type);
  }
}
