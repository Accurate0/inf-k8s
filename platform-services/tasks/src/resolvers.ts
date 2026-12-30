import type { BoardEvent, Bus } from './bus.ts';
import type { Context, Resolvers } from './schema.ts';
import { forgejoTarget } from './links.ts';
import {
  type AssigneeRef,
  type Caller,
  type Filter,
  notFound,
  invalid,
  type NewLink,
  type Store,
  type TaskView,
} from './store.ts';
import type {
  Assignee,
  Board,
  Comment,
  Event,
  Link,
  Priority,
  Status,
  TaskType,
  User,
} from './tables.ts';

const upper = (value: string) => value.toUpperCase();
const lower = <T extends string>(value: string) => value.toLowerCase() as T;

const id = (node: string, key: string | number) => `tasks:${node}:${key}`;

function decodeId(value: string, node: string): string {
  const prefix = `tasks:${node}:`;
  if (!value.startsWith(prefix)) {
    throw invalid(`expected a ${node} id`);
  }
  return value.slice(prefix.length);
}

interface AssigneeInput {
  kind: string;
  name: string;
}

const assigneeRef = (input: AssigneeInput | null | undefined): AssigneeRef | undefined =>
  input ? { kind: lower(input.kind), name: input.name } : undefined;

const MAX_AGENT = 100;

function caller(context: Context, agent?: string | null): Caller {
  const trimmed = agent?.trim();
  if (trimmed && trimmed.length > MAX_AGENT) {
    throw invalid(`agent must be at most ${MAX_AGENT} characters`);
  }
  return { name: context.principal.name, agent: trimmed || undefined };
}

const board = (row: Board) => ({ __typename: 'TasksBoard', ...row });

const repository = (fullName: string) => ({ __typename: 'ForgejoRepository', fullName });
const fluxApp = (name: string) => ({ __typename: 'FluxApp', name });
const task = (view: TaskView) => ({ __typename: 'TasksTask', ...view });

const commitOf = (repo: string, sha: string) => ({
  __typename: 'ForgejoCommit',
  repository: repository(repo),
  sha,
});

const pullRequestOf = (repo: string, number: number) => ({
  __typename: 'ForgejoPullRequest',
  repository: repository(repo),
  number,
});

function targets(links: Link[], kind: 'commit' | 'pr') {
  const seen = new Map<string, ReturnType<typeof commitOf> | ReturnType<typeof pullRequestOf>>();
  for (const link of links) {
    const target = forgejoTarget(link);
    if (target?.kind !== kind) {
      continue;
    }
    seen.set(
      `${target.repo}:${target.value}`,
      kind === 'commit'
        ? commitOf(target.repo, target.value)
        : pullRequestOf(target.repo, Number(target.value)),
    );
  }
  return [...seen.values()];
}

const queue = <T>(subscribe: (push: (value: T) => void) => Promise<() => Promise<void>>) => {
  const pending: T[] = [];
  let waiting: ((result: IteratorResult<T>) => void) | undefined;
  let done = false;
  const ready = subscribe((value) => {
    if (done) {
      return;
    }
    if (waiting) {
      const resolve = waiting;
      waiting = undefined;
      resolve({ value, done: false });
      return;
    }
    pending.push(value);
    if (pending.length > 100) {
      pending.shift();
    }
  });

  const finish = async (): Promise<IteratorResult<T>> => {
    done = true;
    waiting?.({ value: undefined, done: true });
    waiting = undefined;
    await (
      await ready
    )();
    return { value: undefined, done: true };
  };

  const iterator: AsyncIterableIterator<T> = {
    async next() {
      await ready;
      if (pending.length) {
        return { value: pending.shift()!, done: false };
      }
      if (done) {
        return { value: undefined, done: true };
      }
      return new Promise((resolve) => {
        waiting = resolve;
      });
    },
    return: finish,
    throw: async (error) => {
      await finish();
      throw error;
    },
    [Symbol.asyncIterator]() {
      return iterator;
    },
  };
  return iterator;
};

