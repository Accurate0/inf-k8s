import {
  LINK_ROLES,
  PRIORITIES as PRIORITY_VALUES,
  RELATION_KINDS,
  STATUSES as STATUS_VALUES,
  TYPES as TYPE_VALUES,
} from '../tables.ts';
import type { Trigger } from './rules.ts';

export interface Field {
  path: string;
  description: string;
  example: string;
  values?: string[];
}

const STATUSES = STATUS_VALUES.map((value) => value.toUpperCase());
const PRIORITIES = PRIORITY_VALUES.map((value) => value.toUpperCase());
const TYPES = TYPE_VALUES.map((value) => value.toUpperCase());

const TASK: Field[] = [
  { path: 'task.ref', description: 'The task reference', example: 'k8s-42' },
  { path: 'task.board', description: 'The board key', example: 'k8s' },
  { path: 'task.title', description: 'The title', example: 'Rotate the registry key' },
  { path: 'task.type', description: 'The type', example: 'BUG', values: TYPES },
  { path: 'task.status', description: 'The status now', example: 'REVIEW', values: STATUSES },
  {
    path: 'task.priority',
    description: 'The priority',
    example: 'HIGH',
    values: PRIORITIES,
  },
  { path: 'task.labels', description: 'Labels, a list', example: 'alert' },
  { path: 'task.applications', description: 'Affected Flux apps, a list', example: 'tasks' },
  { path: 'task.assignees', description: 'Assignee names, a list', example: 'claude-code' },
  { path: 'task.parent', description: "The parent's reference", example: 'k8s-8' },
  { path: 'actor', description: 'Who made the change', example: 'anurag/claude-code' },
];

const TRANSITION: Field[] = [
  ...TASK,
  {
    path: 'change.from',
    description: 'The status before; empty when the task is being created',
    example: 'IN_PROGRESS',
    values: STATUSES,
  },
  {
    path: 'change.to',
    description: 'The status it is moving to',
    example: 'REVIEW',
    values: STATUSES,
  },
  { path: 'task.assigneeCount', description: 'How many assignees it has', example: '0' },
  {
    path: 'task.linkCount',
    description: 'How many work links it has; CAUSE links do not count',
    example: '1',
  },
  { path: 'task.commentCount', description: 'How many comments it has', example: '0' },
  { path: 'task.commitCount', description: 'How many work commit links it has', example: '2' },
  {
    path: 'task.live',
    description:
      "live once every work commit runs in all of the task's affected apps, pending until then, none with no work commits or no affected apps",
    example: 'pending',
    values: ['live', 'pending', 'none'],
  },
];

const ALERT: Field[] = [
  { path: 'alert.labels.alertname', description: 'The alert name', example: 'KubePodCrashLooping' },
  {
    path: 'alert.labels.severity',
    description: 'Severity label',
    example: 'warning',
    values: ['critical', 'warning', 'info'],
  },
  {
    path: 'alert.labels.app',
    description: 'The app label from k8s-alerts rules',
    example: 'tasks',
  },
  { path: 'alert.labels.namespace', description: 'Namespace label', example: 'tasks' },
  {
    path: 'alert.app',
    description: 'The app label, or the namespace when there is none',
    example: 'tasks',
  },
  { path: 'alert.labels', description: 'Any label: alert.labels.<name>', example: '' },
  {
    path: 'alert.annotations.summary',
    description: 'Summary annotation',
    example: 'tasks is crash looping',
  },
  { path: 'alert.annotations.description', description: 'Description annotation', example: '' },
  {
    path: 'alert.priority',
    description: 'A task priority from severity: critical is CRITICAL, warning HIGH, else MEDIUM',
    example: 'HIGH',
    values: PRIORITIES,
  },
  { path: 'alert.status', description: 'firing or resolved', example: 'firing' },
  {
    path: 'alert.startsAt',
    description: 'When it started firing',
    example: '2026-12-30T10:00:00Z',
  },
  { path: 'alert.endsAt', description: 'When it resolved', example: '' },
  { path: 'alert.fingerprint', description: "Alertmanager's fingerprint", example: 'a1b2c3d4e5f6' },
  { path: 'alert.generatorURL', description: 'The query behind it', example: '' },
  {
    path: 'alert.consoleURL',
    description: "The app's console page",
    example: 'https://ortzi.cloud/apps/tasks',
  },
];

const COMMIT: Field[] = [
  { path: 'commit.repository', description: 'owner/name', example: 'anurag/k8s' },
  { path: 'commit.sha', description: 'Full sha', example: '0132e744c1d2' },
  { path: 'commit.short', description: 'Short sha', example: '0132e744' },
  { path: 'commit.title', description: 'First line of the message', example: 'tasks: automations' },
  { path: 'commit.message', description: 'Whole message', example: '' },
  { path: 'commit.author', description: 'Author name', example: 'Anurag Singh' },
  { path: 'commit.url', description: 'Web link', example: '' },
  { path: 'branch', description: 'The branch pushed to', example: 'main' },
  { path: 'refs', description: 'Task references in the message, a list', example: 'k8s-127' },
];

