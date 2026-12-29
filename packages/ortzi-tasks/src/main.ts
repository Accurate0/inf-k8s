import { env, readStdin, stdinIsTerminal } from '@ortzi/host';
import { GRAPH_URL, UsageError, age, cli, columns, graphql } from '@ortzi/kit';
import {
  type Assignee,
  ParseError,
  assigneeLabel,
  linkTarget,
  parseAssignee,
  parseLinkKind,
  parsePriority,
  parseStatus,
  parseStatuses,
  statusLabel,
} from './parse';

const USAGE = `usage: ortzi tasks <command> [flags]

reading:
  boards                          list boards
  ls                              open tasks, highest priority first
  show REF                        a task with its links, dependencies and recent activity

writing:
  board KEY NAME                  create a board, like \`board k8s "Cluster"\`
  add TITLE                       create a task on --board
  edit REF                        change --title, --body, --priority or --label
  move REF STATUS                 backlog, todo, in_progress, review, done or cancelled
  start REF                       assign yourself (or --agent) and move it to in_progress
  done REF                        move it to done; --note leaves a closing note
  cancel REF                      move it to cancelled; --note says why
  assign REF [WHO...]             add assignees: user:NAME, agent:NAME, NAME or me (default me)
  unassign REF [WHO...]           remove assignees, the same way
  note REF [TEXT]                 add a note; reads stdin when TEXT is - or missing
  link REF KIND TARGET            attach a repo, branch, commit, pr, run or url; a url target
                                  gets a short ref, like anurag/k8s#12 for a pull request
  unlink REF TARGET               remove a link by its ref or url
  block REF BLOCKER               REF waits until BLOCKER is done or cancelled
  unblock REF BLOCKER             drop that dependency

flags:
  --agent NAME                    act as this agent for your login (default: $ORTZI_AGENT)
  --board KEY                     board to add to or list (default: $ORTZI_TASKS_BOARD)
  --json                          print the graph's json instead of text
  --url URL                       GraphQL endpoint (default: $GRAPH_URL or ${GRAPH_URL})

ls:
  --status LIST                   comma-separated statuses (default: everything not done or cancelled)
  --all                           include done and cancelled
  --label LABEL                   only tasks with this label
  --assignee WHO                  only tasks assigned to WHO
  --mine                          only tasks assigned to you, or to --agent
  --blocked, --ready              only tasks waiting on others, or only those that aren't
  --search TEXT                   match title and body
  --limit N                       how many to show (default 50)

add, edit:
  --title TEXT                    edit only
  --body TEXT                     markdown; - reads stdin
  --priority N                    higher comes first (default 0)
  --label LABEL                   repeatable; on edit, replaces the labels
  --assign WHO                    add only, repeatable
  --blocked-by REF                add only, repeatable
  --status STATUS                 add only (default todo)

log in with \`ortzi login tasks\``;

const LIST_FIELDS = `ref title status priority labels blocked assignees { kind name } updatedAt`;

const FULL_FIELDS = `${LIST_FIELDS} body createdBy createdAt
  board { key name }
  blockedBy { ref title status }
  blocking { ref title status }
  links { id kind ref url title }
  events(first: 15) { kind actor body detail createdAt }`;

interface ListTask {
  ref: string;
  title: string;
  status: string;
  priority: number;
  labels: string[];
  blocked: boolean;
  assignees: Assignee[];
  updatedAt: string;
}

interface Related {
  ref: string;
  title: string;
  status: string;
}

interface FullTask extends ListTask {
  body: string;
  createdBy: string;
  createdAt: string;
  board: { key: string; name: string };
  blockedBy: Related[];
  blocking: Related[];
  links: { id: string; kind: string; ref: string; url: string | null; title: string | null }[];
  events: {
    kind: string;
    actor: string;
    body: string | null;
    detail: Record<string, unknown>;
    createdAt: string;
  }[];
}

interface Ctx {
  url: string;
  agent?: string;
  board?: string;
  json: boolean;
}

const flagString = (value: unknown) => (typeof value === 'string' ? value : undefined);

function readText(value: string | undefined): string | undefined {
  if (value !== '-' && value !== undefined) {
    return value;
  }
  if (value === undefined && stdinIsTerminal()) {
    return undefined;
  }
  return new TextDecoder().decode(readStdin());
}

