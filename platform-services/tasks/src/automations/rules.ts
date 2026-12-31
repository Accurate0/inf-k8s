import { invalid } from '../store.ts';
import { PRIORITIES, STATUSES, TYPES } from '../tables.ts';

export const TRIGGERS = [
  'task.created',
  'task.status',
  'task.assigned',
  'task.linked',
  'task.related',
  'task.live',
  'task.transition',
  'alert.firing',
  'alert.resolved',
  'commit.pushed',
  'pr.opened',
  'pr.closed',
  'app.live',
  'release.created',
] as const;

export type Trigger = (typeof TRIGGERS)[number];

export const TASK_TRIGGERS: readonly Trigger[] = [
  'task.created',
  'task.status',
  'task.assigned',
  'task.linked',
  'task.related',
  'task.live',
];

export const PR_TRIGGERS: readonly Trigger[] = ['pr.opened', 'pr.closed'];

export const TRANSITION: Trigger = 'task.transition';

export const OPERATORS = [
  'eq',
  'ne',
  'in',
  'not_in',
  'contains',
  'matches',
  'exists',
  'not_exists',
] as const;

export type Operator = (typeof OPERATORS)[number];

export interface Condition {
  field: string;
  op: Operator;
  value?: string | string[];
}

export interface Conditions {
  mode: 'all' | 'any';
  rules: Condition[];
}

export interface CreateTaskAction {
  type: 'create_task';
  title: string;
  body?: string;
  taskType?: string;
  status?: string;
  priority?: string;
  labels?: string[];
  applications?: string[];
  duplicateComment?: string;
}

export type Action =
  | CreateTaskAction
  | { type: 'comment'; body: string }
  | { type: 'move'; status: string }
  | { type: 'assign'; kind: 'USER' | 'AGENT'; name: string }
  | { type: 'label'; add?: string[]; remove?: string[] }
  | { type: 'add_applications'; applications: string[] }
  | { type: 'link_commit' }
  | { type: 'link_pr' }
  | { type: 'require'; message: string }
  | { type: 'assign_mover' };

export const ACTION_TYPES = [
  'create_task',
  'comment',
  'move',
  'assign',
  'label',
  'add_applications',
  'link_commit',
  'link_pr',
  'require',
  'assign_mover',
] as const;

const TRANSITION_ACTIONS: readonly string[] = ['require', 'assign_mover'];

export interface Definition {
  trigger: Trigger;
  key: string | null;
  conditions: Conditions;
  actions: Action[];
}

const MAX_CONDITIONS = 20;
const MAX_ACTIONS = 10;
const MAX_TEXT = 20000;
const FIELD = /^[a-zA-Z_][\w]*(\.[\w-]+)*$/;
const UPPER_STATUSES = STATUSES.map((status) => status.toUpperCase());
const UPPER_PRIORITIES = PRIORITIES.map((priority) => priority.toUpperCase());
const UPPER_TYPES = TYPES.map((type) => type.toUpperCase());

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function text(value: unknown, what: string, required = true): string | undefined {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw invalid(`${what} is required`);
    }
    return undefined;
  }

  if (typeof value !== 'string' || value.length > MAX_TEXT) {
    throw invalid(`${what} must be text up to ${MAX_TEXT} characters`);
  }
  return value;
}

function texts(value: unknown, what: string): string[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (!Array.isArray(value) || value.length > 50) {
    throw invalid(`${what} must be a list of up to 50 entries`);
  }
  return value.map((entry, index) => text(entry, `${what}[${index}]`)!);
}

function oneOf(value: unknown, allowed: readonly string[], what: string): string {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw invalid(`${what} must be one of ${allowed.join(', ')}`);
  }
  return value;
}

function templatedOneOf(
  value: unknown,
  allowed: readonly string[],
  what: string,
): string | undefined {
  const raw = text(value, what, false);
  if (raw === undefined || raw.includes('{{')) {
    return raw;
  }
  return oneOf(raw, allowed, what);
}

export function checkTrigger(value: unknown): Trigger {
  return oneOf(value, TRIGGERS, 'trigger') as Trigger;
}

export function checkConditions(value: unknown): Conditions {
  if (value === undefined || value === null) {
    return { mode: 'all', rules: [] };
  }
  if (!isObject(value)) {
    throw invalid('conditions must be an object with mode and rules');
  }

  const mode =
    value.mode === undefined ? 'all' : oneOf(value.mode, ['all', 'any'], 'conditions.mode');
  const rules = value.rules ?? [];
  if (!Array.isArray(rules) || rules.length > MAX_CONDITIONS) {
    throw invalid(`conditions.rules must be a list of up to ${MAX_CONDITIONS}`);
  }

  return {
    mode: mode as Conditions['mode'],
    rules: rules.map((rule, index) => {
      const where = `conditions.rules[${index}]`;
      if (!isObject(rule)) {
        throw invalid(`${where} must be an object`);
      }

      const field = text(rule.field, `${where}.field`)!;
      if (!FIELD.test(field)) {
        throw invalid(`${where}.field must be a dotted path like alert.labels.severity`);
      }

      const op = oneOf(rule.op, OPERATORS, `${where}.op`) as Operator;
      if (op === 'exists' || op === 'not_exists') {
        return { field, op };
      }

      if (op === 'in' || op === 'not_in') {
        return { field, op, value: texts(rule.value, `${where}.value`) ?? [] };
      }

      const single = text(rule.value, `${where}.value`, false) ?? '';
      if (op === 'matches') {
        try {
          new RegExp(single);
        } catch {
          throw invalid(`${where}.value is not a valid regular expression`);
        }
      }
      return { field, op, value: single };
    }),
  };
}

