import type { Action, Conditions, Trigger } from './rules.ts';

export interface DefaultRule {
  name: string;
  trigger: Trigger;
  key: string | null;
  conditions: Conditions;
  actions: Action[];
  legacy?: boolean;
}

const ALERT_KEY = 'alert:{{alert.labels.alertname}}:{{alert.app}}';
const PR_KEY = 'pr:{{pr.ref}}';
const RENOVATE = { field: 'pr.branch', op: 'matches', value: '^renovate/' } as const;

export const DEFAULT_RULES: DefaultRule[] = [
  {
    name: 'Link commits that mention a task',
    legacy: true,
    trigger: 'commit.pushed',
    key: null,
    conditions: { mode: 'all', rules: [] },
    actions: [{ type: 'link_commit' }],
  },
  {
    name: 'Done when live',
    legacy: true,
    trigger: 'task.live',
    key: null,
    conditions: { mode: 'all', rules: [{ field: 'task.status', op: 'eq', value: 'REVIEW' }] },
    actions: [
      { type: 'move', status: 'DONE' },
      { type: 'comment', body: 'Live in {{app}}: {{heads}}' },
    ],
  },
  {
    name: 'Bug from a firing alert',
    legacy: true,
    trigger: 'alert.firing',
    key: ALERT_KEY,
    conditions: {
      mode: 'all',
      rules: [{ field: 'alert.labels.severity', op: 'in', value: ['critical', 'warning'] }],
    },
    actions: [
      {
        type: 'create_task',
        title: '{{alert.labels.alertname}} · {{alert.app}}',
        body: [
          '**{{alert.annotations.summary}}**',
          '',
          '{{alert.annotations.description}}',
          '',
          'Severity `{{alert.labels.severity}}`, firing since {{alert.startsAt}}.',
          '',
          '[Query]({{alert.generatorURL}}) · [Console]({{alert.consoleURL}})',
        ].join('\n'),
        taskType: 'BUG',
        status: 'TODO',
        priority: '{{alert.priority}}',
        labels: ['alert'],
        applications: ['{{alert.app}}'],
        duplicateComment: 'Fired again at {{alert.startsAt}}: {{alert.annotations.summary}}',
      },
    ],
  },
  {
    name: 'Note a resolved alert',
    legacy: true,
    trigger: 'alert.resolved',
    key: ALERT_KEY,
    conditions: { mode: 'all', rules: [] },
    actions: [{ type: 'comment', body: 'Resolved at {{alert.endsAt}}.' }],
  },
  {
    name: 'Task from a Renovate PR',
    trigger: 'pr.opened',
    key: PR_KEY,
    conditions: { mode: 'all', rules: [RENOVATE] },
    actions: [
      {
        type: 'create_task',
        title: '{{pr.title}}',
        body: 'Renovate opened [{{pr.ref}}]({{pr.url}}) from `{{pr.branch}}`.\n\n{{pr.labels}}',
        taskType: 'UPGRADE',
        status: 'REVIEW',
        priority: 'LOW',
        labels: ['renovate'],
        duplicateComment: 'Reopened [{{pr.ref}}]({{pr.url}}).',
      },
      { type: 'link_pr' },
    ],
  },
  {
    name: 'Done when a Renovate PR merges',
    trigger: 'pr.closed',
    key: PR_KEY,
    conditions: { mode: 'all', rules: [RENOVATE, { field: 'pr.merged', op: 'eq', value: 'true' }] },
    actions: [
      { type: 'move', status: 'DONE' },
      { type: 'comment', body: 'Merged [{{pr.ref}}]({{pr.url}}).' },
    ],
  },
  {
    name: 'Cancel when a Renovate PR closes',
    trigger: 'pr.closed',
    key: PR_KEY,
    conditions: {
      mode: 'all',
      rules: [RENOVATE, { field: 'pr.merged', op: 'eq', value: 'false' }],
    },
    actions: [
      { type: 'move', status: 'CANCELLED' },
      { type: 'comment', body: 'Closed [{{pr.ref}}]({{pr.url}}) without merging.' },
    ],
  },
  {
    name: 'Cancel duplicates',
    trigger: 'task.related',
    key: null,
    conditions: {
      mode: 'all',
      rules: [
        { field: 'change.kind', op: 'eq', value: 'DUPLICATES' },
        { field: 'task.status', op: 'not_in', value: ['DONE', 'CANCELLED'] },
      ],
    },
    actions: [
      { type: 'move', status: 'CANCELLED' },
      { type: 'comment', body: 'Duplicate of {{change.other}}.' },
    ],
  },
  {
    name: 'Assignee before IN_PROGRESS',
    trigger: 'task.transition',
    key: null,
    conditions: {
      mode: 'all',
      rules: [
        { field: 'change.to', op: 'eq', value: 'IN_PROGRESS' },
        { field: 'task.assigneeCount', op: 'eq', value: '0' },
      ],
    },
    actions: [{ type: 'require', message: 'Assign someone before starting' }],
  },
  {
    name: 'Evidence before REVIEW',
    trigger: 'task.transition',
    key: null,
    conditions: {
      mode: 'all',
      rules: [
        { field: 'change.to', op: 'eq', value: 'REVIEW' },
        { field: 'task.linkCount', op: 'eq', value: '0' },
        { field: 'task.commentCount', op: 'eq', value: '0' },
      ],
    },
    actions: [{ type: 'require', message: 'Add a link or a comment saying what to review' }],
  },
  {
    name: 'DONE only when live',
    trigger: 'task.transition',
    key: null,
    conditions: {
      mode: 'all',
      rules: [
        { field: 'change.to', op: 'eq', value: 'DONE' },
        { field: 'task.live', op: 'eq', value: 'pending' },
      ],
    },
    actions: [
      {
        type: 'require',
        message: 'Linked commits are not live yet; DONE moves automatically once they deploy',
      },
    ],
  },
];
