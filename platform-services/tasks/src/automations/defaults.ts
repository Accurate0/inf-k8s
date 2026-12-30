import type { Action, Conditions, Trigger } from './rules.ts';

export interface DefaultRule {
  name: string;
  trigger: Trigger;
  key: string | null;
  conditions: Conditions;
  actions: Action[];
}

const ALERT_KEY = 'alert:{{alert.labels.alertname}}:{{alert.app}}';

export const DEFAULT_RULES: DefaultRule[] = [
  {
    name: 'Link commits that mention a task',
    trigger: 'commit.pushed',
    key: null,
    conditions: { mode: 'all', rules: [] },
    actions: [{ type: 'link_commit' }],
  },
  {
    name: 'Done when live',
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
    trigger: 'alert.resolved',
    key: ALERT_KEY,
    conditions: { mode: 'all', rules: [] },
    actions: [{ type: 'comment', body: 'Resolved at {{alert.endsAt}}.' }],
  },
];
