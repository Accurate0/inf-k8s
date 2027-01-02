import { CATALOG, TRIGGER_DESCRIPTIONS } from './automations/catalog.ts';
import type { Engine } from './automations/engine.ts';
import type { Guards } from './automations/guards.ts';
import type { AutomationInput, Automations } from './automations/repo.ts';
import { checkDefinition, TRANSITION, TRIGGERS, type Trigger } from './automations/rules.ts';
import { briefOf, type BriefApplication } from './brief.ts';
import type { BoardEvent, Bus, SpaceEvent } from './bus.ts';
import { taskLists } from './loaders.ts';
import type { PageFilter, PageHit, PageStore, PageView } from './pages/store.ts';
import type { Releases } from './releases.ts';
import type { Context, Resolvers } from './schema.ts';
import { forgejoTarget } from './links.ts';
import {
  type AssigneeRef,
  type Caller,
  decodeCursor,
  encodeCursor,
  type Filter,
  MAX_SEARCH_PAGE,
  notFound,
  invalid,
  type NewLink,
  RELATION_LABELS,
  type RelationView,
  type SearchHit,
  type SimilarHit,
  type Store,
  type TaskView,
} from './store.ts';
import type {
  Assignee,
  Automation,
  AutomationEvent,
  AutomationRun,
  Board,
  Comment,
  Event,
  Link,
  PageStatus,
  LinkRole,
  PageVersion,
  Priority,
  Release,
  ReleaseCommit,
  ReleaseHead,
  RelationKind,
  Space,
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
const page = (view: PageView) => ({ __typename: 'TasksPage', ...view });
const space = (row: Space) => ({ __typename: 'TasksSpace', ...row });
const moment = (name: string, value: string | null | undefined): Date | undefined => {
  if (value == null) {
    return undefined;
  }

  const at = new Date(value);
  if (Number.isNaN(at.getTime())) {
    throw invalid(`${name} is not a date and time`);
  }
  return at;
};

const release = (row: Release) => ({ __typename: 'TasksRelease', ...row });

const similarOf = (hits: SimilarHit[]) =>
  hits.map((hit) => ({ task: task(hit.view), score: hit.score }));

const relationOf = (relation: RelationView) => ({
  kind: upper(relation.kind),
  direction: upper(relation.direction),
  label: RELATION_LABELS[relation.kind][relation.direction],
  task: task(relation.task),
});

const matchesOf = (matches: { field: string; comment?: Comment }[]) =>
  matches.map((match) => ({ ...match, field: upper(match.field), comment: match.comment ?? null }));

type Merged =
  { kind: 'task'; score: number; hit: SearchHit } | { kind: 'page'; score: number; hit: PageHit };

const EXACT = 1000;

function onlyTasks(filter: Filter): boolean {
  return Boolean(
    filter.status?.length ||
    filter.assignee ||
    filter.mine ||
    filter.agent ||
    (filter.blocked !== undefined && filter.blocked !== null) ||
    filter.type?.length ||
    filter.parent,
  );
}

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

export interface AutomationServices {
  automations: Automations;
  engine: Engine;
  guards: Guards;
  releases?: Releases;
}

const triggerName = (trigger: string) => trigger.replace('.', '_').toUpperCase();

function triggerOf(value: string | null | undefined): Trigger | undefined {
  if (!value) {
    return undefined;
  }
  const trigger = value.toLowerCase().replace('_', '.') as Trigger;
  if (!TRIGGERS.includes(trigger)) {
    throw invalid(`unknown trigger ${value}`);
  }
  return trigger;
}

function numericId(value: string, node: string): number {
  const raw = decodeId(value, node);
  if (!/^\d{1,18}$/.test(raw)) {
    throw invalid(`expected a ${node} id`);
  }
  return Number(raw);
}

interface AutomationArgs {
  name?: string | null;
  enabled?: boolean | null;
  trigger?: string | null;
  key?: string | null;
  conditions?: unknown;
  actions?: unknown;
}

const automationInput = (input: AutomationArgs): AutomationInput => ({
  ...input,
  trigger: input.trigger ? triggerOf(input.trigger) : input.trigger,
});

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

export function resolvers(
  store: Store,
  bus: Bus,
  pages: PageStore,
  services?: AutomationServices,
): Resolvers {
  const automationsOf = () => {
    if (!services) {
      throw invalid('automations are not running on this server');
    }
    return services;
  };

  const releasesOf = () => {
    if (!services?.releases) {
      throw invalid('releases are not recorded on this server');
    }
    return services.releases;
  };

  const headOf = (head: ReleaseHead) => ({
    repository: head.repository,
    sha: head.sha,
    role: upper(head.role),
    url: services?.releases?.commitURL(head.repository, head.sha) ?? null,
    image: head.image ?? null,
    previousSha: head.previousSha ?? null,
    previousUrl: head.previousSha
      ? (services?.releases?.commitURL(head.repository, head.previousSha) ?? null)
      : null,
    commit: commitOf(head.repository, head.sha),
  });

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
      case 'TasksSpace': {
        const row = value.startsWith('tasks:space:')
          ? await pages.spaceById(decodeId(value, 'space'))
          : undefined;
        return row ? space(row) : null;
      }
      case 'TasksPage': {
        const view = value.startsWith('tasks:page:')
          ? await pages.pageById(decodeId(value, 'page'))
          : undefined;
        return view ? page(view) : null;
      }
      case 'FluxApp':
        return representation.name ? fluxApp(representation.name) : null;
      case 'TasksRelease': {
        const row =
          value.startsWith('tasks:release:') && services?.releases
            ? await services.releases.byId(value)
            : undefined;
        return row ? release(row) : null;
      }
      default:
        return null;
    }
  };

  const loaders = new WeakMap<Context, ReturnType<typeof taskLists>>();
  const lists = (context: Context) => {
    const loader = loaders.get(context) ?? taskLists(store, caller(context));
    loaders.set(context, loader);
    return loader;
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
      tasks: async (_, args: { refs: string[] }) =>
        (await store.tasksByRef(args.refs)).map((view) => (view ? task(view) : null)),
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
        const page =
          filter.status?.length === 1 && !args.after
            ? await lists(context).load({ filter, first: args.first })
            : await store.list(filter, caller(context), args.first, args.after);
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
      tasksSearch: async (
        _,
        args: {
          query: string;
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
          search: null,
        };
        const limit = Math.min(Math.max(args.first, 1), MAX_SEARCH_PAGE);
        const offset = decodeCursor(args.after);
        const window = offset + limit + 1;

        const [found, documents] = await Promise.all([
          store.search(args.query, filter, caller(context), window, null, window),
          onlyTasks(filter)
            ? Promise.resolve({ hits: [] as PageHit[], total: 0, more: false })
            : pages.search(
                args.query,
                { space: filter.board, label: filter.label, application: filter.application },
                window,
              ),
        ]);

        const merged: Merged[] = [
          ...found.hits.map((hit) => ({
            kind: 'task' as const,
            score: hit.score + (hit.matches.some((match) => match.field === 'ref') ? EXACT : 0),
            hit,
          })),
          ...documents.hits.map((hit) => ({ kind: 'page' as const, score: hit.score, hit })),
        ].sort((a, b) => b.score - a.score);
        const slice = merged.slice(offset, offset + limit);

        return {
          edges: slice.map((entry, index) => ({
            cursor: encodeCursor(offset + index + 1),
            node: entry.kind === 'task' ? task(entry.hit.view) : page(entry.hit.view),
            score: entry.score,
            matches: matchesOf(entry.hit.matches),
          })),
          pageInfo: {
            hasPreviousPage: offset > 0,
            hasNextPage: merged.length > offset + limit || found.more || documents.more,
            startCursor: slice.length ? encodeCursor(offset + 1) : null,
            endCursor: slice.length ? encodeCursor(offset + slice.length) : null,
          },
          totalCount: found.total + documents.total,
        };
      },
      tasksBrief: async (_, args: { ref: string }) => {
        const view = await store.task(args.ref);
        if (!view) {
          return null;
        }

        const brief = await briefOf(store, pages, view);
        return { ...brief, task: task(view), finished: similarOf(brief.finished) };
      },
      tasksSimilar: async (
        _,
        args: { board: string; title: string; body?: string | null; first: number },
      ) => similarOf(await store.similar(args.board, args.title, args.body ?? '', [], args.first)),
      tasksSpaces: async () => (await pages.spaces()).map(space),
      tasksSpace: async (_, args: { key: string }) => {
        const row = await pages.space(args.key);
        return row ? space(row) : null;
      },
      tasksPage: async (_, args: { page: string }) => {
        const view = await pages.page(args.page);
        return view ? page(view) : null;
      },
      tasksPageSearch: async (
        _,
        args: {
          query: string;
          filter: PageFilter & { status?: string[] };
          first: number;
          after?: string;
        },
      ) => {
        const limit = Math.min(Math.max(args.first, 1), MAX_SEARCH_PAGE);
        const offset = decodeCursor(args.after);
        const result = await pages.search(
          args.query,
          {
            ...args.filter,
            status: args.filter.status?.map((status) => lower<PageStatus>(status)),
          },
          limit,
          offset,
        );
        return {
          edges: result.hits.map((hit, index) => ({
            cursor: encodeCursor(offset + index + 1),
            node: page(hit.view),
            score: hit.score,
            matches: matchesOf(hit.matches),
          })),
          pageInfo: {
            hasPreviousPage: offset > 0,
            hasNextPage: result.more,
            startCursor: result.hits.length ? encodeCursor(offset + 1) : null,
            endCursor: result.hits.length ? encodeCursor(offset + result.hits.length) : null,
          },
          totalCount: result.total,
        };
      },
      tasksReleases: async (
        _,
        args: {
          app?: string | null;
          since?: string | null;
          until?: string | null;
          first: number;
          after?: string | null;
        },
      ) => {
        const result = await releasesOf().list(args.app, args.first, args.after, {
          since: moment('since', args.since),
          until: moment('until', args.until),
        });
        return {
          edges: result.releases.map((row, index) => ({
            cursor: encodeCursor(result.offset + index + 1),
            node: release(row),
          })),
          pageInfo: {
            hasPreviousPage: result.offset > 0,
            hasNextPage: result.more,
            startCursor: result.releases.length ? encodeCursor(result.offset + 1) : null,
            endCursor: result.releases.length
              ? encodeCursor(result.offset + result.releases.length)
              : null,
          },
          totalCount: result.total,
        };
      },
      tasksRelease: async (_, args: { id: string }) => {
        const row = await releasesOf().byId(args.id);
        return row ? release(row) : null;
      },
      tasksUsers: (_, args: { kind?: string | null; includeDisabled?: boolean | null }) =>
        store.users(args.kind ? lower(args.kind) : null, args.includeDisabled ?? false),
      tasksApplications: async (_, args: { includeDeleted?: boolean | null }) =>
        (await store.applications(args.includeDeleted ?? false)).map((row) => ({
          name: row.name,
          deleted: row.deletedAt !== null,
        })),
      tasksAutomations: (_, args: { board: string }) =>
        automationsOf().automations.list(args.board),
      tasksAutomation: (_, args: { id: string }) =>
        automationsOf().automations.get(decodeId(args.id, 'automation')),
      tasksAutomationEvents: (_, args: { trigger?: string | null; first: number }) =>
        automationsOf().automations.events(triggerOf(args.trigger), args.first),
      tasksAutomationTriggers: () =>
        TRIGGERS.map((trigger) => ({
          trigger: triggerName(trigger),
          description: TRIGGER_DESCRIPTIONS[trigger],
          fields: CATALOG[trigger],
        })),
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
      tasksCreateSpace: async (
        _,
        args: { input: { key: string; name: string; board?: string | null } },
      ) => space(await pages.createSpace(args.input.key, args.input.name, args.input.board)),
      tasksCreatePage: async (
        _,
        args: {
          input: {
            space: string;
            title: string;
            slug?: string | null;
            body: string;
            parent?: string | null;
            after?: string | null;
            status: string;
            labels: string[];
            applications: string[];
            message?: string | null;
            agent?: string | null;
          };
        },
        context,
      ) =>
        page(
          await pages.createPage(
            { ...args.input, status: lower<PageStatus>(args.input.status) },
            caller(context, args.input.agent),
          ),
        ),
      tasksUpdatePage: async (
        _,
        args: {
          input: {
            page: string;
            baseVersion: number;
            title?: string | null;
            body?: string | null;
            slug?: string | null;
            message?: string | null;
            agent?: string | null;
          };
        },
        context,
      ) =>
        page(
          await pages.updatePage(args.input.page, args.input, caller(context, args.input.agent)),
        ),
      tasksMovePage: async (
        _,
        args: {
          page: string;
          parent?: string | null;
          after?: string | null;
          before?: string | null;
          agent?: string | null;
        },
        context,
      ) =>
        page(
          await pages.movePage(
            args.page,
            'parent' in args ? (args.parent ?? null) : undefined,
            { after: args.after, before: args.before },
            caller(context, args.agent),
          ),
        ),
      tasksSetPageStatus: async (
        _,
        args: { page: string; status: string; agent?: string | null },
        context,
      ) =>
        page(
          await pages.setStatus(
            args.page,
            lower<PageStatus>(args.status),
            caller(context, args.agent),
          ),
        ),
      tasksSetPageMeta: async (
        _,
        args: {
          input: {
            page: string;
            labels?: string[] | null;
            applications?: string[] | null;
            agent?: string | null;
          };
        },
        context,
      ) =>
        page(await pages.setMeta(args.input.page, args.input, caller(context, args.input.agent))),
      tasksRestorePageVersion: async (
        _,
        args: { page: string; version: number; baseVersion: number; agent?: string | null },
        context,
      ) =>
        page(
          await pages.restoreVersion(
            args.page,
            args.version,
            args.baseVersion,
            caller(context, args.agent),
          ),
        ),
      tasksDeletePage: (_, args: { page: string; agent?: string | null }, context) =>
        pages.deletePage(args.page, caller(context, args.agent)),
      tasksLinkPage: async (
        _,
        args: { ref: string; page: string; agent?: string | null },
        context,
      ) => page(await pages.link(args.ref, args.page, caller(context, args.agent))),
      tasksUnlinkPage: async (
        _,
        args: { ref: string; page: string; agent?: string | null },
        context,
      ) => page(await pages.unlink(args.ref, args.page, caller(context, args.agent))),
      tasksRelatePages: async (
        _,
        args: { page: string; related: string; agent?: string | null },
        context,
      ) => page(await pages.relate(args.page, args.related, caller(context, args.agent))),
      tasksUnrelatePages: async (
        _,
        args: { page: string; related: string; agent?: string | null },
        context,
      ) => page(await pages.unrelate(args.page, args.related, caller(context, args.agent))),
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
            relations: { kind: string; other: string }[];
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
              relations: args.input.relations.map((relation) => ({
                kind: lower<RelationKind>(relation.kind),
                other: relation.other,
              })),
            },
            caller(context, args.input.agent),
          ),
        ),
      tasksCloneTask: async (
        _,
        args: { ref: string; board?: string | null; agent?: string | null },
        context,
      ) => task(await store.cloneTask(args.ref, args.board, caller(context, args.agent))),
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
        args: {
          ref: string;
          status?: string;
          after?: string;
          before?: string;
          agent?: string;
          override?: string | null;
        },
        context,
      ) =>
        task(
          await store.moveTask(
            args.ref,
            args.status ? lower<Status>(args.status) : undefined,
            { after: args.after, before: args.before },
            caller(context, args.agent),
            args.override,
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
        args: {
          ref: string;
          link: Omit<NewLink, 'kind' | 'role'> & { kind: string; role?: string | null };
          agent?: string;
        },
        context,
      ) =>
        task(
          await store.addLink(
            args.ref,
            {
              ...args.link,
              kind: lower(args.link.kind),
              role: args.link.role ? lower<LinkRole>(args.link.role) : null,
            },
            caller(context, args.agent),
          ),
        ),
      tasksRemoveLink: async (_, args: { id: string; agent?: string }, context) =>
        task(await store.removeLink(decodeId(args.id, 'link'), caller(context, args.agent))),
      tasksRelate: async (
        _,
        args: { ref: string; kind: string; other: string; agent?: string },
        context,
      ) =>
        task(
          await store.relate(
            args.ref,
            lower<RelationKind>(args.kind),
            args.other,
            caller(context, args.agent),
          ),
        ),
      tasksUnrelate: async (
        _,
        args: { ref: string; kind: string; other: string; agent?: string },
        context,
      ) =>
        task(
          await store.unrelate(
            args.ref,
            lower<RelationKind>(args.kind),
            args.other,
            caller(context, args.agent),
          ),
        ),
      tasksCreateAutomation: async (
        _,
        args: { input: AutomationArgs & { board: string } },
        context,
      ) => {
        const { automations, engine } = automationsOf();
        const created = await automations.create(
          args.input.board,
          automationInput(args.input),
          caller(context),
        );
        engine.nudge();
        return created;
      },
      tasksUpdateAutomation: (_, args: { input: AutomationArgs & { id: string } }) =>
        automationsOf().automations.update(
          decodeId(args.input.id, 'automation'),
          automationInput(args.input),
        ),
      tasksDeleteAutomation: (_, args: { id: string }) =>
        automationsOf().automations.delete(decodeId(args.id, 'automation')),
      tasksTestAutomation: async (
        _,
        args: {
          input: AutomationArgs & {
            id?: string | null;
            board?: string | null;
            event?: string | null;
            ref?: string | null;
            to?: string | null;
          };
        },
      ) => {
        const { automations, engine, guards } = automationsOf();
        const input = args.input;
        const saved = input.id
          ? await automations.get(decodeId(input.id, 'automation'))
          : undefined;
        if (input.id && !saved) {
          throw notFound('automation');
        }

        let boardId = saved?.boardId;
        if (!boardId) {
          const row = input.board ? await store.board(input.board) : undefined;
          if (!row) {
            throw invalid('give a saved automation id, or a board to test against');
          }
          boardId = row.id;
        }

        const definition = checkDefinition({
          trigger: input.trigger ? triggerOf(input.trigger) : saved?.trigger,
          key: input.key === undefined ? saved?.key : input.key,
          conditions: input.conditions === undefined ? saved?.conditions : input.conditions,
          actions: input.actions === undefined ? saved?.actions : input.actions,
        });
        const result = await (async () => {
          if (definition.trigger === TRANSITION) {
            if (!input.ref || !input.to) {
              throw invalid(
                'a TASK_TRANSITION rule is tested with a task ref and a status to move to',
              );
            }
            const view = await required(store.task(input.ref), `task ${input.ref}`);
            if (view.boardId !== boardId) {
              throw invalid(`${input.ref} is not on the rule's board`);
            }
            return guards.dryRun(definition, view, lower<Status>(input.to));
          }

          if (!input.event) {
            throw invalid('give an event to test against');
          }
          const event = await automations.event(numericId(input.event, 'automation-event'));
          if (!event) {
            throw notFound('automation event');
          }
          if (event.trigger !== definition.trigger) {
            throw invalid(
              `that event is ${triggerName(event.trigger)}, not ${triggerName(definition.trigger)}`,
            );
          }

          return engine.dryRun(
            { boardId, name: saved?.name ?? 'test', slug: saved?.slug ?? 'test', ...definition },
            event.id,
          );
        })();
        return {
          matched: result?.matched ?? false,
          status: (result?.status ?? 'skipped').toUpperCase(),
          actions: result?.actions ?? [],
          error: result?.error ?? null,
        };
      },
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
      tasksSpaceEvents: async (_, args: { space: string }) => {
        const key = args.space.toLowerCase();
        await required(pages.space(key), `space ${args.space}`);

        const events = queue<SpaceEvent>((push) => bus.subscribeSpace(key, push));
        const iterator: AsyncIterableIterator<unknown> = {
          async next() {
            const next = await events.next();
            if (next.done) {
              return next;
            }
            const view = await pages.pageById(next.value.pageId);
            return {
              value: {
                kind: upper(next.value.kind),
                actor: next.value.actor,
                pageId: id('page', next.value.pageId),
                page: view ? page(view) : null,
              },
              done: false,
            };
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

    TasksSpace: {
      id: (row: Space) => id('space', row.id),
      board: async (row: Space) => {
        const found = row.boardId ? await store.boardById(row.boardId) : undefined;
        return found ? board(found) : null;
      },
      pages: async (row: Space) => (await pages.tree(row.id)).map(page),
      createdAt: (row: Space) => row.createdAt.toISOString(),
    },

    TasksPage: {
      id: (view: PageView) => id('page', view.id),
      space: async (view: PageView) =>
        space(await required(pages.spaceById(view.spaceId), `space ${view.spaceKey}`)),
      path: (view: PageView) => `${view.spaceKey}/${view.slug}`,
      status: (view: PageView) => upper(view.status),
      applications: async (view: PageView) => {
        const deleted = await store.deletedApplications(view.applications);
        return view.applications.map((name) => ({ name, deleted: deleted.has(name) }));
      },
      parentId: (view: PageView) => (view.parentId ? id('page', view.parentId) : null),
      parent: async (view: PageView) => {
        const parent = view.parentId ? await pages.pageById(view.parentId) : undefined;
        return parent ? page(parent) : null;
      },
      children: async (view: PageView) => (await pages.children(view.id)).map(page),
      ancestors: async (view: PageView) => (await pages.ancestors(view)).map(page),
      versions: (view: PageView, args: { first: number }) => pages.versions(view.id, args.first),
      pageVersion: (view: PageView, args: { version: number }) => pages.version(view, args.version),
      tasks: async (view: PageView) => (await pages.tasksOf(view.id)).map(task),
      related: async (view: PageView) => (await pages.relatedOf(view.id)).map(page),
      createdAt: (view: PageView) => view.createdAt.toISOString(),
      updatedAt: (view: PageView) => view.updatedAt.toISOString(),
    },

    TasksPageVersion: {
      id: (row: PageVersion) => id('page-version', row.id),
      body: (row: PageVersion) => pages.versionBody(row),
      createdAt: (row: PageVersion) => row.createdAt.toISOString(),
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
      labels: (row: Board) => store.labels(row.id),
      assignees: (row: Board) => store.boardAssignees(row.id),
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
      applications: async (view: TaskView) => {
        const deleted = await store.deletedApplications(view.applications);
        return view.applications.map((name) => ({ name, deleted: deleted.has(name) }));
      },
      children: async (view: TaskView) => (await store.children(view.id)).map(task),
      comments: (view: TaskView) => store.comments(view.id),
      blockedBy: async (view: TaskView) => (await store.blockedBy(view.id)).map(task),
      blocking: async (view: TaskView) => (await store.blocking(view.id)).map(task),
      relations: async (view: TaskView) => (await store.relations(view.id)).map(relationOf),
      similar: async (view: TaskView, args: { first: number }) =>
        similarOf(
          await store.similar(
            view.boardKey,
            view.title,
            view.body,
            [view.id, ...(await store.relatedIds(view.id))],
            args.first,
          ),
        ),
      links: (view: TaskView) => store.links(view.id),
      commits: async (view: TaskView) => targets(await store.links(view.id), 'commit'),
      pullRequests: async (view: TaskView) => targets(await store.links(view.id), 'pr'),
      events: (view: TaskView, args: { first: number }) => store.events(view.id, args.first),
      pages: async (view: TaskView) => (await pages.pagesOf(view.id)).map(page),
      releases: async (view: TaskView) =>
        services?.releases ? (await services.releases.forTask(view.id)).map(release) : [],
      createdAt: (view: TaskView) => view.createdAt.toISOString(),
      updatedAt: (view: TaskView) => view.updatedAt.toISOString(),
    },

    TasksBriefApplication: {
      page: (row: BriefApplication) => (row.page ? page(row.page) : null),
      releases: async (row: BriefApplication, args: { first: number }) =>
        services?.releases
          ? (await services.releases.list(row.name, args.first)).releases.map(release)
          : [],
      fluxApp: (row: BriefApplication) => (row.deleted ? null : fluxApp(row.name)),
    },

    TasksApplication: {
      fluxApp: (row: { name: string; deleted: boolean }) =>
        row.deleted ? null : fluxApp(row.name),
    },

    FluxApp: {
      tasks: async (row: { name: string }, args: { includeClosed?: boolean | null }) =>
        (await store.forApplication(row.name, args.includeClosed ?? false)).map(task),
      releases: async (row: { name: string }, args: { first: number }) =>
        services?.releases
          ? (await services.releases.list(row.name, args.first)).releases.map(release)
          : [],
    },

    TasksRelease: {
      id: (row: Release) => id('release', row.id),
      app: async (row: Release) => ({
        name: row.app,
        deleted: (await store.deletedApplications([row.app])).has(row.app),
      }),
      heads: (row: Release) => row.heads.map(headOf),
      revision: (row: Release) =>
        headOf({ repository: row.repository, sha: row.revision, role: 'revision' }),
      previousRevision: (row: Release) =>
        headOf({ repository: row.repository, sha: row.previousRevision, role: 'revision' }),
      commits: async (row: Release) =>
        (await releasesOf().commitsOf(row.id)).map((commit: ReleaseCommit) => ({
          repository: commit.repository,
          sha: commit.sha,
          title: commit.title,
          author: commit.author,
          committedAt: commit.committedAt?.toISOString() ?? null,
          url: releasesOf().commitURL(commit.repository, commit.sha),
          commit: commitOf(commit.repository, commit.sha),
        })),
      commitCount: (row: Release) => releasesOf().commitCount(row.id),
      tasks: async (row: Release) => (await releasesOf().tasksOf(row.id)).map(task),
      taskCount: (row: Release) => releasesOf().taskCount(row.id),
      page: async (row: Release) => {
        const view = row.pageId ? await pages.pageById(row.pageId) : undefined;
        return view ? page(view) : null;
      },
      url: (row: Release) => releasesOf().url(row),
      createdAt: (row: Release) => row.createdAt.toISOString(),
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
      role: (row: Link) => upper(row.role),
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

    TasksAutomation: {
      id: (row: Automation) => id('automation', row.id),
      board: async (row: Automation) =>
        board(await required(store.boardById(row.boardId), 'board')),
      trigger: (row: Automation) => triggerName(row.trigger),
      createdAt: (row: Automation) => row.createdAt.toISOString(),
      updatedAt: (row: Automation) => row.updatedAt.toISOString(),
      lastRunAt: (row: Automation) => row.lastRunAt?.toISOString() ?? null,
      runCount: (row: Automation) => automationsOf().automations.runCount(row.id),
      runs: (row: Automation, args: { first: number }) =>
        automationsOf().automations.runs(row.id, args.first),
    },

    TasksAutomationRun: {
      id: (row: AutomationRun) => id('automation-run', row.id),
      status: (row: AutomationRun) => upper(row.status),
      event: (row: AutomationRun) => automationsOf().automations.event(row.eventId),
      tasks: async (row: AutomationRun) => {
        const views = await Promise.all(row.taskIds.map((taskId) => store.taskById(taskId)));
        return views.filter((view): view is TaskView => view !== undefined).map(task);
      },
      createdAt: (row: AutomationRun) => row.createdAt.toISOString(),
    },

    TasksAutomationEvent: {
      id: (row: AutomationEvent) => id('automation-event', row.id),
      trigger: (row: AutomationEvent) => triggerName(row.trigger),
      receivedAt: (row: AutomationEvent) => row.receivedAt.toISOString(),
      processedAt: (row: AutomationEvent) => row.processedAt?.toISOString() ?? null,
    },

    TasksEvent: {
      id: (row: Event) => id('event', row.id),
      kind: (row: Event) => upper(row.kind),
      createdAt: (row: Event) => row.createdAt.toISOString(),
    },
  };
}
