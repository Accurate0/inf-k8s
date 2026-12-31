import { ArrowDown, ArrowUp, FlaskConical, Plus, Trash2, X } from 'lucide-react';
import { Suspense, useId, useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Button, Card, Spinner, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { ago } from '@/lib/format';
import { toast } from '@/lib/toast';
import { inputClass } from '../flags/flags';
import type { AutomationEditorCreateMutation } from './__generated__/AutomationEditorCreateMutation.graphql';
import type { AutomationEditorDeleteMutation } from './__generated__/AutomationEditorDeleteMutation.graphql';
import type { AutomationEditorEventsQuery } from './__generated__/AutomationEditorEventsQuery.graphql';
import type {
  AutomationEditorTestMutation,
  AutomationEditorTestMutation$data,
  TasksStatus,
} from './__generated__/AutomationEditorTestMutation.graphql';
import type {
  AutomationEditorUpdateMutation,
  TasksAutomationTrigger,
} from './__generated__/AutomationEditorUpdateMutation.graphql';
import {
  ACTION_LABEL,
  ACTION_TYPES,
  actionFits,
  AUTOMATION_WRITE,
  isWorkflowRule,
  joinList,
  LIST_OPERATORS,
  OPERATORS,
  type Operator,
  PRIORITY_VALUES,
  splitList,
  STATUS_VALUES,
  TASK_TRIGGERS,
  TRANSITION,
  triggerLabel,
  TYPE_VALUES,
  UNARY_OPERATORS,
} from './automation';
import { Labeled } from './parts';
import { READ } from './task';

const createAutomation = graphql`
  mutation AutomationEditorCreateMutation($input: TasksCreateAutomationInput!) {
    tasksCreateAutomation(input: $input) {
      id
    }
  }
`;

const updateAutomation = graphql`
  mutation AutomationEditorUpdateMutation($input: TasksUpdateAutomationInput!) {
    tasksUpdateAutomation(input: $input) {
      id
      name
      enabled
      trigger
      key
      conditions
      actions
    }
  }
`;

const deleteAutomation = graphql`
  mutation AutomationEditorDeleteMutation($id: ID!) {
    tasksDeleteAutomation(id: $id)
  }
`;

const testAutomation = graphql`
  mutation AutomationEditorTestMutation($input: TasksTestAutomationInput!) {
    tasksTestAutomation(input: $input) {
      matched
      status
      actions
      error
    }
  }
`;

export interface TriggerInfo {
  readonly trigger: string;
  readonly description: string;
  readonly fields: readonly {
    readonly path: string;
    readonly description: string;
    readonly example: string;
    readonly values: readonly string[] | null | undefined;
  }[];
}

export interface Saved {
  readonly id: string;
  readonly name: string;
  readonly enabled: boolean;
  readonly trigger: string;
  readonly key: string | null | undefined;
  readonly conditions: unknown;
  readonly actions: unknown;
}

interface ConditionDraft {
  field: string;
  op: Operator;
  value: string;
}

type ActionDraft = { type: string } & Record<string, string>;

interface Draft {
  name: string;
  trigger: string;
  key: string;
  mode: 'all' | 'any';
  conditions: ConditionDraft[];
  actions: ActionDraft[];
}

const LIST_KEYS = new Set(['labels', 'applications', 'add', 'remove']);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const blankAction = (trigger: string): ActionDraft =>
  isWorkflowRule(trigger) ? { type: 'require', message: '' } : { type: 'comment', body: '' };

function fromSaved(saved: Saved | undefined, trigger: string): Draft {
  if (!saved) {
    return {
      name: '',
      trigger,
      key: '',
      mode: 'all',
      conditions: isWorkflowRule(trigger) ? [{ field: 'change.to', op: 'eq', value: '' }] : [],
      actions: [blankAction(trigger)],
    };
  }

  const conditions = isObject(saved.conditions) ? saved.conditions : {};
  const rules = Array.isArray(conditions.rules) ? conditions.rules.filter(isObject) : [];
  const actions = Array.isArray(saved.actions) ? saved.actions.filter(isObject) : [];
  return {
    name: saved.name,
    trigger: saved.trigger,
    key: saved.key ?? '',
    mode: conditions.mode === 'any' ? 'any' : 'all',
    conditions: rules.map((rule) => ({
      field: String(rule.field ?? ''),
      op: (rule.op as Operator) ?? 'eq',
      value: joinList(rule.value),
    })),
    actions: actions.map((action) => {
      const draft: ActionDraft = { type: String(action.type ?? 'comment') };
      for (const [key, value] of Object.entries(action)) {
        if (key !== 'type') {
          draft[key] = joinList(value);
        }
      }
      return draft;
    }),
  };
}

function definitionOf(draft: Draft) {
  return {
    trigger: draft.trigger as TasksAutomationTrigger,
    key: draft.key.trim() || null,
    conditions: {
      mode: draft.mode,
      rules: draft.conditions.map((condition) => ({
        field: condition.field.trim(),
        op: condition.op,
        ...(UNARY_OPERATORS.has(condition.op)
          ? {}
          : {
              value: LIST_OPERATORS.has(condition.op)
                ? splitList(condition.value)
                : condition.value,
            }),
      })),
    },
    actions: draft.actions.map((action) => {
      const out: Record<string, unknown> = { type: action.type };
      for (const [key, value] of Object.entries(action)) {
        if (key === 'type' || value === '') {
          continue;
        }
        out[key] = LIST_KEYS.has(key) ? splitList(value) : value;
      }
      return out;
    }),
  };
}

export function AutomationEditor({
  board,
  triggers,
  saved,
  trigger = 'TASK_STATUS',
  onDone,
}: {
  board: string;
  triggers: readonly TriggerInfo[];
  saved?: Saved;
  trigger?: string;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => fromSaved(saved, trigger));
  const create = useAction<AutomationEditorCreateMutation>(createAutomation, AUTOMATION_WRITE);
  const update = useAction<AutomationEditorUpdateMutation>(updateAutomation, AUTOMATION_WRITE);
  const remove = useAction<AutomationEditorDeleteMutation>(deleteAutomation, AUTOMATION_WRITE);
  const info = triggers.find((t) => t.trigger === draft.trigger);
  const fields = info?.fields ?? [];
  const taskTrigger = TASK_TRIGGERS.has(draft.trigger);
  const workflow = isWorkflowRule(draft.trigger);
  const keyed =
    !workflow && (draft.actions.some((action) => action.type === 'create_task') || !taskTrigger);

  const set = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }));
  const setCondition = (index: number, changes: Partial<ConditionDraft>) =>
    set({
      conditions: draft.conditions.map((condition, i) =>
        i === index ? { ...condition, ...changes } : condition,
      ),
    });
  const setAction = (index: number, changes: Record<string, string>) =>
    set({
      actions: draft.actions.map((action, i) =>
        i === index ? ({ ...action, ...changes } as ActionDraft) : action,
      ),
    });
  const moveAction = (index: number, by: number) => {
    const next = [...draft.actions];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    set({ actions: next });
  };

  const save = () => {
    const definition = definitionOf(draft);
    if (saved) {
      update.run(
        { input: { id: saved.id, name: draft.name.trim(), ...definition } },
        `${draft.name.trim()} saved`,
        onDone,
      );
      return;
    }
    create.run(
      { input: { board, name: draft.name.trim(), enabled: true, ...definition } },
      `${draft.name.trim()} created`,
      onDone,
    );
  };

  return (
    <Card
      title={saved ? `Edit ${saved.name}` : workflow ? 'New workflow rule' : 'New automation'}
      actions={
        <Button variant="ghost" onClick={onDone} aria-label="close">
          <X className="size-4" />
        </Button>
      }
    >
      <form
        className="grid gap-5 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <Labeled label="Name">
            <input
              required
              maxLength={100}
              value={draft.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="Done when live"
              className={cn(inputClass, 'w-72')}
            />
          </Labeled>
          <Labeled label="When">
            <select
              value={draft.trigger}
              onChange={(e) => {
                const actions = draft.actions.filter((action) =>
                  actionFits(String(action.type), e.target.value),
                );
                set({
                  trigger: e.target.value,
                  actions: actions.length ? actions : [blankAction(e.target.value)],
                });
              }}
              className={cn(inputClass, 'w-56')}
            >
              {triggers.map((t) => (
                <option key={t.trigger} value={t.trigger}>
                  {triggerLabel(t.trigger)}
                </option>
              ))}
            </select>
          </Labeled>
          <p className="pb-1.5 text-xs text-muted">{info?.description}</p>
        </div>

        <Section title="If">
          <div className="mb-2 flex items-center gap-2 text-xs text-muted">
            <select
              value={draft.mode}
              onChange={(e) => set({ mode: e.target.value as Draft['mode'] })}
              className={cn(inputClass, 'h-7 text-xs')}
            >
              <option value="all">all</option>
              <option value="any">any</option>
            </select>
            of these hold{draft.conditions.length ? '' : ' (none: every event matches)'}
          </div>
          <ul className="grid gap-2">
            {draft.conditions.map((condition, index) => (
              <ConditionRow
                key={index}
                condition={condition}
                fields={fields}
                onChange={(changes) => setCondition(index, changes)}
                onRemove={() => set({ conditions: draft.conditions.filter((_, i) => i !== index) })}
              />
            ))}
          </ul>
          <Button
            variant="ghost"
            className="mt-2"
            onClick={() =>
              set({
                conditions: [
                  ...draft.conditions,
                  { field: fields[0]?.path ?? '', op: 'eq', value: '' },
                ],
              })
            }
          >
            <Plus className="size-3.5" />
            Condition
          </Button>
        </Section>

        <Section title="Then">
          <ol className="grid gap-3">
            {draft.actions.map((action, index) => (
              <ActionCard
                key={index}
                action={action}
                trigger={draft.trigger}
                first={index === 0}
                last={index === draft.actions.length - 1}
                onChange={(changes) => setAction(index, changes)}
                onType={(type) =>
                  set({
                    actions: draft.actions.map((a, i) =>
                      i === index ? ({ type } as ActionDraft) : a,
                    ),
                  })
                }
                onMove={(by) => moveAction(index, by)}
                onRemove={() => set({ actions: draft.actions.filter((_, i) => i !== index) })}
              />
            ))}
          </ol>
          <Button
            variant="ghost"
            className="mt-2"
            disabled={draft.actions.length >= 10}
            onClick={() => set({ actions: [...draft.actions, blankAction(draft.trigger)] })}
          >
            <Plus className="size-3.5" />
            Action
          </Button>
        </Section>

        {keyed ? (
          <Section title="Task key">
            <p className="mb-2 max-w-3xl text-xs text-muted">
              {taskTrigger
                ? 'Stamped on tasks this rule creates. An open task with the same key gets a comment instead of a twin.'
                : 'Names the task this rule works on: an open task with this key. Create a task stamps it, so later events land on that task instead of opening another.'}
            </p>
            <input
              value={draft.key}
              onChange={(e) => set({ key: e.target.value })}
              placeholder="alert:{{alert.labels.alertname}}:{{alert.app}}"
              className={cn(inputClass, 'w-full max-w-2xl font-mono text-xs')}
            />
          </Section>
        ) : null}

        <Fields fields={fields} />

        {workflow ? (
          <TransitionTestPanel board={board} saved={saved} draft={draft} />
        ) : (
          <Suspense fallback={<Spinner label="recent events" />}>
            <TestPanel board={board} saved={saved} draft={draft} />
          </Suspense>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Button
            variant="primary"
            type="submit"
            busy={create.busy || update.busy}
            disabled={!create.allowed || !draft.actions.length}
            title={create.denied}
          >
            {saved ? 'Save' : 'Create'}
          </Button>
          <Button onClick={onDone}>Cancel</Button>
          {saved ? (
            <Button
              variant="danger"
              className="ml-auto"
              busy={remove.busy}
              disabled={!remove.allowed}
              onClick={() => {
                if (window.confirm(`Delete the automation ${saved.name}?`)) {
                  remove.run({ id: saved.id }, `${saved.name} deleted`, onDone);
                }
              }}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{title}</h4>
    {children}
  </section>
);

function ConditionRow({
  condition,
  fields,
  onChange,
  onRemove,
}: {
  condition: ConditionDraft;
  fields: TriggerInfo['fields'];
  onChange: (changes: Partial<ConditionDraft>) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const field = fields.find((f) => f.path === condition.field);
  const values = field?.values ?? [];

  return (
    <li className="flex flex-wrap items-center gap-2">
      <input
        list={`${id}-fields`}
        value={condition.field}
        onChange={(e) => onChange({ field: e.target.value })}
        placeholder="alert.labels.severity"
        aria-label="field"
        title={field?.description}
        className={cn(inputClass, 'w-64 font-mono text-xs')}
      />
      <datalist id={`${id}-fields`}>
        {fields.map((f) => (
          <option key={f.path} value={f.path}>
            {f.description}
          </option>
        ))}
      </datalist>
      <select
        value={condition.op}
        onChange={(e) => onChange({ op: e.target.value as Operator })}
        aria-label="operator"
        className={cn(inputClass, 'w-36')}
      >
        {OPERATORS.map((o) => (
          <option key={o.op} value={o.op}>
            {o.label}
          </option>
        ))}
      </select>
      {UNARY_OPERATORS.has(condition.op) ? null : (
        <>
          <input
            list={values.length ? `${id}-values` : undefined}
            value={condition.value}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder={
              LIST_OPERATORS.has(condition.op) ? 'comma, separated' : field?.example || 'value'
            }
            aria-label="value"
            className={cn(inputClass, 'w-64')}
          />
          {values.length ? (
            <datalist id={`${id}-values`}>
              {values.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          ) : null}
        </>
      )}
      <Button variant="ghost" onClick={onRemove} aria-label="remove condition">
        <X className="size-3.5" />
      </Button>
    </li>
  );
}

function ActionCard({
  action,
  trigger,
  first,
  last,
  onChange,
  onType,
  onMove,
  onRemove,
}: {
  action: ActionDraft;
  trigger: string;
  first: boolean;
  last: boolean;
  onChange: (changes: Record<string, string>) => void;
  onType: (type: string) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const text = (key: string, label: string, placeholder = '', className = 'w-72') => (
    <Labeled label={label}>
      <input
        value={action[key] ?? ''}
        onChange={(e) => onChange({ [key]: e.target.value })}
        placeholder={placeholder}
        className={cn(inputClass, className)}
      />
    </Labeled>
  );
  const area = (key: string, label: string, placeholder = '') => (
    <Labeled label={label}>
      <textarea
        value={action[key] ?? ''}
        onChange={(e) => onChange({ [key]: e.target.value })}
        placeholder={placeholder}
        rows={3}
        className={cn(inputClass, 'h-auto w-full max-w-2xl py-1.5 font-mono text-xs')}
      />
    </Labeled>
  );
  const choice = (key: string, label: string, values: string[], fallback: string) => (
    <Labeled label={label}>
      <input
        list={`choice-${key}`}
        value={action[key] ?? ''}
        onChange={(e) => onChange({ [key]: e.target.value })}
        placeholder={fallback}
        className={cn(inputClass, 'w-40')}
      />
      <datalist id={`choice-${key}`}>
        {values.map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>
    </Labeled>
  );

  const types = ACTION_TYPES.filter((type) => actionFits(type, trigger));

  return (
    <li className="rounded-md border border-line p-3">
      <div className="mb-3 flex items-center gap-2">
        <select
          value={action.type}
          onChange={(e) => onType(e.target.value)}
          aria-label="action"
          className={cn(inputClass, 'w-56')}
        >
          {types.map((type) => (
            <option key={type} value={type}>
              {ACTION_LABEL[type]}
            </option>
          ))}
        </select>
        <span className="ml-auto flex">
          <Button variant="ghost" disabled={first} onClick={() => onMove(-1)} aria-label="up">
            <ArrowUp className="size-3.5" />
          </Button>
          <Button variant="ghost" disabled={last} onClick={() => onMove(1)} aria-label="down">
            <ArrowDown className="size-3.5" />
          </Button>
          <Button variant="ghost" onClick={onRemove} aria-label="remove action">
            <X className="size-3.5" />
          </Button>
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {action.type === 'create_task' ? (
          <>
            {text('title', 'Title', '{{alert.labels.alertname}} · {{alert.app}}', 'w-96')}
            {choice('taskType', 'Type', TYPE_VALUES, 'TASK')}
            {choice('status', 'Status', STATUS_VALUES, 'TODO')}
            {choice('priority', 'Priority', PRIORITY_VALUES, 'MEDIUM')}
            {text('labels', 'Labels', 'alert, infra', 'w-56')}
            {text('applications', 'Affected apps', '{{alert.app}}', 'w-56')}
            {area('body', 'Description, markdown')}
            {area('duplicateComment', 'Comment instead when an open task has the key')}
          </>
        ) : null}
        {action.type === 'comment' ? area('body', 'Comment, markdown', 'Live in {{app}}') : null}
        {action.type === 'move' ? (
          <Labeled label="Status">
            <select
              value={action.status ?? ''}
              onChange={(e) => onChange({ status: e.target.value })}
              className={cn(inputClass, 'w-40')}
            >
              <option value="" disabled>
                choose
              </option>
              {STATUS_VALUES.map((status) => (
                <option key={status} value={status}>
                  {status.toLowerCase().replace('_', ' ')}
                </option>
              ))}
            </select>
          </Labeled>
        ) : null}
        {action.type === 'assign' ? (
          <>
            <Labeled label="Kind">
              <select
                value={action.kind ?? 'AGENT'}
                onChange={(e) => onChange({ kind: e.target.value })}
                className={cn(inputClass, 'w-28')}
              >
                <option value="AGENT">agent</option>
                <option value="USER">user</option>
              </select>
            </Labeled>
            {text('name', 'Name', 'claude-code', 'w-56 font-mono')}
          </>
        ) : null}
        {action.type === 'label' ? (
          <>
            {text('add', 'Add', 'needs-review', 'w-56')}
            {text('remove', 'Remove', 'triage', 'w-56')}
          </>
        ) : null}
        {action.type === 'add_applications'
          ? text('applications', 'Apps', '{{app}}', 'w-72')
          : null}
        {action.type === 'link_commit' ? (
          <p className="text-xs text-muted">
            Links the pushed commit to every task on this board its message names.
          </p>
        ) : null}
        {action.type === 'link_pr' ? (
          <p className="text-xs text-muted">Links the pull request to the task.</p>
        ) : null}
        {action.type === 'assign_mover' ? (
          <p className="text-xs text-muted">
            When the conditions hold, the user or agent moving the task is added as an assignee.
            Moves made by automations assign nobody.
          </p>
        ) : null}
        {action.type === 'require' ? (
          <>
            {text(
              'message',
              'Message shown to whoever moves it',
              'Add a link or a comment saying what to review',
              'w-[32rem] max-w-full',
            )}
            <p className="basis-full text-xs text-muted">
              When the conditions hold, the move is refused with this message, unless the mover
              gives a reason to override it.
            </p>
          </>
        ) : null}
      </div>
    </li>
  );
}

function Fields({ fields }: { fields: TriggerInfo['fields'] }) {
  if (!fields.length) {
    return null;
  }

  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-muted">
        Fields for conditions and {'{{templates}}'}
      </summary>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {fields.map((field) => (
          <li key={field.path}>
            <button
              type="button"
              title={`${field.description}${field.example ? `, like ${field.example}` : ''}. Click to copy.`}
              onClick={() => {
                void navigator.clipboard.writeText(`{{${field.path}}}`);
                toast('ok', `copied {{${field.path}}}`);
              }}
              className="rounded border border-line px-1.5 py-0.5 font-mono hover:border-accent"
            >
              {field.path}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

type TestResult = AutomationEditorTestMutation$data['tasksTestAutomation'];

function TestPanel({ board, saved, draft }: { board: string; saved?: Saved; draft: Draft }) {
  const data = useLazyLoadQuery<AutomationEditorEventsQuery>(
    graphql`
      query AutomationEditorEventsQuery($trigger: TasksAutomationTrigger) {
        tasksAutomationEvents(trigger: $trigger, first: 15) {
          id
          summary
          receivedAt
          payload
        }
      }
    `,
    { trigger: draft.trigger as TasksAutomationTrigger },
    { fetchPolicy: 'store-and-network' },
  );
  const events = useMemo(() => data.tasksAutomationEvents ?? [], [data]);
  const [event, setEvent] = useState('');
  const [result, setResult] = useState<TestResult | null>(null);
  const [payload, setPayload] = useState(false);
  const test = useAction<AutomationEditorTestMutation>(testAutomation, READ);
  const chosen = events.find((e) => e.id === event) ?? events[0];

  return (
    <Section title="Try it">
      {events.length ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={chosen?.id ?? ''}
              onChange={(e) => {
                setEvent(e.target.value);
                setResult(null);
              }}
              aria-label="event"
              className={cn(inputClass, 'w-[32rem] max-w-full')}
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {ago(e.receivedAt)} · {e.summary}
                </option>
              ))}
            </select>
            <Button
              busy={test.busy}
              disabled={!test.allowed || !chosen}
              onClick={() =>
                chosen &&
                test.run(
                  {
                    input: {
                      ...(saved ? { id: saved.id } : { board }),
                      ...definitionOf(draft),
                      event: chosen.id,
                    },
                  },
                  'tested, nothing changed',
                  (response) => setResult(response.tasksTestAutomation),
                )
              }
            >
              <FlaskConical className="size-3.5" />
              Test
            </Button>
            <button
              type="button"
              onClick={() => setPayload((p) => !p)}
              className="text-xs text-muted hover:text-fg"
            >
              {payload ? 'hide' : 'show'} event
            </button>
          </div>
          {payload && chosen ? (
            <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-subtle p-3 text-xs">
              {JSON.stringify(chosen.payload, null, 2)}
            </pre>
          ) : null}
          {result ? <TestOutcome result={result} /> : null}
        </>
      ) : (
        <p className="text-xs text-muted">
          No {triggerLabel(draft.trigger).toLowerCase()} events yet to try the rule against.
        </p>
      )}
    </Section>
  );
}

function TransitionTestPanel({
  board,
  saved,
  draft,
}: {
  board: string;
  saved?: Saved;
  draft: Draft;
}) {
  const [ref, setRef] = useState('');
  const [to, setTo] = useState('IN_PROGRESS');
  const [result, setResult] = useState<TestResult | null>(null);
  const test = useAction<AutomationEditorTestMutation>(testAutomation, READ);

  return (
    <Section title="Try it">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={ref}
          onChange={(e) => {
            setRef(e.target.value);
            setResult(null);
          }}
          placeholder={`${board}-42`}
          aria-label="task"
          className={cn(inputClass, 'w-40 font-mono')}
        />
        <span className="text-xs text-muted">moving to</span>
        <select
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setResult(null);
          }}
          aria-label="status"
          className={cn(inputClass, 'w-40')}
        >
          {STATUS_VALUES.map((status) => (
            <option key={status} value={status}>
              {status.toLowerCase().replace('_', ' ')}
            </option>
          ))}
        </select>
        <Button
          busy={test.busy}
          disabled={!test.allowed || !ref.trim()}
          onClick={() =>
            test.run(
              {
                input: {
                  ...(saved ? { id: saved.id } : { board }),
                  ...definitionOf({ ...draft, trigger: TRANSITION }),
                  ref: ref.trim(),
                  to: to as TasksStatus,
                },
              },
              'tested, nothing changed',
              (response) => setResult(response.tasksTestAutomation),
            )
          }
        >
          <FlaskConical className="size-3.5" />
          Test
        </Button>
      </div>
      {result ? <TestOutcome result={result} /> : null}
    </Section>
  );
}

function TestOutcome({ result }: { result: NonNullable<TestResult> }) {
  const actions = Array.isArray(result.actions)
    ? (result.actions as Record<string, unknown>[])
    : [];

  return (
    <div className="mt-3 rounded-md border border-line p-3 text-sm">
      <p className="mb-2">
        {result.matched ? (
          <Tag className="text-ok">matches</Tag>
        ) : (
          <Tag className="text-muted">does not match</Tag>
        )}
        {result.error ? <span className="ml-2 text-xs text-bad">{result.error}</span> : null}
      </p>
      {actions.length ? (
        <ol className="grid gap-1.5 text-xs">
          {actions.map((action, index) => (
            <li key={index}>
              <span className="font-medium">
                {ACTION_LABEL[String(action.type)] ?? String(action.type)}
              </span>
              {action.task ? <span className="ml-2 font-mono">{String(action.task)}</span> : null}
              <span className="ml-2 text-muted">{String(action.outcome)}</span>
              {isObject(action.detail) ? (
                <pre className="mt-1 overflow-auto rounded bg-subtle p-2">
                  {JSON.stringify(action.detail, null, 2)}
                </pre>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