export function resolvers(store: Store, bus: Bus): Resolvers {
  const required = async <T>(value: Promise<T | undefined>, what: string): Promise<T> => {
    const found = await value;
    if (!found) {
      throw notFound(what);
    }
    return found;
  };

  const entity = async (representation: { __typename?: string; id?: string; name?: string }) => {
    const value = representation.id ?? '';
    switch (representation.__typename) {
      case 'TasksBoard': {
        const row = value.startsWith('tasks:board:')
          ? await store.boardById(decodeId(value, 'board'))
          : undefined;
        return row ? board(row) : null;
      }
      case 'TasksTask': {
        const view = value.startsWith('tasks:task:')
          ? await store.taskById(decodeId(value, 'task'))
          : undefined;
        return view ? task(view) : null;
      }
      case 'FluxApp':
        return representation.name ? fluxApp(representation.name) : null;
      default:
        return null;
    }
  };

  return {
    Query: {
      tasksBoards: async () => (await store.boards()).map(board),
      tasksBoard: async (_, args: { key: string }) => {
        const row = await store.board(args.key);
        return row ? board(row) : null;
      },
      tasksTask: async (_, args: { ref: string }) => {
        const view = await store.task(args.ref);
        return view ? task(view) : null;
      },
      tasksTasks: async (
        _,
        args: {
          filter: Filter & { status?: string[]; type?: string[]; assignee?: AssigneeInput };
          first: number;
          after?: string;
        },
        context,
      ) => {
        const filter: Filter = {
          ...args.filter,
          status: args.filter.status?.map((status) => lower<Status>(status)),
          type: args.filter.type?.map((type) => lower<TaskType>(type)),
          assignee: assigneeRef(args.filter.assignee),
        };
        const page = await store.list(filter, caller(context), args.first, args.after);
        return {
          edges: page.tasks.map((view, index) => ({
            cursor: store.cursor(page.offset + index + 1),
            node: task(view),
          })),
          pageInfo: {
            hasPreviousPage: page.offset > 0,
            hasNextPage: page.more,
            startCursor: page.tasks.length ? store.cursor(page.offset + 1) : null,
            endCursor: page.tasks.length ? store.cursor(page.offset + page.tasks.length) : null,
          },
          totalCount: page.total,
        };
      },
      tasksUsers: (_, args: { kind?: string | null; includeDisabled?: boolean | null }) =>
        store.users(args.kind ? lower(args.kind) : null, args.includeDisabled ?? false),
      _entities: (
        _,
        args: { representations: { __typename?: string; id?: string; name?: string }[] },
      ) => Promise.all(args.representations.map(entity)),
      _service: () => ({ sdl: '' }),
    },

    Mutation: {
      tasksCreateAgent: (
        _,
        args: { input: { name: string; displayName?: string | null } },
        context,
      ) => store.createAgent(args.input.name, args.input.displayName, caller(context)),
      tasksUpdateUser: (
        _,
        args: {
          input: {
            kind: string;
            name: string;
            rename?: string | null;
            displayName?: string | null;
            disabled?: boolean | null;
          };
        },
      ) =>
        store.updateUser(lower(args.input.kind), args.input.name, {
          name: args.input.rename,
          displayName: args.input.displayName,
          disabled: args.input.disabled,
        }),
      tasksCreateBoard: async (
        _,
        args: { input: { key: string; name: string; repo?: string | null } },
      ) => board(await store.createBoard(args.input.key, args.input.name, args.input.repo)),
      tasksUpdateBoard: async (
        _,
        args: { input: { key: string; name?: string | null; repo?: string | null } },
      ) => board(await store.updateBoard(args.input.key, args.input)),
      tasksCreateTask: async (
        _,
        args: {
          input: {
            board: string;
            title: string;
            body: string;
            type: string;
            status: string;
            priority: string;
            labels: string[];
            applications: string[];
            assignees: AssigneeInput[];
            blockedBy: string[];
            parent?: string | null;
            dueDate?: string | null;
            estimate?: number | null;
            agent?: string;
          };
        },
        context,
      ) =>
        task(
          await store.createTask(
            {
              ...args.input,
              type: lower<TaskType>(args.input.type),
              status: lower<Status>(args.input.status),
              priority: lower<Priority>(args.input.priority),
              assignees: args.input.assignees.map((input) => assigneeRef(input)!),
            },
            caller(context, args.input.agent),
          ),
        ),
      tasksUpdateTask: async (
        _,
        args: {
          input: {
            ref: string;
            title?: string;
            body?: string;
            priority?: string;
            labels?: string[];
            applications?: string[];
            type?: string;
            parent?: string | null;
            dueDate?: string | null;
            estimate?: number | null;
            agent?: string;
          };
        },
        context,
      ) =>
        task(
          await store.updateTask(
            args.input.ref,
            {
              ...args.input,
              priority: args.input.priority ? lower<Priority>(args.input.priority) : undefined,
              type: args.input.type ? lower<TaskType>(args.input.type) : undefined,
            },
            caller(context, args.input.agent),
          ),
        ),
      tasksMoveTask: async (
        _,
        args: { ref: string; status?: string; after?: string; before?: string; agent?: string },
        context,
      ) =>
        task(
          await store.moveTask(
            args.ref,
            args.status ? lower<Status>(args.status) : undefined,
            { after: args.after, before: args.before },
            caller(context, args.agent),
          ),
        ),
      tasksAssign: async (
        _,
        args: { ref: string; assignee?: AssigneeInput; agent?: string },
        context,
      ) =>
        task(await store.assign(args.ref, assigneeRef(args.assignee), caller(context, args.agent))),
      tasksUnassign: async (
        _,
        args: { ref: string; assignee?: AssigneeInput; agent?: string },
        context,
      ) =>
        task(
          await store.unassign(args.ref, assigneeRef(args.assignee), caller(context, args.agent)),
        ),
      tasksAddComment: async (_, args: { ref: string; body: string; agent?: string }, context) =>
        task(await store.addComment(args.ref, args.body, caller(context, args.agent))),
      tasksEditComment: async (_, args: { id: string; body: string; agent?: string }, context) =>
        task(
          await store.editComment(
            decodeId(args.id, 'comment'),
            args.body,
            caller(context, args.agent),
          ),
        ),
      tasksDeleteComment: async (_, args: { id: string; agent?: string }, context) =>
        task(await store.deleteComment(decodeId(args.id, 'comment'), caller(context, args.agent))),
      tasksAddLink: async (
        _,
        args: { ref: string; link: NewLink & { kind: string }; agent?: string },
        context,
      ) =>
        task(
          await store.addLink(
            args.ref,
            { ...args.link, kind: lower(args.link.kind) },
            caller(context, args.agent),
          ),
        ),
      tasksRemoveLink: async (_, args: { id: string; agent?: string }, context) =>
        task(await store.removeLink(decodeId(args.id, 'link'), caller(context, args.agent))),
      tasksAddDependency: async (
        _,
        args: { ref: string; blockedBy: string; agent?: string },
        context,
      ) => task(await store.addDependency(args.ref, args.blockedBy, caller(context, args.agent))),
      tasksRemoveDependency: async (
        _,
        args: { ref: string; blockedBy: string; agent?: string },
        context,
      ) =>
        task(await store.removeDependency(args.ref, args.blockedBy, caller(context, args.agent))),
    },

    Subscription: {
      tasksBoardEvents: async (_, args: { board: string }) => {
        const key = args.board.toLowerCase();
        await required(store.board(key), `board ${args.board}`);

        const events = queue<BoardEvent>((push) => bus.subscribe(key, push));
        const iterator: AsyncIterableIterator<unknown> = {
          async next() {
            for (;;) {
              const next = await events.next();
              if (next.done) {
                return next;
              }
              const view = await store.taskById(next.value.taskId);
              if (view) {
                return {
                  value: {
                    kind: upper(next.value.kind),
                    actor: next.value.actor,
                    task: task(view),
                  },
                  done: false,
                };
              }
            }
          },
          return: () => events.return!(),
          throw: (error) => events.throw!(error),
          [Symbol.asyncIterator]() {
            return iterator;
          },
        };
        return iterator;
      },
    },

    TasksBoard: {
      id: (row: Board) => id('board', row.id),
      createdAt: (row: Board) => row.createdAt.toISOString(),
      repository: (row: Board) => (row.repo ? repository(row.repo) : null),
      counts: async (row: Board) =>
        (await store.counts(row.id)).map((entry) => ({
          status: upper(entry.status),
          count: entry.count,
        })),
    },

    TasksTask: {
      id: (view: TaskView) => id('task', view.id),
      ref: (view: TaskView) => `${view.boardKey}-${view.number}`,
      board: async (view: TaskView) =>
        board(await required(store.boardById(view.boardId), `board ${view.boardKey}`)),
      status: (view: TaskView) => upper(view.status),
      priority: (view: TaskView) => upper(view.priority),
      type: (view: TaskView) => upper(view.type),
      parent: async (view: TaskView) => {
        const parent = view.parentId ? await store.taskById(view.parentId) : undefined;
        return parent ? task(parent) : null;
      },
      applications: (view: TaskView) => view.applications.map(fluxApp),
      children: async (view: TaskView) => (await store.children(view.id)).map(task),
      comments: (view: TaskView) => store.comments(view.id),
      blockedBy: async (view: TaskView) => (await store.blockedBy(view.id)).map(task),
      blocking: async (view: TaskView) => (await store.blocking(view.id)).map(task),
      links: (view: TaskView) => store.links(view.id),
      commits: async (view: TaskView) => targets(await store.links(view.id), 'commit'),
      pullRequests: async (view: TaskView) => targets(await store.links(view.id), 'pr'),
      events: (view: TaskView, args: { first: number }) => store.events(view.id, args.first),
      createdAt: (view: TaskView) => view.createdAt.toISOString(),
      updatedAt: (view: TaskView) => view.updatedAt.toISOString(),
    },

    FluxApp: {
      tasks: async (row: { name: string }, args: { includeClosed?: boolean | null }) =>
        (await store.forApplication(row.name, args.includeClosed ?? false)).map(task),
    },

    TasksUser: {
      kind: (row: User) => upper(row.kind),
      createdAt: (row: User) => row.createdAt.toISOString(),
      lastSeenAt: (row: User) => row.lastSeenAt?.toISOString() ?? null,
    },

    TasksAssignee: {
      kind: (row: Assignee) => upper(row.kind),
      user: async (row: Assignee) =>
        (await store.user(row.kind, row.name)) ?? {
          kind: row.kind,
          name: row.name,
          displayName: null,
          disabled: false,
          createdBy: row.assignedBy,
          createdAt: row.assignedAt,
          lastSeenAt: null,
        },
      assignedAt: (row: Assignee) => row.assignedAt.toISOString(),
    },

    TasksLink: {
      id: (row: Link) => id('link', row.id),
      kind: (row: Link) => upper(row.kind),
      repository: (row: Link) => {
        const target = forgejoTarget(row);
        return target ? repository(target.repo) : null;
      },
      commit: (row: Link) => {
        const target = forgejoTarget(row);
        return target?.kind === 'commit' ? commitOf(target.repo, target.value) : null;
      },
      pullRequest: (row: Link) => {
        const target = forgejoTarget(row);
        return target?.kind === 'pr' ? pullRequestOf(target.repo, Number(target.value)) : null;
      },
    },

    TasksComment: {
      id: (row: Comment) => id('comment', row.id),
      editable: (row: Comment, _args, context) => row.author === context.principal.name,
      createdAt: (row: Comment) => row.createdAt.toISOString(),
      updatedAt: (row: Comment) => row.updatedAt.toISOString(),
    },

    TasksEvent: {
      id: (row: Event) => id('event', row.id),
      kind: (row: Event) => upper(row.kind),
      createdAt: (row: Event) => row.createdAt.toISOString(),
    },
  };
}
