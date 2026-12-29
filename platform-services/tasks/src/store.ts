import {
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  exists,
  notExists,
  ilike,
  inArray,
  notInArray,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { GraphQLError } from 'graphql';
import type { BoardEvent, Bus } from './bus.ts';
import type { Db, Tx } from './db.ts';
import {
  type Assignee,
  type AssigneeKind,
  assignees,
  type Board,
  boards,
  dependencies,
  type Event,
  type EventKind,
  events,
  type Link,
  type LinkKind,
  links,
  type Status,
  tasks,
  type Task,
} from './tables.ts';

export interface TaskView extends Task {
  boardKey: string;
  assignees: Assignee[];
  blocked: boolean;
}

export interface Caller {
  name: string;
  agent?: string | null;
}

export interface AssigneeRef {
  kind: AssigneeKind;
  name: string;
}

export interface Filter {
  board?: string | null;
  status?: Status[] | null;
  label?: string | null;
  assignee?: AssigneeRef | null;
  mine?: boolean | null;
  agent?: string | null;
  blocked?: boolean | null;
  search?: string | null;
}

export interface NewTask {
  board: string;
  title: string;
  body: string;
  status: Status;
  priority: number;
  labels: string[];
  assignees: AssigneeRef[];
  blockedBy: string[];
}

export interface TaskChanges {
  title?: string | null;
  body?: string | null;
  priority?: number | null;
  labels?: string[] | null;
}

export interface NewLink {
  kind: LinkKind;
  ref: string;
  url?: string | null;
  title?: string | null;
}

const CLOSED: Status[] = ['done', 'cancelled'];
const MAX_PAGE = 200;

export const notFound = (what: string) =>
  new GraphQLError(`${what} not found`, { extensions: { code: 'NOT_FOUND' } });

export const invalid = (message: string) =>
  new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });

export function parseRef(ref: string): { board: string; number: number } {
  const match = /^([a-z][a-z0-9]{0,15})-(\d{1,9})$/.exec(ref.trim().toLowerCase());
  if (!match) {
    throw invalid(`invalid task reference ${JSON.stringify(ref)}, expected like k8s-42`);
  }
  return { board: match[1]!, number: Number(match[2]) };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string) => UUID.test(value);

export const actorOf = (caller: Caller) =>
  caller.agent ? `${caller.name}/${caller.agent}` : caller.name;

function checkName(name: string, what: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100) {
    throw invalid(`${what} must be 1-100 characters`);
  }
  return trimmed;
}

function checkTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed || trimmed.length > 300) {
    throw invalid('title must be 1-300 characters');
  }
  return trimmed;
}

const checkLabels = (labels: string[]) => [
  ...new Set(labels.map((label) => checkName(label, 'a label').toLowerCase())),
];

const blocker = alias(tasks, 'blocker');

const encodeCursor = (offset: number) => Buffer.from(`offset:${offset}`).toString('base64url');

function decodeCursor(cursor: string | null | undefined): number {
  if (!cursor) {
    return 0;
  }
  const match = /^offset:(\d+)$/.exec(Buffer.from(cursor, 'base64url').toString());
  if (!match) {
    throw invalid('invalid cursor');
  }
  return Number(match[1]);
}

export class Store {
  readonly #db: Db;
  readonly #bus: Bus;

  constructor(db: Db, bus: Bus) {
    this.#db = db;
    this.#bus = bus;
  }

  boards(): Promise<Board[]> {
    return this.#db.select().from(boards).orderBy(asc(boards.key));
  }

  async board(key: string): Promise<Board | undefined> {
    const [row] = await this.#db.select().from(boards).where(eq(boards.key, key.toLowerCase()));
    return row;
  }

