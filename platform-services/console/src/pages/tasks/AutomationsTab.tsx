import { ChevronDown, ChevronRight, Pencil, Plus, ShieldCheck, Zap } from 'lucide-react';
import { Suspense, useCallback, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Button, Card, Empty, Spinner, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import type { AutomationsTabQuery } from './__generated__/AutomationsTabQuery.graphql';
import type { AutomationsTabRunsQuery } from './__generated__/AutomationsTabRunsQuery.graphql';
import type { AutomationsTabToggleMutation } from './__generated__/AutomationsTabToggleMutation.graphql';
import { AutomationEditor, type Saved, type TriggerInfo } from './AutomationEditor';
import {
  AUTOMATION_WRITE,
  describeAction,
  isWorkflowRule,
  TRANSITION,
  triggerLabel,
} from './automation';

const toggle = graphql`
  mutation AutomationsTabToggleMutation($input: TasksUpdateAutomationInput!) {
    tasksUpdateAutomation(input: $input) {
      id
      enabled
    }
  }
`;

export function AutomationsTab({ board }: { board: string }) {
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);
  const [editing, setEditing] = useState<string | 'new' | 'new-workflow' | null>(null);

  const data = useLazyLoadQuery<AutomationsTabQuery>(
    graphql`
      query AutomationsTabQuery($board: String!) {
        tasksAutomations(board: $board) {
          id
          name
          slug
          enabled
          trigger
          key
          conditions
          actions
          createdBy
          lastRunAt
          runCount
        }
        tasksAutomationTriggers {
          trigger
          description
          fields {
            path
            description
            example
            values
          }
        }
      }
    `,
    { board },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  const rules = data.tasksAutomations ?? [];
  const workflow = rules.filter((rule) => isWorkflowRule(rule.trigger));
  const automations = rules.filter((rule) => !isWorkflowRule(rule.trigger));
  const triggers: readonly TriggerInfo[] = data.tasksAutomationTriggers ?? [];
  const create = useAction<AutomationsTabToggleMutation>(toggle, AUTOMATION_WRITE);
  const done = () => {
    setEditing(null);
    refresh();
  };

  const list = (shown: readonly Rule[], empty: string) =>
    shown.length ? (
      <Card>
        <ul className="divide-y divide-line">
          {shown.map((rule) =>
            editing === rule.id ? (
              <li key={rule.id} className="p-4">
                <AutomationEditor
                  board={board}
                  triggers={triggers}
                  saved={rule as Saved}
                  onDone={done}
                />
              </li>
            ) : (
              <RuleRow
                key={rule.id}
                rule={rule}
                triggers={triggers}
                onEdit={() => setEditing(rule.id)}
              />
            ),
          )}
        </ul>
      </Card>
    ) : (
      <Card>
        <Empty>{empty}</Empty>
      </Card>
    );

  return (
    <div className="grid gap-6">
      <section className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="max-w-3xl">
            <h3 className="text-sm font-semibold">Workflow rules</h3>
            <p className="text-sm text-muted">
              Checked before a task's status changes. When a rule's conditions hold, it assigns
              whoever moves the task, or refuses the move with its message unless they give a reason
              to override, which is posted as a comment.
            </p>
          </div>
          <Button
            className="ml-auto"
            disabled={!create.allowed}
            title={create.denied}
            onClick={() => setEditing('new-workflow')}
          >
            <Plus className="size-4" />
            New workflow rule
          </Button>
        </div>

        {editing === 'new-workflow' ? (
          <AutomationEditor board={board} triggers={triggers} trigger={TRANSITION} onDone={done} />
        ) : null}

        {list(workflow, 'No workflow rules on this board.')}
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="max-w-3xl">
            <h3 className="text-sm font-semibold">Automations</h3>
            <p className="text-sm text-muted">
              Rules act on this board's tasks when something happens: a task changes, a commit names
              a task, an app finishes deploying, or an alert fires. Each rule checks its conditions
              against the event, then runs its actions in order.
            </p>
          </div>
          <Button
            variant="primary"
            className="ml-auto"
            disabled={!create.allowed}
            title={create.denied}
            onClick={() => setEditing('new')}
          >
            <Plus className="size-4" />
            New automation
          </Button>
        </div>

        {editing === 'new' ? (
          <AutomationEditor board={board} triggers={triggers} onDone={done} />
        ) : null}

        {list(automations, 'No automations on this board yet.')}
      </section>
    </div>
  );
}

type Rule = NonNullable<AutomationsTabQuery['response']['tasksAutomations']>[number];

function RuleRow({
  rule,
  triggers,
  onEdit,
}: {
  rule: Rule;
  triggers: readonly TriggerInfo[];
  onEdit: () => void;
}) {
  const [open, setOpen] = useState(false);
  const update = useAction<AutomationsTabToggleMutation>(toggle, AUTOMATION_WRITE);
  const actions = Array.isArray(rule.actions) ? (rule.actions as Record<string, unknown>[]) : [];
  const description = triggers.find((t) => t.trigger === rule.trigger)?.description;
  const workflow = isWorkflowRule(rule.trigger);

  return (
    <li className={cn(!rule.enabled && 'bg-subtle/40')}>
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        {workflow ? (
          <ShieldCheck className={cn('size-4', rule.enabled ? 'text-accent' : 'text-muted')} />
        ) : (
          <>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="text-muted hover:text-fg"
              aria-label={open ? 'hide runs' : 'show runs'}
            >
              {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
            <Zap className={cn('size-4', rule.enabled ? 'text-warn' : 'text-muted')} />
          </>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('font-medium', !rule.enabled && 'text-muted')}>{rule.name}</span>
            <span
              className="font-mono text-xs text-muted"
              title="history shows this rule as automation/{slug}"
            >
              {rule.slug}
            </span>
            {workflow ? null : <Tag>{triggerLabel(rule.trigger)}</Tag>}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted" title={description}>
            {actions.map(describeAction).join(' → ') || 'no actions'}
          </p>
        </div>
        {workflow ? null : (
          <span
            className="text-xs text-muted"
            title={rule.lastRunAt ? absolute(rule.lastRunAt) : undefined}
          >
            {rule.runCount} {rule.runCount === 1 ? 'run' : 'runs'}
            {rule.lastRunAt ? ` · last ${ago(rule.lastRunAt)}` : ''}
          </span>
        )}
        <EnabledSwitch
          enabled={rule.enabled}
          busy={update.busy}
          allowed={update.allowed}
          denied={update.denied}
          onToggle={() =>
            update.run(
              { input: { id: rule.id, enabled: !rule.enabled } },
              `${rule.name} ${rule.enabled ? 'off' : 'on'}`,
            )
          }
        />
        <Button variant="ghost" disabled={!update.allowed} title={update.denied} onClick={onEdit}>
          <Pencil className="size-3.5" />
          Edit
        </Button>
      </div>
      {open && !workflow ? (
        <div className="border-t border-line bg-subtle/30 px-4 py-3">
          <Suspense fallback={<Spinner label="runs" />}>
            <Runs id={rule.id} />
          </Suspense>
        </div>
      ) : null}
    </li>
  );
}

function EnabledSwitch({
  enabled,
  busy,
  allowed,
  denied,
  onToggle,
}: {
  enabled: boolean;
  busy: boolean;
  allowed: boolean;
  denied?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      disabled={!allowed || busy}
      title={denied ?? (enabled ? 'Runs on new events' : 'Skips every event')}
      onClick={onToggle}
      className="inline-flex items-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
          enabled ? 'bg-ok' : 'bg-idle/50',
        )}
      >
        <span
          className={cn(
            'inline-block size-4 rounded-full bg-white shadow transition-transform',
            enabled ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </span>
      {enabled ? 'on' : 'off'}
    </button>
  );
}

const RUN_TONE: Record<string, string> = {
  APPLIED: 'text-ok',
  SKIPPED: 'text-muted',
  FAILED: 'text-bad',
};

function Runs({ id }: { id: string }) {
  const data = useLazyLoadQuery<AutomationsTabRunsQuery>(
    graphql`
      query AutomationsTabRunsQuery($id: ID!) {
        tasksAutomation(id: $id) {
          runs(first: 20) {
            id
            status
            error
            actions
            createdAt
            tasks {
              ref
              title
            }
            event {
              summary
            }
          }
        }
      }
    `,
    { id },
    { fetchPolicy: 'store-and-network' },
  );

  const runs = data.tasksAutomation?.runs ?? [];
  if (!runs.length) {
    return <p className="text-sm text-muted">It hasn't matched an event yet.</p>;
  }

  return (
    <ol className="space-y-2 text-sm">
      {runs.map((run) => {
        const actions = Array.isArray(run.actions)
          ? (run.actions as Record<string, unknown>[])
          : [];
        return (
          <li key={run.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className={cn('w-16 shrink-0 text-xs font-medium', RUN_TONE[run.status])}>
              {run.status.toLowerCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-muted">{run.event?.summary ?? 'event pruned'}</span>
              {run.tasks.length ? (
                <span className="ml-2">
                  {run.tasks.map((task) => (
                    <Link
                      key={task.ref}
                      to={`/tasks/${task.ref}`}
                      title={task.title}
                      className="mr-2 font-mono text-xs text-accent hover:underline"
                    >
                      {task.ref}
                    </Link>
                  ))}
                </span>
              ) : null}
              {actions.length ? (
                <span className="block text-xs text-muted">
                  {actions
                    .map((action) => `${String(action.type)}: ${String(action.outcome)}`)
                    .join(' · ')}
                </span>
              ) : null}
              {run.error ? <span className="block text-xs text-bad">{run.error}</span> : null}
            </span>
            <span className="shrink-0 text-xs text-muted" title={absolute(run.createdAt)}>
              {ago(run.createdAt)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