function need(value: string | undefined, what: string): string {
  if (!value) {
    throw new UsageError(`missing ${what}\n\n${USAGE}`);
  }
  return value;
}

function parsed<T>(parse: () => T): T {
  try {
    return parse();
  } catch (error) {
    if (error instanceof ParseError) {
      throw new UsageError(error.message);
    }
    throw error;
  }
}

function resolveWho(values: string[]): (Assignee | null)[] {
  const list = values.length ? values : ['me'];
  return list.map((value) => {
    const who = parsed(() => parseAssignee(value));
    return who === 'me' ? null : who;
  });
}

const query = <T>(ctx: Ctx, document: string, variables: Record<string, unknown> = {}) =>
  graphql<T>(document, variables, { url: ctx.url });

const assigneesText = (task: ListTask) => task.assignees.map(assigneeLabel).join(', ');

function printRows(tasks: ListTask[]) {
  if (!tasks.length) {
    console.log('no tasks');
    return;
  }

  const now = Date.now();
  console.log(
    columns(
      ['REF', 'STATUS', 'PRI', 'TITLE', 'ASSIGNEES', 'LABELS', 'UPDATED'],
      tasks.map((task) => [
        task.ref,
        `${statusLabel(task.status)}${task.blocked ? ' (blocked)' : ''}`,
        String(task.priority),
        task.title.length > 60 ? `${task.title.slice(0, 59)}…` : task.title,
        assigneesText(task),
        task.labels.join(','),
        age(task.updatedAt, now),
      ]),
    ),
  );
}

function eventText(event: FullTask['events'][number]): string {
  const detail = event.detail;
  switch (event.kind) {
    case 'STATUS':
      return `${statusLabel(String(detail.from))} → ${statusLabel(String(detail.to))}`;
    case 'ASSIGNED':
    case 'UNASSIGNED':
      return `${event.kind.toLowerCase()} ${detail.kind === 'agent' ? 'agent:' : ''}${detail.name}`;
    case 'LINK':
      return `${detail.action === 'remove' ? 'unlinked' : 'linked'} ${detail.kind} ${detail.ref}`;
    case 'DEPENDENCY':
      return `${detail.action === 'remove' ? 'unblocked from' : 'blocked by'} ${detail.blockedBy}`;
    case 'EDITED':
      return `edited ${((detail.fields as string[] | undefined) ?? []).join(', ')}`;
    case 'NOTE':
      return 'note';
    default:
      return event.kind.toLowerCase();
  }
}

function printTask(task: FullTask) {
  const now = Date.now();
  const lines = [
    `${task.ref}  ${task.title}`,
    `status: ${statusLabel(task.status)}${task.blocked ? ' (blocked)' : ''}   priority: ${task.priority}${
      task.labels.length ? `   labels: ${task.labels.join(', ')}` : ''
    }`,
    `assignees: ${assigneesText(task) || 'none'}`,
    `created by ${task.createdBy} ${age(task.createdAt, now)} ago, updated ${age(task.updatedAt, now)} ago`,
  ];
  for (const [label, list] of [
    ['blocked by', task.blockedBy],
    ['blocking', task.blocking],
  ] as const) {
    if (list.length) {
      lines.push(`${label}:`);
      lines.push(
        ...list.map((other) => `  ${other.ref}  ${statusLabel(other.status)}  ${other.title}`),
      );
    }
  }
  if (task.links.length) {
    lines.push('links:');
    lines.push(
      ...task.links.map((link) =>
        `  ${link.kind.toLowerCase()}  ${link.ref}${link.url && link.url !== link.ref ? `  ${link.url}` : ''}${
          link.title ? `  ${link.title}` : ''
        }`.trimEnd(),
      ),
    );
  }
  if (task.body.trim()) {
    lines.push('', task.body.trim());
  }
  if (task.events.length) {
    lines.push('', 'activity:');
    for (const event of task.events) {
      lines.push(`  ${age(event.createdAt, now).padStart(4)}  ${event.actor}  ${eventText(event)}`);
      if (event.body) {
        lines.push(
          ...event.body
            .trim()
            .split('\n')
            .map((line) => `        ${line}`),
        );
      }
    }
  }
  console.log(lines.join('\n'));
}

