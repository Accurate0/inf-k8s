import { useState } from 'react';
import { graphql } from 'react-relay';
import { Button, Card, Empty } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { inputClass } from '../flags/flags';
import type { PeopleTabCreateAgentMutation } from './__generated__/PeopleTabCreateAgentMutation.graphql';
import type { PeopleTabUpdateUserMutation } from './__generated__/PeopleTabUpdateUserMutation.graphql';
import { Avatar, Labeled } from './parts';
import { WRITE } from './task';

const createAgent = graphql`
  mutation PeopleTabCreateAgentMutation($input: TasksCreateAgentInput!) {
    tasksCreateAgent(input: $input) {
      kind
      name
    }
  }
`;

const updateUser = graphql`
  mutation PeopleTabUpdateUserMutation($input: TasksUpdateUserInput!) {
    tasksUpdateUser(input: $input) {
      kind
      name
      displayName
      disabled
    }
  }
`;

export interface Person {
  readonly kind: string;
  readonly name: string;
  readonly displayName: string | null | undefined;
  readonly disabled: boolean;
  readonly lastSeenAt?: string | null | undefined;
}

export interface Workload {
  readonly status: string;
  readonly assignees: readonly { readonly kind: string; readonly name: string }[];
}

const OPEN = new Set(['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW']);