export function checkActions(value: unknown, trigger: Trigger): Action[] {
  if (!Array.isArray(value) || !value.length || value.length > MAX_ACTIONS) {
    throw invalid(`actions must be a list of 1 to ${MAX_ACTIONS}`);
  }

  return value.map((action, index): Action => {
    const where = `actions[${index}]`;
    if (!isObject(action)) {
      throw invalid(`${where} must be an object`);
    }

    const type = oneOf(action.type, ACTION_TYPES, `${where}.type`);
    if (TRANSITION_ACTIONS.includes(type) !== (trigger === TRANSITION)) {
      throw invalid(
        trigger === TRANSITION
          ? `${where}: task.transition rules only take require and assign_mover actions`
          : `${where}: ${type} only works on the task.transition trigger`,
      );
    }

    switch (type) {
      case 'create_task':
        return {
          type,
          title: text(action.title, `${where}.title`)!,
          body: text(action.body, `${where}.body`, false),
          taskType: templatedOneOf(action.taskType, UPPER_TYPES, `${where}.taskType`),
          status: templatedOneOf(action.status, UPPER_STATUSES, `${where}.status`),
          priority: templatedOneOf(action.priority, UPPER_PRIORITIES, `${where}.priority`),
          labels: texts(action.labels, `${where}.labels`),
          applications: texts(action.applications, `${where}.applications`),
          duplicateComment: text(action.duplicateComment, `${where}.duplicateComment`, false),
        };
      case 'comment':
        return { type, body: text(action.body, `${where}.body`)! };
      case 'move':
        return { type, status: oneOf(action.status, UPPER_STATUSES, `${where}.status`) };
      case 'assign':
        return {
          type,
          kind: oneOf(action.kind, ['USER', 'AGENT'], `${where}.kind`) as 'USER' | 'AGENT',
          name: text(action.name, `${where}.name`)!,
        };
      case 'label': {
        const add = texts(action.add, `${where}.add`);
        const remove = texts(action.remove, `${where}.remove`);
        if (!add?.length && !remove?.length) {
          throw invalid(`${where} needs labels to add or remove`);
        }
        return { type, add, remove };
      }
      case 'add_applications':
        return {
          type,
          applications: texts(action.applications, `${where}.applications`) ?? [],
        };
      case 'link_pr':
        if (!PR_TRIGGERS.includes(trigger)) {
          throw invalid(`${where}: link_pr only works on the pr.opened and pr.closed triggers`);
        }
        return { type: 'link_pr' };
      case 'require':
        return { type, message: text(action.message, `${where}.message`)! };
      case 'assign_mover':
        return { type };
      default:
        if (trigger !== 'commit.pushed') {
          throw invalid(`${where}: link_commit only works on the commit.pushed trigger`);
        }
        return { type: 'link_commit' };
    }
  });
}

export function checkDefinition(input: {
  trigger: unknown;
  key?: unknown;
  conditions?: unknown;
  actions: unknown;
}): Definition {
  const trigger = checkTrigger(input.trigger);
  return {
    trigger,
    key: text(input.key, 'key', false)?.trim() || null,
    conditions: checkConditions(input.conditions),
    actions: checkActions(input.actions, trigger),
  };
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
    .replace(/-+$/, '');
}

export function lookup(payload: unknown, path: string): unknown {
  let current: unknown = payload;
  for (const part of path.split('.')) {
    if (Array.isArray(current) && /^\d+$/.test(part)) {
      current = current[Number(part)];
      continue;
    }
    if (!isObject(current)) {
      return undefined;
    }
    current = current[part];
  }
  return current;
}

const display = (value: unknown): string => {
  if (value === undefined || value === null) {
    return '';
  }
  if (Array.isArray(value)) {
    return value.map(display).join(', ');
  }
  if (isObject(value)) {
    return JSON.stringify(value);
  }
  return String(value);
};

export function render(template: string, payload: unknown): string {
  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, path: string) =>
    display(lookup(payload, path)),
  );
}

const scalars = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map(display)
    : value === undefined || value === null
      ? []
      : [display(value)];

function holds(condition: Condition, payload: unknown): boolean {
  const actual = lookup(payload, condition.field);
  const values = scalars(actual).map((entry) => entry.toLowerCase());
  const expected = Array.isArray(condition.value)
    ? condition.value.map((entry) => entry.toLowerCase())
    : (condition.value ?? '').toLowerCase();

  switch (condition.op) {
    case 'exists':
      return values.some((entry) => entry !== '');
    case 'not_exists':
      return !values.some((entry) => entry !== '');
    case 'eq':
      return values.length === 1 && values[0] === expected;
    case 'ne':
      return !(values.length === 1 && values[0] === expected);
    case 'in':
      return values.some((entry) => (expected as string[]).includes(entry));
    case 'not_in':
      return !values.some((entry) => (expected as string[]).includes(entry));
    case 'contains':
      return Array.isArray(actual)
        ? values.includes(expected as string)
        : values.some((entry) => entry.includes(expected as string));
    case 'matches':
      return new RegExp(condition.value as string, 'i').test(display(actual));
  }
}

export function matches(conditions: Conditions, payload: unknown): boolean {
  if (!conditions.rules.length) {
    return true;
  }

  return conditions.mode === 'any'
    ? conditions.rules.some((condition) => holds(condition, payload))
    : conditions.rules.every((condition) => holds(condition, payload));
}