function printChanged(ctx: Ctx, task: ListTask) {
  if (ctx.json) {
    console.log(JSON.stringify(task, null, 2));
    return;
  }
  console.log(
    `${task.ref}  ${statusLabel(task.status)}${task.blocked ? ' (blocked)' : ''}  ${task.title}${
      task.assignees.length ? `  [${assigneesText(task)}]` : ''
    }`,
  );
}

function mutate(ctx: Ctx, field: string, args: string, variables: Record<string, unknown>) {
  const data = query<Record<string, ListTask>>(
    ctx,
    `mutation (${args}) { result: ${field} { ${LIST_FIELDS} } }`,
    variables,
  );
  printChanged(ctx, data.result!);
  return 0;
}

const moveTo = (ctx: Ctx, ref: string, status: string, note?: string) => {
  if (note) {
    query(
      ctx,
      'mutation ($ref: String!, $body: String!, $agent: String) { tasksAddNote(ref: $ref, body: $body, agent: $agent) { ref } }',
      {
        ref,
        body: note,
        agent: ctx.agent,
      },
    );
  }
  return mutate(
    ctx,
    'tasksMoveTask(ref: $ref, status: $status, agent: $agent)',
    '$ref: String!, $status: TasksStatus!, $agent: String',
    {
      ref,
      status: status.toUpperCase(),
      agent: ctx.agent,
    },
  );
};