function openCounts(tasks: readonly Workload[]) {
  const counts = new Map<string, number>();
  for (const task of tasks.filter((entry) => OPEN.has(entry.status))) {
    for (const assignee of task.assignees) {
      const key = `${assignee.kind}:${assignee.name}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

export function PeopleTab({
  users,
  tasks,
  onChange,
}: {
  users: readonly Person[];
  tasks: readonly Workload[];
  onChange: () => void;
}) {
  const counts = openCounts(tasks);
  const people = users.filter((user) => user.kind === 'USER');
  const agents = users.filter((user) => user.kind === 'AGENT');
  const automation = users.filter((user) => user.kind === 'AUTOMATION');

  return (
    <div className="grid gap-6">
      <Card title="People">
        {people.length ? (
          <ul className="divide-y divide-line">
            {people.map((user) => (
              <PersonRow
                key={user.name}
                person={user}
                open={counts.get(`USER:${user.name}`) ?? 0}
                onChange={onChange}
              />
            ))}
          </ul>
        ) : (
          <Empty>People appear here once they have signed in to the console or used the API.</Empty>
        )}
      </Card>
      <Agents agents={agents} counts={counts} onChange={onChange} />
      {automation.length ? (
        <Card title="Automation">
          <p className="px-4 pt-3 text-xs text-muted">
            Automation rules act as this user. History shows the rule beside it, like
            automation/Done when live. Disabling it pauses every rule.
          </p>
          <ul className="divide-y divide-line">
            {automation.map((user) => (
              <AutomationRow
                key={user.name}
                user={user}
                open={counts.get(`AUTOMATION:${user.name}`) ?? 0}
                onChange={onChange}
              />
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

function PersonRow({
  person,
  open,
  onChange,
}: {
  person: Person;
  open: number;
  onChange: () => void;
}) {
  const update = useAction<PeopleTabUpdateUserMutation>(updateUser, WRITE);
  const [displayName, setDisplayName] = useState(person.displayName ?? '');
  const changed = displayName.trim() !== (person.displayName ?? '');

  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-2">
      <Avatar kind="USER" name={person.name} className="ring-0" />
      <span className="w-40 truncate font-mono text-xs">{person.name}</span>
      <input
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="display name"
        aria-label="display name"
        className={cn(inputClass, 'h-7 w-56 text-xs')}
      />
      <Button
        disabled={!changed || !update.allowed}
        busy={update.busy}
        onClick={() =>
          update.run(
            {
              input: { kind: 'USER', name: person.name, displayName: displayName.trim() || null },
            },
            `${person.name} saved`,
            onChange,
          )
        }
      >
        Save
      </Button>
      <span className="ml-auto flex gap-4 text-xs text-muted">
        <span>{open} open</span>
        <span title={person.lastSeenAt ? absolute(person.lastSeenAt) : undefined}>
          {person.lastSeenAt ? `seen ${ago(person.lastSeenAt)}` : 'never seen'}
        </span>
      </span>
    </li>
  );
}

function Agents({
  agents,
  counts,
  onChange,
}: {
  agents: readonly Person[];
  counts: Map<string, number>;
  onChange: () => void;
}) {
  const create = useAction<PeopleTabCreateAgentMutation>(createAgent, WRITE);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');

  return (
    <Card title="Agents">
      <ul className="divide-y divide-line">
        {agents.map((agent) => (
          <AgentRow
            key={agent.name}
            agent={agent}
            open={counts.get(`AGENT:${agent.name}`) ?? 0}
            onChange={onChange}
          />
        ))}
      </ul>
      <form
        className="flex flex-wrap items-end gap-3 border-t border-line p-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.run(
            { input: { name: name.trim(), displayName: displayName.trim() || null } },
            `agent ${name.trim()} registered`,
            () => {
              setName('');
              setDisplayName('');
              onChange();
            },
          );
        }}
      >
        <Labeled label="Name, as agents pass it">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value.toLowerCase())}
            placeholder="claude-code"
            pattern="[a-z0-9][a-z0-9._\-]{0,99}"
            className={cn(inputClass, 'w-56 font-mono')}
          />
        </Labeled>
        <Labeled label="Display name">
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="optional"
            className={cn(inputClass, 'w-56')}
          />
        </Labeled>
        <Button variant="primary" type="submit" busy={create.busy} disabled={!create.allowed}>
          Register agent
        </Button>
      </form>
    </Card>
  );
}

function AgentRow({
  agent,
  open,
  onChange,
}: {
  agent: Person;
  open: number;
  onChange: () => void;
}) {
  const update = useAction<PeopleTabUpdateUserMutation>(updateUser, WRITE);
  const [name, setName] = useState(agent.name);
  const [displayName, setDisplayName] = useState(agent.displayName ?? '');
  const changed = name.trim() !== agent.name || displayName.trim() !== (agent.displayName ?? '');

  return (
    <li
      className={cn('flex flex-wrap items-center gap-3 px-4 py-2', agent.disabled && 'opacity-60')}
    >
      <Avatar kind="AGENT" name={agent.name} className="ring-0" />
      <input
        value={name}
        onChange={(e) => setName(e.target.value.toLowerCase())}
        aria-label="agent name"
        className={cn(inputClass, 'h-7 w-56 font-mono text-xs')}
      />
      <input
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="display name"
        aria-label="display name"
        className={cn(inputClass, 'h-7 w-56 text-xs')}
      />
      <Button
        disabled={!changed || !update.allowed}
        busy={update.busy}
        onClick={() =>
          update.run(
            {
              input: {
                kind: 'AGENT',
                name: agent.name,
                rename: name.trim(),
                displayName: displayName.trim() || null,
              },
            },
            name.trim() === agent.name ? 'agent saved' : `renamed ${agent.name} to ${name.trim()}`,
            onChange,
          )
        }
      >
        Save
      </Button>
      <Button
        variant="ghost"
        disabled={!update.allowed}
        onClick={() =>
          update.run(
            { input: { kind: 'AGENT', name: agent.name, disabled: !agent.disabled } },
            `${agent.name} ${agent.disabled ? 'enabled' : 'disabled'}`,
            onChange,
          )
        }
      >
        {agent.disabled ? 'Enable' : 'Disable'}
      </Button>
      <span className="ml-auto text-xs text-muted">
        {agent.disabled ? 'disabled · ' : ''}
        {open} open
      </span>
    </li>
  );
}

function AutomationRow({
  user,
  open,
  onChange,
}: {
  user: Person;
  open: number;
  onChange: () => void;
}) {
  const update = useAction<PeopleTabUpdateUserMutation>(updateUser, WRITE);
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const changed = displayName.trim() !== (user.displayName ?? '');

  return (
    <li
      className={cn('flex flex-wrap items-center gap-3 px-4 py-2', user.disabled && 'opacity-60')}
    >
      <Avatar kind="AUTOMATION" name={user.name} className="ring-0" />
      <span className="w-40 truncate font-mono text-xs">{user.name}</span>
      <input
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="display name"
        aria-label="display name"
        className={cn(inputClass, 'h-7 w-56 text-xs')}
      />
      <Button
        disabled={!changed || !update.allowed}
        busy={update.busy}
        onClick={() =>
          update.run(
            {
              input: {
                kind: 'AUTOMATION',
                name: user.name,
                displayName: displayName.trim() || null,
              },
            },
            `${user.name} saved`,
            onChange,
          )
        }
      >
        Save
      </Button>
      <Button
        variant="ghost"
        disabled={!update.allowed}
        onClick={() =>
          update.run(
            { input: { kind: 'AUTOMATION', name: user.name, disabled: !user.disabled } },
            user.disabled ? 'automation resumed' : 'automation paused',
            onChange,
          )
        }
      >
        {user.disabled ? 'Resume rules' : 'Pause rules'}
      </Button>
      <span className="ml-auto text-xs text-muted">
        {user.disabled ? 'paused · ' : ''}
        {open} open
      </span>
    </li>
  );
}