  async boardById(id: string): Promise<Board | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }
    const [row] = await this.#db.select().from(boards).where(eq(boards.id, id));
    return row;
  }

  async createBoard(key: string, name: string): Promise<Board> {
    const normalized = key.trim().toLowerCase();
    if (!/^[a-z][a-z0-9]{0,15}$/.test(normalized)) {
      throw invalid('board key must be a lowercase letter then up to 15 letters or digits');
    }

    const [row] = await this.#db
      .insert(boards)
      .values({ key: normalized, name: checkName(name, 'board name') })
      .onConflictDoNothing()
      .returning();
    if (!row) {
      throw invalid(`board ${normalized} already exists`);
    }
    return row;
  }

  async counts(boardId: string): Promise<{ status: Status; count: number }[]> {
    return this.#db
      .select({ status: tasks.status, count: count() })
      .from(tasks)
      .where(eq(tasks.boardId, boardId))
      .groupBy(tasks.status);
  }

  async task(ref: string): Promise<TaskView | undefined> {
    const { board, number } = parseRef(ref);
    const [row] = await this.#db
      .select({ task: tasks })
      .from(tasks)
      .innerJoin(boards, eq(boards.id, tasks.boardId))
      .where(and(eq(boards.key, board), eq(tasks.number, number)));
    return row ? (await this.#hydrate([row.task]))[0] : undefined;
  }

  async taskById(id: string): Promise<TaskView | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }
    const [row] = await this.#db.select().from(tasks).where(eq(tasks.id, id));
    return row ? (await this.#hydrate([row]))[0] : undefined;
  }

  async list(
    filter: Filter,
    caller: Caller,
    first: number,
    after?: string | null,
  ): Promise<{ tasks: TaskView[]; offset: number; total: number; more: boolean }> {
    const limit = Math.min(Math.max(first, 1), MAX_PAGE);
    const offset = decodeCursor(after);

    const conditions: (SQL | undefined)[] = [];
    if (filter.board) {
      const board = await this.board(filter.board);
      if (!board) {
        return { tasks: [], offset, total: 0, more: false };
      }
      conditions.push(eq(tasks.boardId, board.id));
    }
    if (filter.status?.length) {
      conditions.push(inArray(tasks.status, filter.status));
    }
    if (filter.label) {
      conditions.push(arrayContains(tasks.labels, [filter.label.toLowerCase()]));
    }
    if (filter.assignee) {
      conditions.push(this.#assignedTo([filter.assignee]));
    }
    if (filter.mine) {
      const mine: AssigneeRef[] = [{ kind: 'user', name: caller.name }];
      const agent = filter.agent ?? caller.agent;
      if (agent) {
        mine.push({ kind: 'agent', name: agent });
      }
      conditions.push(this.#assignedTo(mine));
    }
    if (filter.blocked !== undefined && filter.blocked !== null) {
      conditions.push(
        filter.blocked ? exists(this.#openBlockers()) : notExists(this.#openBlockers()),
      );
    }
    if (filter.search) {
      const pattern = `%${filter.search.replace(/[\\%_]/g, '\\$&')}%`;
      conditions.push(or(ilike(tasks.title, pattern), ilike(tasks.body, pattern)));
    }

    const where = and(...conditions);
    const [rows, [total]] = await Promise.all([
      this.#db
        .select()
        .from(tasks)
        .where(where)
        .orderBy(desc(tasks.priority), asc(tasks.createdAt), asc(tasks.id))
        .limit(limit + 1)
        .offset(offset),
      this.#db.select({ count: count() }).from(tasks).where(where),
    ]);

    return {
      tasks: await this.#hydrate(rows.slice(0, limit)),
      offset,
      total: total?.count ?? 0,
      more: rows.length > limit,
    };
  }

  cursor(offset: number): string {
    return encodeCursor(offset);
  }

  links(taskId: string): Promise<Link[]> {
    return this.#db
      .select()
      .from(links)
      .where(eq(links.taskId, taskId))
      .orderBy(asc(links.createdAt));
  }

  async blockedBy(taskId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select({ task: tasks })
      .from(dependencies)
      .innerJoin(tasks, eq(tasks.id, dependencies.blockedById))
      .where(eq(dependencies.taskId, taskId))
      .orderBy(asc(tasks.number));
    return this.#hydrate(rows.map((row) => row.task));
  }

  async blocking(taskId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select({ task: tasks })
      .from(dependencies)
      .innerJoin(tasks, eq(tasks.id, dependencies.taskId))
      .where(eq(dependencies.blockedById, taskId))
      .orderBy(asc(tasks.number));
    return this.#hydrate(rows.map((row) => row.task));
  }

  events(taskId: string, first: number): Promise<Event[]> {
    return this.#db
      .select()
      .from(events)
      .where(eq(events.taskId, taskId))
      .orderBy(desc(events.id))
      .limit(Math.min(Math.max(first, 1), MAX_PAGE));
  }

  async createTask(input: NewTask, caller: Caller): Promise<TaskView> {
    const actor = actorOf(caller);
    const title = checkTitle(input.title);
    const labels = checkLabels(input.labels);

    const { id, board } = await this.#db.transaction(async (tx) => {
      const [numbered] = await tx
        .update(boards)
        .set({ nextNumber: sql`${boards.nextNumber} + 1` })
        .where(eq(boards.key, input.board.toLowerCase()))
        .returning({
          id: boards.id,
          key: boards.key,
          number: sql<number>`${boards.nextNumber} - 1`,
        });
      if (!numbered) {
        throw notFound(`board ${input.board}`);
      }

      const [task] = await tx
        .insert(tasks)
        .values({
          boardId: numbered.id,
          number: numbered.number,
          title,
          body: input.body,
          status: input.status,
          priority: input.priority,
          labels,
          createdBy: actor,
        })
        .returning();

      await this.#log(tx, task!.id, 'created', actor, { title, status: input.status });
      for (const assignee of input.assignees) {
        await this.#assign(tx, task!.id, assignee, actor);
      }
      for (const ref of input.blockedBy) {
        await this.#depend(tx, task!.id, ref, actor);
      }

      return { id: task!.id, board: numbered.key };
    });

    await this.#publish({ board, taskId: id, kind: 'created', actor });
    return (await this.taskById(id))!;
  }

  updateTask(ref: string, changes: TaskChanges, caller: Caller): Promise<TaskView> {
    return this.#change(ref, caller, 'edited', async (tx, task, actor) => {
      const set: Partial<Task> = {};
      if (changes.title !== undefined && changes.title !== null) {
        set.title = checkTitle(changes.title);
      }
      if (changes.body !== undefined && changes.body !== null) {
        set.body = changes.body;
      }
      if (changes.priority !== undefined && changes.priority !== null) {
        set.priority = changes.priority;
      }
      if (changes.labels !== undefined && changes.labels !== null) {
        set.labels = checkLabels(changes.labels);
      }

      const fields = Object.keys(set).filter(
        (field) =>
          JSON.stringify(set[field as keyof Task]) !== JSON.stringify(task[field as keyof Task]),
      );
      if (!fields.length) {
        return false;
      }

      await tx.update(tasks).set(set).where(eq(tasks.id, task.id));
      await this.#log(tx, task.id, 'edited', actor, { fields });
      return true;
    });
  }

  moveTask(ref: string, status: Status, caller: Caller): Promise<TaskView> {
    return this.#change(ref, caller, 'status', async (tx, task, actor) => {
      if (task.status === status) {
        return false;
      }
      await tx.update(tasks).set({ status }).where(eq(tasks.id, task.id));
      await this.#log(tx, task.id, 'status', actor, { from: task.status, to: status });
      return true;
    });
  }

  assign(ref: string, assignee: AssigneeRef | null | undefined, caller: Caller): Promise<TaskView> {
    return this.#change(ref, caller, 'assigned', (tx, task, actor) =>
      this.#assign(tx, task.id, assignee ?? this.#self(caller), actor),
    );
  }

  unassign(
    ref: string,
    assignee: AssigneeRef | null | undefined,
    caller: Caller,
  ): Promise<TaskView> {
    return this.#change(ref, caller, 'unassigned', async (tx, task, actor) => {
      const target = assignee ?? this.#self(caller);
      const removed = await tx
        .delete(assignees)
        .where(
          and(
            eq(assignees.taskId, task.id),
            eq(assignees.kind, target.kind),
            eq(assignees.name, target.name.trim()),
          ),
        )
        .returning();
      if (!removed.length) {
        return false;
      }
      await this.#log(tx, task.id, 'unassigned', actor, { kind: target.kind, name: target.name });
      return true;
    });
  }

  addNote(ref: string, body: string, caller: Caller): Promise<TaskView> {
    if (!body.trim()) {
      throw invalid('a note needs a body');
    }
    return this.#change(ref, caller, 'note', async (tx, task, actor) => {
      await this.#log(tx, task.id, 'note', actor, {}, body);
      return true;
    });
  }

  addLink(ref: string, link: NewLink, caller: Caller): Promise<TaskView> {
    const target = link.ref.trim();
    if (!target) {
      throw invalid('a link needs a ref');
    }
    if (link.url && !/^https?:\/\//.test(link.url)) {
      throw invalid('a link url must be http or https');
    }

    return this.#change(ref, caller, 'link', async (tx, task, actor) => {
      const [row] = await tx
        .insert(links)
        .values({ taskId: task.id, kind: link.kind, ref: target, url: link.url, title: link.title })
        .onConflictDoUpdate({
          target: [links.taskId, links.kind, links.ref],
          set: { url: link.url ?? null, title: link.title ?? null },
        })
        .returning();
      await this.#log(tx, task.id, 'link', actor, {
        action: 'add',
        id: row!.id,
        kind: link.kind,
        ref: target,
        url: link.url ?? null,
      });
      return true;
    });
  }

  async removeLink(linkId: string, caller: Caller): Promise<TaskView> {
    const [link] = isUuid(linkId)
      ? await this.#db.select().from(links).where(eq(links.id, linkId))
      : [];
    if (!link) {
      throw notFound('link');
    }
    const task = (await this.taskById(link.taskId))!;

    return this.#change(
      `${task.boardKey}-${task.number}`,
      caller,
      'link',
      async (tx, _task, actor) => {
        await tx.delete(links).where(eq(links.id, linkId));
        await this.#log(tx, link.taskId, 'link', actor, {
          action: 'remove',
          kind: link.kind,
          ref: link.ref,
        });
        return true;
      },
    );
  }

  addDependency(ref: string, blockedBy: string, caller: Caller): Promise<TaskView> {
    return this.#change(ref, caller, 'dependency', (tx, task, actor) =>
      this.#depend(tx, task.id, blockedBy, actor),
    );
  }

  removeDependency(ref: string, blockedBy: string, caller: Caller): Promise<TaskView> {
    return this.#change(ref, caller, 'dependency', async (tx, task, actor) => {
      const other = await this.#find(tx, blockedBy);
      const removed = await tx
        .delete(dependencies)
        .where(and(eq(dependencies.taskId, task.id), eq(dependencies.blockedById, other.id)))
        .returning();
      if (!removed.length) {
        return false;
      }
      await this.#log(tx, task.id, 'dependency', actor, { action: 'remove', blockedBy: other.ref });
      return true;
    });
  }

  #self(caller: Caller): AssigneeRef {
    return caller.agent
      ? { kind: 'agent', name: caller.agent }
      : { kind: 'user', name: caller.name };
  }

  #openBlockers() {
    return this.#db
      .select({ one: sql`1` })
      .from(dependencies)
      .innerJoin(blocker, eq(blocker.id, dependencies.blockedById))
      .where(and(eq(dependencies.taskId, tasks.id), notInArray(blocker.status, CLOSED)));
  }

  #assignedTo(list: AssigneeRef[]): SQL {
    const matches = list.map((assignee) =>
      and(eq(assignees.kind, assignee.kind), eq(assignees.name, assignee.name)),
    );
    return exists(
      this.#db
        .select({ one: sql`1` })
        .from(assignees)
        .where(and(eq(assignees.taskId, tasks.id), or(...matches))),
    );
  }

  async #find(tx: Tx, ref: string): Promise<Task & { ref: string }> {
    const { board, number } = parseRef(ref);
    const [row] = await tx
      .select({ task: tasks })
      .from(tasks)
      .innerJoin(boards, eq(boards.id, tasks.boardId))
      .where(and(eq(boards.key, board), eq(tasks.number, number)))
      .for('update', { of: tasks });
    if (!row) {
      throw notFound(`task ${ref}`);
    }
    return { ...row.task, ref: `${board}-${number}` };
  }

  // runs change under a row lock; when it reports a change, stamps the task and tells the board
  async #change(
    ref: string,
    caller: Caller,
    kind: EventKind,
    change: (tx: Tx, task: Task & { ref: string }, actor: string) => Promise<boolean>,
  ): Promise<TaskView> {
    const actor = actorOf(caller);
    const { task, changed } = await this.#db.transaction(async (tx) => {
      const task = await this.#find(tx, ref);
      const changed = await change(tx, task, actor);
      if (changed) {
        await tx.update(tasks).set({ updatedAt: new Date() }).where(eq(tasks.id, task.id));
      }
      return { task, changed };
    });

    if (changed) {
      await this.#publish({ board: parseRef(task.ref).board, taskId: task.id, kind, actor });
    }
    return (await this.taskById(task.id))!;
  }

  async #assign(tx: Tx, taskId: string, assignee: AssigneeRef, actor: string): Promise<boolean> {
    const name = checkName(assignee.name, 'an assignee name');
    const added = await tx
      .insert(assignees)
      .values({ taskId, kind: assignee.kind, name, assignedBy: actor })
      .onConflictDoNothing()
      .returning();
    if (!added.length) {
      return false;
    }
    await this.#log(tx, taskId, 'assigned', actor, { kind: assignee.kind, name });
    return true;
  }

  async #depend(tx: Tx, taskId: string, blockedByRef: string, actor: string): Promise<boolean> {
    const other = await this.#find(tx, blockedByRef);
    if (other.id === taskId) {
      throw invalid('a task cannot block itself');
    }

    const cycle = await tx.execute<{ found: boolean }>(sql`
      with recursive upstream(id) as (
        select ${dependencies.blockedById} from ${dependencies} where ${dependencies.taskId} = ${other.id}
        union
        select d.blocked_by_id from ${dependencies} d join upstream u on d.task_id = u.id
      )
      select exists (select 1 from upstream where id = ${taskId}) as found
    `);
    if (cycle.rows[0]?.found) {
      throw invalid(`${other.ref} already waits on this task, so it cannot block it`);
    }

    const added = await tx
      .insert(dependencies)
      .values({ taskId, blockedById: other.id })
      .onConflictDoNothing()
      .returning();
    if (!added.length) {
      return false;
    }
    await this.#log(tx, taskId, 'dependency', actor, { action: 'add', blockedBy: other.ref });
    return true;
  }

  async #log(
    tx: Tx,
    taskId: string,
    kind: EventKind,
    actor: string,
    detail: Record<string, unknown>,
    body?: string,
  ): Promise<void> {
    await tx.insert(events).values({ taskId, kind, actor, detail, body });
  }

  async #publish(event: BoardEvent): Promise<void> {
    try {
      await this.#bus.publish(event);
    } catch (error) {
      console.error(`publish ${event.board}: ${(error as Error).message}`);
    }
  }

  async #hydrate(rows: Task[]): Promise<TaskView[]> {
    if (!rows.length) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const boardIds = [...new Set(rows.map((row) => row.boardId))];
    const [boardRows, assigneeRows, blockedRows] = await Promise.all([
      this.#db
        .select({ id: boards.id, key: boards.key })
        .from(boards)
        .where(inArray(boards.id, boardIds)),
      this.#db
        .select()
        .from(assignees)
        .where(inArray(assignees.taskId, ids))
        .orderBy(asc(assignees.assignedAt)),
      this.#db
        .selectDistinct({ taskId: dependencies.taskId })
        .from(dependencies)
        .innerJoin(blocker, eq(blocker.id, dependencies.blockedById))
        .where(and(inArray(dependencies.taskId, ids), notInArray(blocker.status, CLOSED))),
    ]);

    const keys = new Map(boardRows.map((row) => [row.id, row.key]));
    const blocked = new Set(blockedRows.map((row) => row.taskId));
    const byTask = Map.groupBy(assigneeRows, (row) => row.taskId);

    return rows.map((row) => ({
      ...row,
      boardKey: keys.get(row.boardId)!,
      assignees: byTask.get(row.id) ?? [],
      blocked: blocked.has(row.id),
    }));
  }
}