export const run = cli({
  usage: USAGE,
  flags: {
    url: { type: 'string' },
    agent: { type: 'string' },
    board: { type: 'string' },
    json: { type: 'boolean' },
    status: { type: 'string' },
    all: { type: 'boolean' },
    label: { type: 'string', multiple: true },
    assignee: { type: 'string' },
    mine: { type: 'boolean' },
    blocked: { type: 'boolean' },
    ready: { type: 'boolean' },
    search: { type: 'string' },
    limit: { type: 'string' },
    title: { type: 'string' },
    body: { type: 'string' },
    priority: { type: 'string' },
    assign: { type: 'string', multiple: true },
    'blocked-by': { type: 'string', multiple: true },
    note: { type: 'string' },
  },
  setup: (values) => {
    const vars = env();
    return {
      url: flagString(values.url) ?? vars.GRAPH_URL ?? GRAPH_URL,
      agent: flagString(values.agent) ?? (vars.ORTZI_AGENT || undefined),
      board: flagString(values.board) ?? (vars.ORTZI_TASKS_BOARD || undefined),
      json: values.json === true,
    } satisfies Ctx;
  },
  commands: {
    boards: (ctx) => {
      const data = query<{
        tasksBoards: { key: string; name: string; counts: { status: string; count: number }[] }[];
      }>(ctx, '{ tasksBoards { key name counts { status count } } }');
      if (ctx.json) {
        console.log(JSON.stringify(data.tasksBoards, null, 2));
        return 0;
      }
      if (!data.tasksBoards.length) {
        console.log('no boards; create one with `ortzi tasks board KEY NAME`');
        return 0;
      }
      console.log(
        columns(
          ['KEY', 'NAME', 'OPEN', 'DONE'],
          data.tasksBoards.map((board) => {
            const closed = board.counts
              .filter((count) => count.status === 'DONE' || count.status === 'CANCELLED')
              .reduce((sum, count) => sum + count.count, 0);
            const total = board.counts.reduce((sum, count) => sum + count.count, 0);
            return [board.key, board.name, String(total - closed), String(closed)];
          }),
        ),
      );
      return 0;
    },

    board: (ctx, _values, [key, ...name]) => {
      const data = query<{ tasksCreateBoard: { key: string; name: string } }>(
        ctx,
        'mutation ($input: TasksCreateBoardInput!) { tasksCreateBoard(input: $input) { key name } }',
        { input: { key: need(key, 'KEY'), name: need(name.join(' '), 'NAME') } },
      );
      console.log(
        ctx.json
          ? JSON.stringify(data.tasksCreateBoard, null, 2)
          : `created board ${data.tasksCreateBoard.key}`,
      );
      return 0;
    },

    ls: (ctx, values) => {
      if (values.blocked && values.ready) {
        throw new UsageError('--blocked and --ready contradict each other');
      }

      const status = parsed(() => parseStatuses(flagString(values.status)));
      const assignee = flagString(values.assignee);
      const who = assignee === undefined ? undefined : parsed(() => parseAssignee(assignee));
      const limit = Number(flagString(values.limit) ?? 50);
      if (!Number.isInteger(limit) || limit <= 0) {
        throw new UsageError(`invalid --limit ${values.limit}`);
      }

      const filter = {
        board: ctx.board,
        status: (
          status ?? (values.all ? undefined : ['backlog', 'todo', 'in_progress', 'review'])
        )?.map((value) => value.toUpperCase()),
        label: (values.label as string[])[0],
        assignee: who === 'me' ? undefined : who,
        mine: values.mine === true || who === 'me' ? true : undefined,
        agent: ctx.agent,
        blocked: values.blocked ? true : values.ready ? false : undefined,
        search: flagString(values.search),
      };
      const data = query<{ tasksTasks: { totalCount: number; edges: { node: ListTask }[] } }>(
        ctx,
        `query ($filter: TasksFilter!, $first: Int) {
          tasksTasks(filter: $filter, first: $first) { totalCount edges { node { ${LIST_FIELDS} } } }
        }`,
        { filter, first: limit },
      );

      const tasks = data.tasksTasks.edges.map((edge) => edge.node);
      if (ctx.json) {
        console.log(JSON.stringify(tasks, null, 2));
        return 0;
      }
      printRows(tasks);
      if (data.tasksTasks.totalCount > tasks.length) {
        console.log(`… ${data.tasksTasks.totalCount - tasks.length} more; raise --limit`);
      }
      return 0;
    },

    show: (ctx, _values, [ref]) => {
      const data = query<{ tasksTask: FullTask | null }>(
        ctx,
        `query ($ref: String!) { tasksTask(ref: $ref) { ${FULL_FIELDS} } }`,
        { ref: need(ref, 'REF') },
      );
      if (!data.tasksTask) {
        console.error(`no task ${ref}`);
        return 1;
      }
      if (ctx.json) {
        console.log(JSON.stringify(data.tasksTask, null, 2));
        return 0;
      }
      printTask(data.tasksTask);
      return 0;
    },

    add: (ctx, values, title) => {
      const assignees = (values.assign as string[]).map((value) => {
        const who = parsed(() => parseAssignee(value));
        if (who !== 'me') {
          return who;
        }
        return ctx.agent ? { kind: 'AGENT', name: ctx.agent } : null;
      });
      const input = {
        board: need(ctx.board, '--board (or $ORTZI_TASKS_BOARD)'),
        title: need(title.join(' '), 'TITLE'),
        body: readText(flagString(values.body)) ?? '',
        priority: parsed(() => parsePriority(flagString(values.priority))) ?? 0,
        labels: values.label as string[],
        status: parsed(() => parseStatus(flagString(values.status) ?? 'todo')).toUpperCase(),
        assignees: assignees.filter((who) => who !== null),
        blockedBy: values['blocked-by'] as string[],
        agent: ctx.agent,
      };

      const data = query<{ tasksCreateTask: ListTask }>(
        ctx,
        `mutation ($input: TasksCreateTaskInput!) { tasksCreateTask(input: $input) { ${LIST_FIELDS} } }`,
        { input },
      );
      if (assignees.includes(null)) {
        return mutate(
          ctx,
          'tasksAssign(ref: $ref, agent: $agent)',
          '$ref: String!, $agent: String',
          {
            ref: data.tasksCreateTask.ref,
            agent: ctx.agent,
          },
        );
      }
      printChanged(ctx, data.tasksCreateTask);
      return 0;
    },

    edit: (ctx, values, [ref]) => {
      const labels = values.label as string[];
      const input = {
        ref: need(ref, 'REF'),
        title: flagString(values.title),
        body: values.body === undefined ? undefined : readText(flagString(values.body)),
        priority: parsed(() => parsePriority(flagString(values.priority))),
        labels: labels.length ? labels : undefined,
        agent: ctx.agent,
      };
      if (
        [input.title, input.body, input.priority, input.labels].every(
          (value) => value === undefined,
        )
      ) {
        throw new UsageError('nothing to change; pass --title, --body, --priority or --label');
      }
      return mutate(ctx, 'tasksUpdateTask(input: $input)', '$input: TasksUpdateTaskInput!', {
        input,
      });
    },

    move: (ctx, _values, [ref, status]) =>
      moveTo(
        ctx,
        need(ref, 'REF'),
        parsed(() => parseStatus(need(status, 'STATUS'))),
      ),

    start: (ctx, _values, [ref]) => {
      query(
        ctx,
        'mutation ($ref: String!, $agent: String) { tasksAssign(ref: $ref, agent: $agent) { ref } }',
        {
          ref: need(ref, 'REF'),
          agent: ctx.agent,
        },
      );
      return moveTo(ctx, ref!, 'in_progress');
    },

    done: (ctx, values, [ref]) => moveTo(ctx, need(ref, 'REF'), 'done', flagString(values.note)),

    cancel: (ctx, values, [ref]) =>
      moveTo(ctx, need(ref, 'REF'), 'cancelled', flagString(values.note)),

    assign: (ctx, _values, [ref, ...who]) => {
      need(ref, 'REF');
      let code = 0;
      for (const assignee of resolveWho(who)) {
        code = mutate(
          ctx,
          'tasksAssign(ref: $ref, assignee: $assignee, agent: $agent)',
          '$ref: String!, $assignee: TasksAssigneeInput, $agent: String',
          { ref, assignee, agent: ctx.agent },
        );
      }
      return code;
    },

    unassign: (ctx, _values, [ref, ...who]) => {
      need(ref, 'REF');
      let code = 0;
      for (const assignee of resolveWho(who)) {
        code = mutate(
          ctx,
          'tasksUnassign(ref: $ref, assignee: $assignee, agent: $agent)',
          '$ref: String!, $assignee: TasksAssigneeInput, $agent: String',
          { ref, assignee, agent: ctx.agent },
        );
      }
      return code;
    },

    note: (ctx, _values, [ref, ...text]) => {
      const body = readText(text.length ? text.join(' ') : undefined);
      return mutate(
        ctx,
        'tasksAddNote(ref: $ref, body: $body, agent: $agent)',
        '$ref: String!, $body: String!, $agent: String',
        {
          ref: need(ref, 'REF'),
          body: need(body?.trim(), 'TEXT (or pipe it on stdin)'),
          agent: ctx.agent,
        },
      );
    },

    link: (ctx, values, [ref, kind, target]) => {
      const { ref: linkRef, url } = linkTarget(need(target, 'TARGET'));
      return mutate(
        ctx,
        'tasksAddLink(ref: $ref, link: $link, agent: $agent)',
        '$ref: String!, $link: TasksLinkInput!, $agent: String',
        {
          ref: need(ref, 'REF'),
          link: {
            kind: parsed(() => parseLinkKind(need(kind, 'KIND'))),
            ref: linkRef,
            url,
            title: flagString(values.title),
          },
          agent: ctx.agent,
        },
      );
    },

    unlink: (ctx, _values, [ref, target]) => {
      const wanted = linkTarget(need(target, 'TARGET')).ref;
      const data = query<{
        tasksTask: { links: { id: string; ref: string; url: string | null }[] } | null;
      }>(ctx, 'query ($ref: String!) { tasksTask(ref: $ref) { links { id ref url } } }', {
        ref: need(ref, 'REF'),
      });
      const link = data.tasksTask?.links.find(
        (candidate) => candidate.ref === wanted || candidate.url === target,
      );
      if (!link) {
        console.error(`${ref} has no link ${target}`);
        return 1;
      }
      return mutate(ctx, 'tasksRemoveLink(id: $id, agent: $agent)', '$id: ID!, $agent: String', {
        id: link.id,
        agent: ctx.agent,
      });
    },

    block: (ctx, _values, [ref, blocker]) =>
      mutate(
        ctx,
        'tasksAddDependency(ref: $ref, blockedBy: $blockedBy, agent: $agent)',
        '$ref: String!, $blockedBy: String!, $agent: String',
        { ref: need(ref, 'REF'), blockedBy: need(blocker, 'BLOCKER'), agent: ctx.agent },
      ),

    unblock: (ctx, _values, [ref, blocker]) =>
      mutate(
        ctx,
        'tasksRemoveDependency(ref: $ref, blockedBy: $blockedBy, agent: $agent)',
        '$ref: String!, $blockedBy: String!, $agent: String',
        { ref: need(ref, 'REF'), blockedBy: need(blocker, 'BLOCKER'), agent: ctx.agent },
      ),
  },
});