const PR: Field[] = [
  { path: 'pr.repository', description: 'owner/name', example: 'anurag/k8s' },
  { path: 'pr.number', description: 'The pull request number', example: '412' },
  { path: 'pr.ref', description: 'repository#number', example: 'anurag/k8s#412' },
  { path: 'pr.title', description: 'The title', example: 'chore(deps): update renovate to v45' },
  { path: 'pr.body', description: 'The description', example: '' },
  {
    path: 'pr.url',
    description: 'Web link',
    example: 'https://git.anurag.sh/anurag/k8s/pulls/412',
  },
  { path: 'pr.author', description: "The author's login", example: 'renovate' },
  { path: 'pr.branch', description: 'The head branch', example: 'renovate/renovate-45.x' },
  { path: 'pr.base', description: 'The branch it merges into', example: 'main' },
  { path: 'pr.labels', description: 'Labels, a list', example: 'renovate/minor' },
  {
    path: 'pr.merged',
    description: 'Whether it was merged',
    example: 'false',
    values: ['true', 'false'],
  },
  {
    path: 'pr.state',
    description: 'opened, merged or closed',
    example: 'opened',
    values: ['opened', 'merged', 'closed'],
  },
];

const LIVE: Field[] = [
  { path: 'app', description: 'The Flux app now running everything built', example: 'tasks' },
  {
    path: 'heads',
    description: 'What it runs: the cluster revision and each image source commit',
    example: 'anurag/k8s@0132e744',
  },
];

export const CATALOG: Record<Trigger, Field[]> = {
  'task.created': TASK,
  'task.status': [
    ...TASK,
    {
      path: 'change.from',
      description: 'The status before',
      example: 'IN_PROGRESS',
      values: STATUSES,
    },
    { path: 'change.to', description: 'The status after', example: 'REVIEW', values: STATUSES },
  ],
  'task.assigned': [
    ...TASK,
    {
      path: 'change.kind',
      description: 'USER or AGENT',
      example: 'AGENT',
      values: ['USER', 'AGENT'],
    },
    { path: 'change.name', description: 'Who was assigned', example: 'claude-code' },
  ],
  'task.linked': [
    ...TASK,
    {
      path: 'change.kind',
      description: 'The link kind',
      example: 'COMMIT',
      values: ['REPO', 'BRANCH', 'COMMIT', 'PR', 'RUN', 'URL'],
    },
    { path: 'change.ref', description: 'What was linked', example: 'anurag/k8s@0132e744' },
    {
      path: 'change.role',
      description: 'WORK, or CAUSE for what caused the task',
      example: 'WORK',
      values: LINK_ROLES.map((role) => role.toUpperCase()),
    },
  ],
  'task.related': [
    ...TASK,
    {
      path: 'change.kind',
      description: 'The relation kind, read as task kind other',
      example: 'DUPLICATES',
      values: RELATION_KINDS.map((kind) => kind.toUpperCase()),
    },
    {
      path: 'change.direction',
      description: 'OUTWARD: the task is the subject, like the duplicate',
      example: 'OUTWARD',
      values: ['OUTWARD', 'INWARD'],
    },
    { path: 'change.other', description: 'The other task', example: 'k8s-12' },
  ],
  'task.live': [...TASK, ...LIVE],
  'task.transition': TRANSITION,
  'alert.firing': ALERT,
  'alert.resolved': ALERT,
  'commit.pushed': COMMIT,
  'pr.opened': PR,
  'pr.closed': PR,
  'app.live': LIVE,
  'release.created': [
    { path: 'release.app', description: 'The Flux app deployed', example: 'tasks' },
    { path: 'release.name', description: 'The release name', example: 'tasks 2027.01.01-1' },
    {
      path: 'release.page',
      description: 'The release notes page, space/slug',
      example: 'k8s/tasks-2027-01-01-1',
    },
    {
      path: 'release.tasks',
      description: 'Tasks that shipped, a list of refs',
      example: 'k8s-317',
    },
    {
      path: 'release.url',
      description: "The release's console page",
      example: 'https://ortzi.cloud/releases/0b1c2d3e-0000-4000-8000-000000000000',
    },
    {
      path: 'release.revision',
      description: 'The cluster commit deployed',
      example: 'anurag/k8s@0132e744',
    },
    {
      path: 'release.previousRevision',
      description: "The cluster commit of the app's release or baseline before",
      example: 'anurag/k8s@81c066c8',
    },
    {
      path: 'release.heads',
      description: 'What it runs: the cluster revision and each image source commit',
      example: 'anurag/k8s@0132e744',
    },
    {
      path: 'release.commits',
      description: "How many commits to the app's directory or manifests it shipped",
      example: '3',
    },
  ],
};

export const TRIGGER_DESCRIPTIONS: Record<Trigger, string> = {
  'task.created': 'A task is created',
  'task.status': "A task's status changes",
  'task.assigned': 'Someone is assigned to a task',
  'task.linked': 'A link is added to a task',
  'task.related':
    'A task gains a relation to another: blocked by, duplicates, relates to, caused by or clones',
  'task.live': "Every commit linked to a task is deployed in all of the task's affected apps",
  'task.transition':
    "A task's status is about to change; rules can assign whoever moves it, or block the move unless the mover gives an override reason",
  'alert.firing': 'Alertmanager reports an alert firing',
  'alert.resolved': 'Alertmanager reports an alert resolved',
  'commit.pushed': 'A commit lands on the default branch of a repository with the webhook',
  'pr.opened': "A pull request is opened or reopened in the board's repository",
  'pr.closed': "A pull request in the board's repository is merged or closed",
  'app.live': 'A Flux app runs everything built for it and is ready',
  'release.created':
    'A Flux app is deployed with commits to its directory or manifests; the release lists the tasks and commits it shipped',
};
