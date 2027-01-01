import {
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  notExists,
  ilike,
  inArray,
  lte,
  ne,
  notInArray,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import { type AnyPgColumn, alias } from 'drizzle-orm/pg-core';
import { generateKeyBetween } from 'fractional-indexing';
import { GraphQLError } from 'graphql';
import type { BoardEvent, BoardEventKind, Bus } from './bus.ts';
import { isRepo, resolveLink } from './links.ts';
import type { Db, Tx } from './db.ts';
import {
  type Application,
  applications as catalog,
  type Assignee,
  type AssigneeKind,
  assignees,
  type Board,
  boards,
  type Comment,
  commentVector,
  comments,
  type Event,
  type EventKind,
  events,
  type Link,
  type LinkKind,
  type LinkRole,
  type Priority,
  links,
  type RelationKind,
  relations,
  type Status,
  taskVector,
  tasks,
  type Task,
  type TaskType,
  type User,
  users,
} from './tables.ts';

export interface TaskView extends Task {
  boardKey: string;
  assignees: Assignee[];
  blocked: boolean;
}

export interface Caller {
  name: string;
  agent?: string | null;
  automation?: boolean;
}

export const AUTOMATION_USER = 'automation';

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
  type?: TaskType[] | null;
  parent?: string | null;
  application?: string | null;
}

export type SearchField = 'ref' | 'title' | 'body' | 'comment';

export interface Snippet {
  snippet: string;
  highlights: { start: number; length: number }[];
}

export interface SearchMatch extends Snippet {
  field: SearchField;
  comment?: Comment;
}

export interface SearchHit {
  view: TaskView;
  score: number;
  matches: SearchMatch[];
}

export function parseHeadline(text: string): Snippet | undefined {
  const highlights: Snippet['highlights'] = [];
  let snippet = '';
  let open = -1;
  for (const char of text) {
    if (char === START) {
      open = snippet.length;
    } else if (char === STOP) {
      if (open >= 0 && snippet.length > open) {
        highlights.push({ start: open, length: snippet.length - open });
      }
      open = -1;
    } else {
      snippet += char;
    }
  }
  return highlights.length ? { snippet, highlights } : undefined;
}

const highlightAll = (text: string): Snippet => ({
  snippet: text,
  highlights: [{ start: 0, length: text.length }],
});

export function substringSnippet(
  text: string,
  needle: string,
  whole: boolean,
): Snippet | undefined {
  const at = text.toLowerCase().indexOf(needle.toLowerCase());
  if (at < 0) {
    return undefined;
  }
  if (whole) {
    return { snippet: text, highlights: [{ start: at, length: needle.length }] };
  }

  const from = Math.max(0, at - SNIPPET_CONTEXT);
  const to = Math.min(text.length, at + needle.length + SNIPPET_CONTEXT);
  const prefix = from > 0 ? '… ' : '';
  return {
    snippet: `${prefix}${text.slice(from, to)}${to < text.length ? ' …' : ''}`,
    highlights: [{ start: prefix.length + at - from, length: needle.length }],
  };
}

export interface ParsedQuery {
  alternatives: string[][];
  excluded: string[];
}

export function parseQuery(query: string): ParsedQuery {
  const alternatives: string[][] = [[]];
  const excluded: string[] = [];
  for (const [, minus, quoted, bare] of query.matchAll(/(-?)(?:"([^"]*)"?|(\S+))/g)) {
    const term = (quoted ?? bare ?? '').trim();
    if (!term) {
      continue;
    }

    if (!minus && quoted === undefined && term.toLowerCase() === 'or') {
      alternatives.push([]);
    } else if (minus) {
      excluded.push(term);
    } else {
      alternatives[alternatives.length - 1]!.push(term);
    }
  }
  return { alternatives: alternatives.filter((terms) => terms.length), excluded };
}

export const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, '\\$&')}%`;

export type Direction = 'outward' | 'inward';

export interface RelationView {
  kind: RelationKind;
  direction: Direction;
  task: TaskView;
}

export interface NewRelation {
  kind: RelationKind;
  other: string;
}

export interface SimilarHit {
  view: TaskView;
  score: number;
}

export const RELATION_LABELS: Record<RelationKind, Record<Direction, string>> = {
  blocks: { outward: 'blocked by', inward: 'blocks' },
  duplicates: { outward: 'duplicates', inward: 'duplicated by' },
  relates: { outward: 'relates to', inward: 'relates to' },
  caused_by: { outward: 'caused by', inward: 'causes' },
  clones: { outward: 'clones', inward: 'cloned by' },
};

export interface NewTask {
  board: string;
  title: string;
  body: string;
  status?: Status | null;
  priority: Priority;
  labels: string[];
  applications: string[];
  assignees: AssigneeRef[];
  blockedBy: string[];
  relations?: NewRelation[];
  type: TaskType;
  parent?: string | null;
  dueDate?: string | null;
  estimate?: number | null;
  automationKey?: string | null;
}

export interface TaskChanges {
  title?: string | null;
  body?: string | null;
  priority?: Priority | null;
  labels?: string[] | null;
  applications?: string[] | null;
  type?: TaskType | null;
  // undefined leaves these alone, null clears them
  parent?: string | null;
  dueDate?: string | null;
  estimate?: number | null;
}

export interface Position {
  after?: string | null;
  before?: string | null;
}

export interface NewLink {
  kind: LinkKind;
  ref: string;
  url?: string | null;
  title?: string | null;
  role?: LinkRole | null;
}

export interface TaskPage {
  tasks: TaskView[];
  offset: number;
  total: number;
  more: boolean;
}

export interface Violation {
  rule: string;
  message: string;
}

export interface Verdict {
  violations: Violation[];
  assignMover: boolean;
}

export interface Guard {
  move(view: TaskView, to: Status, actor: string): Promise<Verdict>;
  create(input: NewTask & { status: Status }, actor: string): Promise<Verdict>;
}

export interface UserChanges {
  name?: string | null;
  displayName?: string | null;
  disabled?: boolean | null;
}

const CLOSED: Status[] = ['done', 'cancelled'];
const SEEN_TTL_MS = 5 * 60_000;
const AGENT_NAME = /^[a-z0-9][a-z0-9._-]{0,99}$/;
const MAX_PAGE = 200;
const MAX_REFS = 50;
export const MAX_SEARCH_PAGE = 50;
export const SIMILARITY = 0.4;
export const SIMILAR_SCORE = 0.45;
const SIMILAR_RECENT_DAYS = 30;
const MAX_SIMILAR = 20;
const SNIPPET_CONTEXT = 80;
const START = '\u27e6';
const STOP = '\u27e7';
export const TITLE_HEADLINE = `StartSel=${START}, StopSel=${STOP}, HighlightAll=true`;
export const BODY_HEADLINE = `StartSel=${START}, StopSel=${STOP}, MaxFragments=2, MaxWords=30, MinWords=10, FragmentDelimiter=" … "`;

export const notFound = (what: string) =>
  new GraphQLError(`${what} not found`, { extensions: { code: 'NOT_FOUND' } });

export const invalid = (message: string) =>
  new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });

export const WORKFLOW_RULE = 'WORKFLOW_RULE';

export const blocked = (violations: Violation[]) =>
  new GraphQLError(
    violations.map((violation) => `${violation.rule}: ${violation.message}`).join('; '),
    {
      extensions: {
        code: WORKFLOW_RULE,
        rules: violations.map((violation) => violation.rule),
      },
    },
  );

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

export function checkTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed || trimmed.length > 300) {
    throw invalid('title must be 1-300 characters');
  }
  return trimmed;
}

function checkDueDate(value: string | null): string | null {
  if (value === null) {
    return null;
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw invalid(`invalid due date ${value}, expected YYYY-MM-DD`);
  }
  return value;
}

function checkEstimate(value: number | null): number | null {
  if (value !== null && (!Number.isInteger(value) || value < 0 || value > 1000)) {
    throw invalid('an estimate must be a whole number of points from 0 to 1000');
  }
  return value;
}

function checkRepo(value: string | null): string | null {
  const repo = value?.trim() || null;
  if (repo !== null && !isRepo(repo)) {
    throw invalid(`invalid repo ${value}, expected owner/name`);
  }
  return repo;
}

function checkBody(body: string): string {
  if (!body.trim() || body.length > 20000) {
    throw invalid('a comment must be 1-20000 characters');
  }
  return body;
}

function checkAgentName(name: string): string {
  const trimmed = name.trim();
  if (!AGENT_NAME.test(trimmed)) {
    throw invalid(
      `invalid agent name ${JSON.stringify(name)}: lowercase letters, digits, dots, dashes and underscores, up to 100`,
    );
  }
  return trimmed;
}

function checkDisplayName(value: string | null): string | null {
  const trimmed = value?.trim() || null;
  if (trimmed !== null && trimmed.length > 100) {
    throw invalid('a display name must be at most 100 characters');
  }
  return trimmed;
}

export const checkLabels = (labels: string[]) => [
  ...new Set(labels.map((label) => checkName(label, 'a label').toLowerCase())),
];

const CATALOG_TTL_MS = 30_000;

const APPLICATION = /^[a-z0-9][a-z0-9-]{0,62}$/;

function applicationNames(applications: string[]): string[] {
  const names = [...new Set(applications.map((name) => name.trim().toLowerCase()))];
  for (const name of names) {
    if (!APPLICATION.test(name)) {
      throw invalid(
        `invalid application ${JSON.stringify(name)}: lowercase letters, digits and dashes, up to 63`,
      );
    }
  }
  return names;
}

const blocker = alias(tasks, 'blocker');

type Located = Task & { ref: string };

function orient(kind: RelationKind, from: Located, to: Located): [Located, Located] {
  if (kind === 'blocks') {
    return [to, from];
  }
  if (kind === 'relates' && to.id < from.id) {
    return [to, from];
  }
  return [from, to];
}

export function relevance(tsquery: SQL, words: string[][]) {
  const vector = taskVector(tasks.title, tasks.body);
  const similar = words.length
    ? or(
        ...words.map((group) =>
          and(
            ...group.map((word) => sql`word_similarity(${word}, ${tasks.title}) > ${SIMILARITY}`),
          )!,
        ),
      )!
    : sql`false`;
  const similarity = words.length
    ? sql`greatest(${sql.join(
        words.map((group) => sql`word_similarity(${group.join(' ')}, ${tasks.title})`),
        sql`, `,
      )})`
    : sql`0`;

  return {
    vector,
    matched: sql`${vector} @@ ${tsquery}`,
    rank: sql`ts_rank_cd(${vector}, ${tsquery})`,
    similar,
    similarity,
  };
}

export const encodeCursor = (offset: number) =>
  Buffer.from(`offset:${offset}`).toString('base64url');

export function decodeCursor(cursor: string | null | undefined): number {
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
  readonly #forgejo: string;
  readonly #seen = new Map<string, number>();
  #catalog: { at: number; names: Promise<Set<string>> } | undefined;
  #guard: Guard | undefined;

  constructor(db: Db, bus: Bus, forgejo = 'https://git.anurag.sh') {
    this.#db = db;
    this.#bus = bus;
    this.#forgejo = forgejo;
  }

  setGuard(guard: Guard | undefined): void {
    this.#guard = guard;
  }

  async touchUser(name: string): Promise<void> {
    const now = Date.now();
    if (now - (this.#seen.get(name) ?? 0) < SEEN_TTL_MS) {
      return;
    }

    await this.#db
      .insert(users)
      .values({ kind: 'user', name, createdBy: name, lastSeenAt: new Date(now) })
      .onConflictDoUpdate({
        target: [users.kind, users.name],
        set: { lastSeenAt: new Date(now) },
      });
    this.#seen.set(name, now);
  }

  applications(includeDeleted = false): Promise<Application[]> {
    return this.#db
      .select()
      .from(catalog)
      .where(includeDeleted ? undefined : sql`${catalog.deletedAt} is null`)
      .orderBy(asc(catalog.name));
  }

  async deletedApplications(names: string[]): Promise<Set<string>> {
    if (!names.length) {
      return new Set();
    }

    const live = await this.#liveCatalog();
    return new Set(names.filter((name) => !live.has(name)));
  }

  #liveCatalog(): Promise<Set<string>> {
    const now = Date.now();
    if (!this.#catalog || now - this.#catalog.at > CATALOG_TTL_MS) {
      const names = this.#db
        .select({ name: catalog.name })
        .from(catalog)
        .where(sql`${catalog.deletedAt} is null`)
        .then((rows) => new Set(rows.map((row) => row.name)));
      names.catch(() => {
        this.#catalog = undefined;
      });
      this.#catalog = { at: now, names };
    }
    return this.#catalog.names;
  }

  async liveApplications(names: string[]): Promise<string[]> {
    const deleted = await this.deletedApplications(names);
    return names.filter((name) => !deleted.has(name));
  }

  async syncApplications(names: string[]): Promise<{ live: number; deleted: number }> {
    const live = applicationNames(names);
    if (!live.length) {
      throw invalid('an application sync needs at least one application');
    }

    const result = await this.#db.transaction(async (tx) => {
      const now = new Date();
      await tx
        .insert(catalog)
        .values(live.map((name) => ({ name, seenAt: now })))
        .onConflictDoUpdate({ target: catalog.name, set: { seenAt: now, deletedAt: null } });
      const gone = await tx
        .update(catalog)
        .set({ deletedAt: now })
        .where(and(notInArray(catalog.name, live), sql`${catalog.deletedAt} is null`))
        .returning({ name: catalog.name });
      return { live: live.length, deleted: gone.length };
    });
    this.#catalog = undefined;
    return result;
  }

  async checkApplications(
    db: Db | Tx,
    applications: string[],
    kept: string[] = [],
  ): Promise<string[]> {
    const names = applicationNames(applications);
    const added = names.filter((name) => !kept.includes(name));
    if (!added.length) {
      return names;
    }

    const rows = await db
      .select({ name: catalog.name, deletedAt: catalog.deletedAt })
      .from(catalog)
      .where(inArray(catalog.name, added));
    const known = new Map(rows.map((row) => [row.name, row.deletedAt]));
    for (const name of added) {
      if (!known.has(name)) {
        throw invalid(`unknown application ${JSON.stringify(name)}: not a Flux app`);
      }
      if (known.get(name)) {
        throw invalid(`application ${JSON.stringify(name)} was deleted`);
      }
    }
    return names;
  }

  users(kind?: AssigneeKind | null, includeDisabled = false): Promise<User[]> {
    return this.#db
      .select()
      .from(users)
      .where(
        and(
          kind ? eq(users.kind, kind) : undefined,
          includeDisabled ? undefined : eq(users.disabled, false),
        ),
      )
      .orderBy(asc(users.kind), asc(users.name));
  }

  async user(kind: AssigneeKind, name: string): Promise<User | undefined> {
    const [row] = await this.#db
      .select()
      .from(users)
      .where(and(eq(users.kind, kind), eq(users.name, name)));
    return row;
  }

  async createAgent(
    name: string,
    displayName: string | null | undefined,
    caller: Caller,
  ): Promise<User> {
    const [row] = await this.#db
      .insert(users)
      .values({
        kind: 'agent',
        name: checkAgentName(name),
        displayName: checkDisplayName(displayName ?? null),
        createdBy: actorOf(caller),
      })
      .onConflictDoNothing()
      .returning();
    if (!row) {
      throw invalid(`agent ${name.trim()} already exists`);
    }
    return row;
  }

  // renaming an agent carries its assignments by cascade and rewrites its history to the new name
  async updateUser(kind: AssigneeKind, name: string, changes: UserChanges): Promise<User> {
    return this.#db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(users)
        .where(and(eq(users.kind, kind), eq(users.name, name.trim())))
        .for('update');
      if (!current) {
        throw notFound(`${kind} ${name}`);
      }

      const set: Partial<User> = {};
      if (changes.displayName !== undefined) {
        set.displayName = checkDisplayName(changes.displayName);
      }
      if (changes.disabled !== undefined && changes.disabled !== null) {
        if (kind === 'user') {
          throw invalid('only agents and automation can be disabled');
        }
        set.disabled = changes.disabled;
      }

      const renamed =
        changes.name !== undefined && changes.name !== null && changes.name.trim() !== current.name;
      if (renamed) {
        if (kind === 'user') {
          throw invalid('users are named by kanidm and cannot be renamed');
        }
        if (kind === 'automation') {
          throw invalid('the automation user cannot be renamed');
        }
        set.name = checkAgentName(changes.name!);
        const [taken] = await tx
          .select({ name: users.name })
          .from(users)
          .where(and(eq(users.kind, 'agent'), eq(users.name, set.name)));
        if (taken) {
          throw invalid(`agent ${set.name} already exists`);
        }
      }
      if (!Object.keys(set).length) {
        return current;
      }

      const [row] = await tx
        .update(users)
        .set(set)
        .where(and(eq(users.kind, kind), eq(users.name, current.name)))
        .returning();
      if (renamed) {
        await this.#renameAgent(tx, current.name, set.name!);
      }
      return row!;
    });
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

  async updateBoard(
    key: string,
    changes: { name?: string | null; repo?: string | null },
  ): Promise<Board> {
    const set: Partial<Board> = {};
    if (changes.name !== undefined && changes.name !== null) {
      set.name = checkName(changes.name, 'board name');
    }
    if (changes.repo !== undefined) {
      set.repo = checkRepo(changes.repo);
    }
    if (!Object.keys(set).length) {
      throw invalid('nothing to change');
    }

    const [row] = await this.#db
      .update(boards)
      .set(set)
      .where(eq(boards.key, key.trim().toLowerCase()))
      .returning();
    if (!row) {
      throw notFound(`board ${key}`);
    }
    return row;
  }

  async createBoard(key: string, name: string, repo?: string | null): Promise<Board> {
    const normalized = key.trim().toLowerCase();
    if (!/^[a-z][a-z0-9]{0,15}$/.test(normalized)) {
      throw invalid('board key must be a lowercase letter then up to 15 letters or digits');
    }

    const [row] = await this.#db
      .insert(boards)
      .values({
        key: normalized,
        name: checkName(name, 'board name'),
        repo: checkRepo(repo ?? null),
      })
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

  async tasksByRef(refs: string[]): Promise<(TaskView | undefined)[]> {
    if (refs.length > MAX_REFS) {
      throw invalid(`at most ${MAX_REFS} refs at once`);
    }

    const parsed = refs.map(parseRef);
    if (!parsed.length) {
      return [];
    }

    const rows = await this.#db
      .select({ task: tasks, board: boards.key })
      .from(tasks)
      .innerJoin(boards, eq(boards.id, tasks.boardId))
      .where(
        or(
          ...parsed.map(({ board, number }) =>
            and(eq(boards.key, board), eq(tasks.number, number)),
          ),
        ),
      );

    const views = await this.#hydrate(rows.map((row) => row.task));
    const byRef = new Map(
      views.map((view, index) => [`${rows[index]!.board}-${rows[index]!.task.number}`, view]),
    );
    return parsed.map(({ board, number }) => byRef.get(`${board}-${number}`));
  }

  async taskById(id: string): Promise<TaskView | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }
    const [row] = await this.#db.select().from(tasks).where(eq(tasks.id, id));
    return row ? (await this.#hydrate([row]))[0] : undefined;
  }

  async #conditions(filter: Filter, caller: Caller): Promise<(SQL | undefined)[] | undefined> {
    const conditions: (SQL | undefined)[] = [];
    if (filter.board) {
      const board = await this.board(filter.board);
      if (!board) {
        return undefined;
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
    if (filter.type?.length) {
      conditions.push(inArray(tasks.type, filter.type));
    }
    if (filter.parent) {
      const parent = await this.task(filter.parent);
      if (!parent) {
        return undefined;
      }
      conditions.push(eq(tasks.parentId, parent.id));
    }
    if (filter.application) {
      conditions.push(arrayContains(tasks.applications, [filter.application.toLowerCase()]));
    }
    return conditions;
  }

  async #listing(
    filter: Filter,
    caller: Caller,
  ): Promise<{ where: SQL | undefined; order: SQL[] } | undefined> {
    const conditions = await this.#conditions(filter, caller);
    if (!conditions) {
      return undefined;
    }

    const needle = filter.search?.trim();
    let exact: SQL | undefined;
    if (needle) {
      const pattern = `%${needle.replace(/[\\%_]/g, '\\$&')}%`;
      const matches: SQL[] = [ilike(tasks.title, pattern), ilike(tasks.body, pattern)];
      exact = this.#refMatch(needle);
      if (exact) {
        matches.push(exact);
      }
      conditions.push(or(...matches));
    }

    const order = [asc(tasks.rank), asc(tasks.createdAt), asc(tasks.id)];
    return {
      where: and(...conditions),
      order: exact ? [desc(sql`${exact}`), ...order] : order,
    };
  }

  async list(
    filter: Filter,
    caller: Caller,
    first: number,
    after?: string | null,
  ): Promise<TaskPage> {
    const limit = Math.min(Math.max(first, 1), MAX_PAGE);
    const offset = decodeCursor(after);

    const listing = await this.#listing(filter, caller);
    if (!listing) {
      return { tasks: [], offset, total: 0, more: false };
    }

    const { where, order } = listing;
    const [rows, [total]] = await Promise.all([
      this.#db
        .select()
        .from(tasks)
        .where(where)
        .orderBy(...order)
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

  async listByStatus(
    filter: Omit<Filter, 'status'>,
    statuses: Status[],
    caller: Caller,
    first: number,
  ): Promise<Map<Status, TaskPage>> {
    const limit = Math.min(Math.max(first, 1), MAX_PAGE);
    const pages = new Map<Status, TaskPage>(
      statuses.map((status) => [status, { tasks: [], offset: 0, total: 0, more: false }]),
    );

    const listing = await this.#listing({ ...filter, status: statuses }, caller);
    if (!listing) {
      return pages;
    }

    const ranked = this.#db
      .select({
        ...getTableColumns(tasks),
        position:
          sql<number>`(row_number() over (partition by ${tasks.status} order by ${sql.join(listing.order, sql`, `)}))::int`.as(
            'position',
          ),
        total: sql<number>`(count(*) over (partition by ${tasks.status}))::int`.as('total'),
      })
      .from(tasks)
      .where(listing.where)
      .as('ranked');
    const rows = await this.#db
      .select()
      .from(ranked)
      .where(lte(ranked.position, limit))
      .orderBy(asc(ranked.position));

    const views = await this.#hydrate(rows.map(({ position: _, total: __, ...row }) => row));
    for (const [index, view] of views.entries()) {
      const page = pages.get(view.status)!;
      page.tasks.push(view);
      page.total = rows[index]!.total;
      page.more = page.total > limit;
    }
    return pages;
  }

  async search(
    query: string,
    filter: Filter,
    caller: Caller,
    first: number,
    after?: string | null,
    max = MAX_SEARCH_PAGE,
  ): Promise<{ hits: SearchHit[]; offset: number; total: number; more: boolean }> {
    const limit = Math.min(Math.max(first, 1), max);
    const offset = decodeCursor(after);
    const needle = query.trim();
    if (!needle || needle.length > 500) {
      throw invalid('query must be 1-500 characters');
    }

    const conditions = await this.#conditions(filter, caller);
    if (!conditions) {
      return { hits: [], offset, total: 0, more: false };
    }

    const tsquery = sql`websearch_to_tsquery('english', ${needle})`;
    const { alternatives, excluded } = parseQuery(needle);
    const commentRank = sql`coalesce((select max(ts_rank_cd(${commentVector(comments.body)}, ${tsquery})) from ${comments} where ${comments.taskId} = ${tasks.id} and ${commentVector(comments.body)} @@ ${tsquery}), 0)`;
    const exact = this.#refMatch(needle);

    const contains = (term: string) =>
      or(ilike(tasks.title, likePattern(term)), ilike(tasks.body, likePattern(term)))!;
    const substring = alternatives.length
      ? or(...alternatives.map((terms) => and(...terms.map(contains))!))!
      : sql`false`;

    const words = alternatives.map((terms) => terms.flatMap((term) => term.split(/\s+/)));
    const relevant = relevance(tsquery, words);
    const { vector, similarity } = relevant;
    const similar = exact ? sql`false` : relevant.similar;

    const matches: SQL[] = [relevant.matched, sql`${commentRank} > 0`, substring, similar];
    if (exact) {
      matches.push(exact);
    }
    conditions.push(or(...matches)!);
    for (const term of excluded) {
      conditions.push(sql`not (${vector} @@ phraseto_tsquery('english', ${term}))`);
    }

    const score = sql<number>`((${relevant.rank} + 0.5 * ${commentRank} + case when ${similar} then 0.2 * ${similarity} else 0 end + case when ${substring} then 0.1 else 0 end) * case when ${tasks.status} = 'cancelled' then 0.8 else 1 end)::float8`;
    const where = and(...conditions);
    const [rows, [total]] = await Promise.all([
      this.#db
        .select({ task: tasks, score, exact: sql<boolean>`${exact ?? sql`false`}` })
        .from(tasks)
        .where(where)
        .orderBy(
          ...(exact ? [desc(sql`${exact}`)] : []),
          desc(score),
          desc(tasks.updatedAt),
          asc(tasks.id),
        )
        .limit(limit + 1)
        .offset(offset),
      this.#db.select({ count: count() }).from(tasks).where(where),
    ]);

    const page = rows.slice(0, limit);
    const ids = page.map((row) => row.task.id);
    const highlight = alternatives[0]?.[0] ?? needle;
    const [views, snippets] = await Promise.all([
      this.#hydrate(page.map((row) => row.task)),
      this.#snippets(ids, needle, tsquery),
    ]);

    return {
      hits: views.map((view, index) => {
        const row = page[index]!;
        const found = snippets.get(view.id);
        const matches: SearchMatch[] = [];
        if (row.exact) {
          matches.push({ field: 'ref', ...highlightAll(`${view.boardKey}-${view.number}`) });
        }
        const title = found?.title ?? substringSnippet(view.title, highlight, true);
        if (title) {
          matches.push({ field: 'title', ...title });
        }
        const body = found?.body ?? substringSnippet(view.body, highlight, false);
        if (body) {
          matches.push({ field: 'body', ...body });
        }
        if (found?.comment) {
          matches.push({ field: 'comment', ...found.comment.snippet, comment: found.comment.row });
        }
        if (!matches.length) {
          matches.push({ field: 'title', snippet: view.title, highlights: [] });
        }
        return { view, score: Number(row.score), matches };
      }),
      offset,
      total: total?.count ?? 0,
      more: rows.length > limit,
    };
  }

  async similar(
    boardKey: string,
    title: string,
    body = '',
    exclude: string[] = [],
    first = 5,
    finished = false,
  ): Promise<SimilarHit[]> {
    const limit = Math.min(Math.max(first, 1), MAX_SIMILAR);
    const needle = title.trim().slice(0, 300);
    if (!needle) {
      return [];
    }

    const board = await this.board(boardKey);
    if (!board) {
      return [];
    }

    const text = `${needle} ${body.slice(0, 1000)}`;
    const tsquery = sql`to_tsquery('english', replace(plainto_tsquery('english', ${text})::text, ' & ', ' | '))`;
    const words = [needle.split(/\s+/).filter(Boolean)];
    const { matched, rank, similarity } = relevance(tsquery, words);
    const score = sql<number>`((0.5 * ${rank} / (${rank} + 1) + ${similarity} + similarity(${needle}, ${tasks.title})) / 2.5)::float8`;
    const recent = new Date(Date.now() - SIMILAR_RECENT_DAYS * 24 * 60 * 60_000);

    const ranked = this.#db
      .select({ ...getTableColumns(tasks), score: score.as('score') })
      .from(tasks)
      .where(
        and(
          eq(tasks.boardId, board.id),
          finished
            ? eq(tasks.status, 'done')
            : or(notInArray(tasks.status, CLOSED), sql`${tasks.updatedAt} > ${recent}`),
          exclude.length ? notInArray(tasks.id, exclude) : undefined,
          or(matched, sql`${needle} % ${tasks.title}`, sql`${needle} <% ${tasks.title}`),
        ),
      )
      .as('ranked');
    const rows = await this.#db
      .select()
      .from(ranked)
      .where(sql`${ranked.score} >= ${SIMILAR_SCORE}`)
      .orderBy(desc(ranked.score))
      .limit(limit);

    const views = await this.#hydrate(rows.map(({ score: _, ...row }) => row));
    return views.map((view, index) => ({ view, score: Number(rows[index]!.score) }));
  }

  async #snippets(
    ids: string[],
    needle: string,
    tsquery: SQL,
  ): Promise<
    Map<
      string,
      {
        title?: Snippet;
        body?: Snippet;
        comment?: { row: Comment; snippet: Snippet };
      }
    >
  > {
    const found = new Map<
      string,
      { title?: Snippet; body?: Snippet; comment?: { row: Comment; snippet: Snippet } }
    >();
    if (!ids.length) {
      return found;
    }

    const headline = (column: unknown, options: string) =>
      sql<string>`ts_headline('english', ${column}, ${tsquery}, ${options})`;
    const [texts, notes] = await Promise.all([
      this.#db
        .select({
          id: tasks.id,
          title: headline(tasks.title, TITLE_HEADLINE),
          body: headline(tasks.body, BODY_HEADLINE),
        })
        .from(tasks)
        .where(inArray(tasks.id, ids)),
      this.#db
        .selectDistinctOn([comments.taskId], {
          comment: comments,
          snippet: headline(comments.body, BODY_HEADLINE),
        })
        .from(comments)
        .where(
          and(inArray(comments.taskId, ids), sql`${commentVector(comments.body)} @@ ${tsquery}`),
        )
        .orderBy(
          comments.taskId,
          desc(sql`ts_rank_cd(${commentVector(comments.body)}, ${tsquery})`),
        ),
    ]);

    for (const text of texts) {
      found.set(text.id, {
        title: parseHeadline(text.title),
        body: parseHeadline(text.body),
      });
    }
    for (const note of notes) {
      const snippet =
        parseHeadline(note.snippet) ?? substringSnippet(note.comment.body, needle, false);
      if (snippet) {
        const entry = found.get(note.comment.taskId) ?? {};
        entry.comment = { row: note.comment, snippet };
        found.set(note.comment.taskId, entry);
      }
    }
    return found;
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

  async relations(taskId: string): Promise<RelationView[]> {
    const [outward, inward] = await Promise.all([
      this.#db
        .select({ kind: relations.kind, task: tasks })
        .from(relations)
        .innerJoin(tasks, eq(tasks.id, relations.otherId))
        .where(eq(relations.taskId, taskId))
        .orderBy(asc(relations.kind), asc(tasks.number)),
      this.#db
        .select({ kind: relations.kind, task: tasks })
        .from(relations)
        .innerJoin(tasks, eq(tasks.id, relations.taskId))
        .where(eq(relations.otherId, taskId))
        .orderBy(asc(relations.kind), asc(tasks.number)),
    ]);

    const rows = [
      ...outward.map((row) => ({ ...row, direction: 'outward' as const })),
      ...inward.map((row) => ({
        ...row,
        direction: row.kind === 'relates' ? ('outward' as const) : ('inward' as const),
      })),
    ];
    const views = await this.#hydrate(rows.map((row) => row.task));
    return rows.map((row, index) => ({
      kind: row.kind,
      direction: row.direction,
      task: views[index]!,
    }));
  }

  async blockedBy(taskId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select({ task: tasks })
      .from(relations)
      .innerJoin(tasks, eq(tasks.id, relations.otherId))
      .where(and(eq(relations.taskId, taskId), eq(relations.kind, 'blocks')))
      .orderBy(asc(tasks.number));
    return this.#hydrate(rows.map((row) => row.task));
  }

  async blocking(taskId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select({ task: tasks })
      .from(relations)
      .innerJoin(tasks, eq(tasks.id, relations.taskId))
      .where(and(eq(relations.otherId, taskId), eq(relations.kind, 'blocks')))
      .orderBy(asc(tasks.number));
    return this.#hydrate(rows.map((row) => row.task));
  }

  async relatedIds(taskId: string): Promise<string[]> {
    const rows = await this.#db
      .select({ taskId: relations.taskId, otherId: relations.otherId })
      .from(relations)
      .where(or(eq(relations.taskId, taskId), eq(relations.otherId, taskId)));
    return [...new Set(rows.map((row) => (row.taskId === taskId ? row.otherId : row.taskId)))];
  }

  async children(taskId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select()
      .from(tasks)
      .where(eq(tasks.parentId, taskId))
      .orderBy(asc(tasks.rank), asc(tasks.number));
    return this.#hydrate(rows);
  }

  async forApplication(name: string, includeClosed: boolean): Promise<TaskView[]> {
    const rows = await this.#db
      .select()
      .from(tasks)
      .where(
        and(
          arrayContains(tasks.applications, [name.toLowerCase()]),
          includeClosed ? undefined : notInArray(tasks.status, CLOSED),
        ),
      )
      .orderBy(desc(tasks.priority), asc(tasks.rank), asc(tasks.number))
      .limit(MAX_PAGE);
    return this.#hydrate(rows);
  }

  async openByKey(boardId: string, key: string): Promise<TaskView | undefined> {
    const [row] = await this.#db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.boardId, boardId),
          eq(tasks.automationKey, key),
          notInArray(tasks.status, CLOSED),
        ),
      )
      .orderBy(desc(tasks.createdAt))
      .limit(1);
    return row ? (await this.#hydrate([row]))[0] : undefined;
  }

  async openForApplication(name: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select()
      .from(tasks)
      .where(
        and(
          arrayContains(tasks.applications, [name.toLowerCase()]),
          notInArray(tasks.status, CLOSED),
          exists(
            this.#db
              .select({ one: sql`1` })
              .from(links)
              .where(
                and(eq(links.taskId, tasks.id), eq(links.kind, 'commit'), eq(links.role, 'work')),
              ),
          ),
        ),
      );
    return this.#hydrate(rows);
  }

  comments(taskId: string): Promise<Comment[]> {
    return this.#db
      .select()
      .from(comments)
      .where(eq(comments.taskId, taskId))
      .orderBy(asc(comments.createdAt), asc(comments.id));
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
    const applications = await this.checkApplications(this.#db, input.applications);
    const dueDate = checkDueDate(input.dueDate ?? null);
    const estimate = checkEstimate(input.estimate ?? null);
    const status = input.status ?? 'todo';
    let assignMover = false;
    if (this.#guard && status !== 'todo' && !caller.automation) {
      const verdict = await this.#guard.create({ ...input, status }, actor);
      if (verdict.violations.length) {
        throw blocked(verdict.violations);
      }
      assignMover = verdict.assignMover;
    }

    const { id, board } = await this.#db.transaction(async (tx) => {
      await this.checkAgent(tx, caller);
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

      const [last] = await tx
        .select({ rank: tasks.rank })
        .from(tasks)
        .where(eq(tasks.boardId, numbered.id))
        .orderBy(desc(tasks.rank))
        .limit(1);

      const [task] = await tx
        .insert(tasks)
        .values({
          boardId: numbered.id,
          number: numbered.number,
          rank: generateKeyBetween(last?.rank ?? null, null),
          type: input.type,
          dueDate,
          estimate,
          title,
          body: input.body,
          status,
          priority: input.priority,
          labels,
          applications,
          automationKey: input.automationKey ?? null,
          createdBy: actor,
        })
        .returning();

      await this.#log(tx, task!.id, 'created', actor, { title, status });
      if (input.parent) {
        await this.#setParent(
          tx,
          { ...task!, ref: `${numbered.key}-${numbered.number}` },
          input.parent,
          actor,
        );
      }
      for (const assignee of input.assignees) {
        await this.#assign(tx, task!.id, assignee, actor);
      }
      if (assignMover) {
        await this.#assign(tx, task!.id, this.#self(caller), actor);
      }
      const created = { ...task!, ref: `${numbered.key}-${numbered.number}` };
      for (const ref of input.blockedBy) {
        await this.#relate(tx, created, 'blocks', await this.#find(tx, ref), actor);
      }
      for (const relation of input.relations ?? []) {
        const [from, to] = orient(relation.kind, created, await this.#find(tx, relation.other));
        await this.#relate(tx, from, relation.kind, to, actor);
      }

      return { id: task!.id, board: numbered.key };
    });

    await this.#publish({ board, taskId: id, kind: 'created', actor });
    return (await this.taskById(id))!;
  }

  async cloneTask(
    ref: string,
    board: string | null | undefined,
    caller: Caller,
  ): Promise<TaskView> {
    const original = await this.task(ref);
    if (!original) {
      throw notFound(`task ${ref}`);
    }

    const parent = original.parentId ? await this.#refOf(original.parentId) : null;
    return this.createTask(
      {
        board: board?.trim() || original.boardKey,
        title: original.title,
        body: original.body,
        type: original.type,
        status: 'todo',
        priority: original.priority,
        labels: original.labels,
        applications: await this.liveApplications(original.applications),
        assignees: [],
        blockedBy: [],
        relations: [{ kind: 'clones', other: `${original.boardKey}-${original.number}` }],
        parent,
      },
      caller,
    );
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
      if (changes.applications !== undefined && changes.applications !== null) {
        set.applications = await this.checkApplications(
          tx,
          changes.applications,
          task.applications,
        );
      }
      if (changes.type !== undefined && changes.type !== null) {
        set.type = changes.type;
      }
      if (changes.dueDate !== undefined) {
        set.dueDate = checkDueDate(changes.dueDate);
      }
      if (changes.estimate !== undefined) {
        set.estimate = checkEstimate(changes.estimate);
      }

      const parented =
        changes.parent !== undefined && (await this.#setParent(tx, task, changes.parent, actor));

      const fields = Object.keys(set).filter(
        (field) =>
          JSON.stringify(set[field as keyof Task]) !== JSON.stringify(task[field as keyof Task]),
      );
      if (!fields.length) {
        return parented;
      }

      await tx.update(tasks).set(set).where(eq(tasks.id, task.id));
      await this.#log(tx, task.id, 'edited', actor, { fields });
      return true;
    });
  }

  // a position ranks the task between the named neighbours; status changes go in the history, ranking does not
  async moveTask(
    ref: string,
    status: Status | null | undefined,
    position: Position,
    caller: Caller,
    override?: string | null,
  ): Promise<TaskView> {
    const moving = status !== undefined && status !== null;
    const reason = override?.trim() ?? '';
    if (reason.length > 2000) {
      throw invalid('an override reason must be at most 2000 characters');
    }

    let overridden: string[] = [];
    let assignMover = false;
    if (moving && this.#guard) {
      const current = await this.task(ref);
      if (current && current.status !== status) {
        const { violations, ...verdict } = await this.#guard.move(current, status, actorOf(caller));
        if (violations.length && !reason) {
          throw blocked(violations);
        }
        overridden = violations.map((violation) => violation.rule);
        assignMover = verdict.assignMover && !caller.automation;
      }
    }

    return this.#change(ref, caller, moving ? 'status' : 'ranked', async (tx, task, actor) => {
      const rank = await this.#rankBetween(tx, task, position);
      const statusChanged = moving && task.status !== status;
      if (!statusChanged && (rank === null || rank === task.rank)) {
        return false;
      }

      await tx
        .update(tasks)
        .set({ ...(statusChanged ? { status } : {}), ...(rank ? { rank } : {}) })
        .where(eq(tasks.id, task.id));
      if (!statusChanged) {
        return true;
      }

      if (assignMover) {
        await this.#assign(tx, task.id, this.#self(caller), actor);
      }

      if (!overridden.length) {
        await this.#log(tx, task.id, 'status', actor, { from: task.status, to: status });
        return true;
      }

      await this.#log(tx, task.id, 'status', actor, {
        from: task.status,
        to: status,
        override: reason,
        rules: overridden,
      });
      await tx.insert(comments).values({
        taskId: task.id,
        author: caller.name,
        agent: caller.agent ?? null,
        body: `Override: ${reason}`,
      });
      return true;
    });
  }

  async addComment(ref: string, body: string, caller: Caller): Promise<TaskView> {
    checkBody(body);
    return this.#change(ref, caller, 'commented', async (tx, task) => {
      await tx
        .insert(comments)
        .values({ taskId: task.id, author: caller.name, agent: caller.agent ?? null, body });
      return true;
    });
  }

  async editComment(id: string, body: string, caller: Caller): Promise<TaskView> {
    checkBody(body);
    const comment = await this.#ownComment(id, caller);
    return this.#change(await this.#refOf(comment.taskId), caller, 'commented', async (tx) => {
      if (comment.body === body) {
        return false;
      }
      await tx.update(comments).set({ body, updatedAt: new Date() }).where(eq(comments.id, id));
      return true;
    });
  }

  async deleteComment(id: string, caller: Caller): Promise<TaskView> {
    const comment = await this.#ownComment(id, caller);
    return this.#change(await this.#refOf(comment.taskId), caller, 'commented', async (tx) => {
      await tx.delete(comments).where(eq(comments.id, id));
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

  addLink(ref: string, link: NewLink, caller: Caller): Promise<TaskView> {
    const target = link.ref.trim();
    if (!target) {
      throw invalid('a link needs a ref');
    }
    if (link.url && !/^https?:\/\//.test(link.url)) {
      throw invalid('a link url must be http or https');
    }

    return this.#change(ref, caller, 'link', async (tx, task, actor) => {
      const [board] = await tx
        .select({ repo: boards.repo })
        .from(boards)
        .where(eq(boards.id, task.boardId));
      const resolved = resolveLink(link.kind, target, link.url, board?.repo ?? null, this.#forgejo);
      const [row] = await tx
        .insert(links)
        .values({
          taskId: task.id,
          kind: link.kind,
          role: link.role ?? 'work',
          ...resolved,
          title: link.title,
        })
        .onConflictDoUpdate({
          target: [links.taskId, links.kind, links.ref],
          set: {
            url: resolved.url,
            title: link.title ?? null,
            ...(link.role ? { role: link.role } : {}),
          },
        })
        .returning();
      await this.#log(tx, task.id, 'link', actor, {
        action: 'add',
        id: row!.id,
        kind: link.kind,
        role: row!.role,
        ref: resolved.ref,
        url: resolved.url,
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
    return this.#change(
      await this.#refOf(link.taskId),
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

  async relate(ref: string, kind: RelationKind, other: string, caller: Caller): Promise<TaskView> {
    let touched: Located | undefined;
    const view = await this.#change(ref, caller, 'relation', async (tx, task, actor) => {
      const target = await this.#find(tx, other);
      const [from, to] = orient(kind, task, target);
      const changed = await this.#relate(tx, from, kind, to, actor);
      if (changed) {
        touched = target;
      }
      return changed;
    });
    await this.#touch(touched, caller);
    return view;
  }

  async unrelate(
    ref: string,
    kind: RelationKind,
    other: string,
    caller: Caller,
  ): Promise<TaskView> {
    let touched: Located | undefined;
    const view = await this.#change(ref, caller, 'relation', async (tx, task, actor) => {
      const target = await this.#find(tx, other);
      const [from, to] = orient(kind, task, target);
      const removed = await tx
        .delete(relations)
        .where(
          and(
            eq(relations.taskId, from.id),
            eq(relations.kind, kind),
            eq(relations.otherId, to.id),
          ),
        )
        .returning();
      if (!removed.length) {
        return false;
      }

      await this.#logRelation(tx, 'remove', from, kind, to, actor);
      touched = target;
      return true;
    });
    await this.#touch(touched, caller);
    return view;
  }

  async #touch(task: Located | undefined, caller: Caller): Promise<void> {
    if (!task) {
      return;
    }

    await this.#db.update(tasks).set({ updatedAt: new Date() }).where(eq(tasks.id, task.id));
    await this.#publish({
      board: parseRef(task.ref).board,
      taskId: task.id,
      kind: 'relation',
      actor: actorOf(caller),
    });
  }

  async #refOf(taskId: string): Promise<string> {
    const task = await this.taskById(taskId);
    if (!task) {
      throw notFound('task');
    }
    return `${task.boardKey}-${task.number}`;
  }

  async #ownComment(id: string, caller: Caller): Promise<Comment> {
    const [comment] = isUuid(id)
      ? await this.#db.select().from(comments).where(eq(comments.id, id))
      : [];
    if (!comment) {
      throw notFound('comment');
    }
    if (comment.author !== caller.name) {
      throw new GraphQLError('only its author can change a comment', {
        extensions: { code: 'FORBIDDEN' },
      });
    }
    return comment;
  }

  // the rank between the neighbours named, or null when none are; an unknown or misordered pair falls back to after
  async #rankBetween(tx: Tx, task: Task, position: Position): Promise<string | null> {
    if (!position.after && !position.before) {
      return null;
    }

    const neighbour = async (ref: string) => {
      const other = await this.#find(tx, ref);
      if (other.boardId !== task.boardId) {
        throw invalid(`${other.ref} is on another board`);
      }
      return other.id === task.id ? null : other.rank;
    };
    const near = async (rank: string, direction: 'after' | 'before') => {
      const [row] = await tx
        .select({ rank: tasks.rank })
        .from(tasks)
        .where(
          and(
            eq(tasks.boardId, task.boardId),
            sql`${tasks.id} <> ${task.id}`,
            direction === 'after' ? sql`${tasks.rank} > ${rank}` : sql`${tasks.rank} < ${rank}`,
          ),
        )
        .orderBy(direction === 'after' ? asc(tasks.rank) : desc(tasks.rank))
        .limit(1);
      return row?.rank ?? null;
    };

    let low = position.after ? await neighbour(position.after) : null;
    let high = position.before ? await neighbour(position.before) : null;
    if (low !== null && (high === null || high <= low)) {
      high = await near(low, 'after');
    } else if (high !== null && low === null) {
      low = await near(high, 'before');
    }
    if (low !== null && high !== null && low >= high) {
      return null;
    }
    return generateKeyBetween(low, high);
  }

  // null clears the parent; a parent may not be the task or any of its descendants
  async #setParent(
    tx: Tx,
    task: Task & { ref: string },
    parentRef: string | null,
    actor: string,
  ): Promise<boolean> {
    const parent = parentRef ? await this.#find(tx, parentRef) : null;
    if (parent?.id === task.id) {
      throw invalid('a task cannot be its own parent');
    }
    if ((parent?.id ?? null) === task.parentId) {
      return false;
    }

    if (parent) {
      const loop = await tx.execute<{ found: boolean }>(sql`
        with recursive ancestors(id, parent_id) as (
          select ${tasks.id}, ${tasks.parentId} from ${tasks} where ${tasks.id} = ${parent.id}
          union
          select t.id, t.parent_id from ${tasks} t join ancestors a on t.id = a.parent_id
        )
        select exists (select 1 from ancestors where id = ${task.id}) as found
      `);
      if (loop.rows[0]?.found) {
        throw invalid(`${parent.ref} sits under ${task.ref}, so it cannot be its parent`);
      }
    }

    const previous = task.parentId ? await this.#refOf(task.parentId) : null;
    await tx
      .update(tasks)
      .set({ parentId: parent?.id ?? null })
      .where(eq(tasks.id, task.id));
    await this.#log(tx, task.id, 'parent', actor, { from: previous, to: parent?.ref ?? null });
    return true;
  }

  #self(caller: Caller): AssigneeRef {
    return caller.agent
      ? { kind: 'agent', name: caller.agent }
      : { kind: 'user', name: caller.name };
  }

  #openBlockers() {
    return this.#db
      .select({ one: sql`1` })
      .from(relations)
      .innerJoin(blocker, eq(blocker.id, relations.otherId))
      .where(
        and(
          eq(relations.taskId, tasks.id),
          eq(relations.kind, 'blocks'),
          notInArray(blocker.status, CLOSED),
        ),
      );
  }

  #refMatch(needle: string): SQL | undefined {
    const match = /^(?:([a-z][a-z0-9]{0,15})-)?(\d{1,9})$/i.exec(needle);
    if (!match) {
      return undefined;
    }

    const number = eq(tasks.number, Number(match[2]));
    if (!match[1]) {
      return number;
    }
    return and(
      number,
      inArray(
        tasks.boardId,
        this.#db
          .select({ id: boards.id })
          .from(boards)
          .where(eq(boards.key, match[1].toLowerCase())),
      ),
    );
  }

  async labels(boardId: string): Promise<string[]> {
    const rows = await this.#db
      .selectDistinct({ label: sql<string>`unnest(${tasks.labels})` })
      .from(tasks)
      .where(eq(tasks.boardId, boardId));
    return rows.map((row) => row.label).sort();
  }

  boardAssignees(boardId: string): Promise<User[]> {
    return this.#db
      .select()
      .from(users)
      .where(
        exists(
          this.#db
            .select({ one: sql`1` })
            .from(assignees)
            .innerJoin(tasks, eq(tasks.id, assignees.taskId))
            .where(
              and(
                eq(tasks.boardId, boardId),
                eq(assignees.kind, users.kind),
                eq(assignees.name, users.name),
              ),
            ),
        ),
      )
      .orderBy(asc(users.kind), asc(users.name));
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

  async #find(tx: Tx, ref: string): Promise<Located> {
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
    kind: BoardEventKind,
    change: (tx: Tx, task: Task & { ref: string }, actor: string) => Promise<boolean>,
  ): Promise<TaskView> {
    const actor = actorOf(caller);
    const { task, changed } = await this.#db.transaction(async (tx) => {
      await this.checkAgent(tx, caller);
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

  async checkAgent(tx: Tx, caller: Caller): Promise<void> {
    if (caller.automation) {
      await this.#known(tx, { kind: 'automation', name: caller.name });
      return;
    }
    if (caller.agent) {
      await this.#known(tx, { kind: 'agent', name: caller.agent });
    }
  }

  async #known(tx: Tx, ref: AssigneeRef): Promise<User> {
    const [row] = await tx
      .select()
      .from(users)
      .where(and(eq(users.kind, ref.kind), eq(users.name, ref.name)));
    if (!row) {
      throw invalid(
        ref.kind === 'agent'
          ? `unknown agent ${ref.name}; register it first`
          : ref.kind === 'automation'
            ? `unknown automation user ${ref.name}`
            : `unknown user ${ref.name}; they appear once they have signed in`,
      );
    }
    if (row.disabled) {
      throw invalid(`${ref.kind} ${ref.name} is disabled`);
    }
    return row;
  }

  async #renameAgent(tx: Tx, from: string, to: string): Promise<void> {
    const suffixed = (column: AnyPgColumn) => sql`split_part(${column}, '/', 1) || '/' || ${to}`;
    const agentOf = (column: AnyPgColumn) =>
      sql`split_part(${column}, '/', 2) = ${from} and split_part(${column}, '/', 1) <> ${AUTOMATION_USER}`;

    await tx
      .update(assignees)
      .set({ assignedBy: suffixed(assignees.assignedBy) })
      .where(agentOf(assignees.assignedBy));
    await tx
      .update(comments)
      .set({ agent: to })
      .where(and(eq(comments.agent, from), sql`${comments.author} <> ${AUTOMATION_USER}`));
    await tx
      .update(tasks)
      .set({ createdBy: suffixed(tasks.createdBy) })
      .where(agentOf(tasks.createdBy));
    await tx
      .update(events)
      .set({ actor: suffixed(events.actor) })
      .where(agentOf(events.actor));
    await tx
      .update(events)
      .set({ detail: sql`jsonb_set(${events.detail}, '{name}', to_jsonb(${to}::text))` })
      .where(
        and(
          inArray(events.kind, ['assigned', 'unassigned']),
          sql`${events.detail}->>'kind' = 'agent'`,
          sql`${events.detail}->>'name' = ${from}`,
        ),
      );
  }

  async #assign(tx: Tx, taskId: string, assignee: AssigneeRef, actor: string): Promise<boolean> {
    const name = checkName(assignee.name, 'an assignee name');
    await this.#known(tx, { kind: assignee.kind, name });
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

  async #relate(
    tx: Tx,
    task: Located,
    kind: RelationKind,
    other: Located,
    actor: string,
  ): Promise<boolean> {
    if (other.id === task.id) {
      throw invalid(
        kind === 'blocks' ? 'a task cannot block itself' : 'a task cannot relate to itself',
      );
    }

    if (kind === 'blocks') {
      const cycle = await tx.execute<{ found: boolean }>(sql`
        with recursive upstream(id) as (
          select ${relations.otherId} from ${relations} where ${relations.taskId} = ${other.id} and ${relations.kind} = 'blocks'
          union
          select r.other_id from ${relations} r join upstream u on r.task_id = u.id where r.kind = 'blocks'
        )
        select exists (select 1 from upstream where id = ${task.id}) as found
      `);
      if (cycle.rows[0]?.found) {
        throw invalid(`${other.ref} already waits on ${task.ref}, so it cannot block it`);
      }
    }

    if (kind === 'duplicates') {
      const [original] = await tx
        .select({ id: relations.otherId })
        .from(relations)
        .where(and(eq(relations.taskId, other.id), eq(relations.kind, 'duplicates')))
        .limit(1);
      if (original) {
        throw invalid(
          `${other.ref} is itself a duplicate of ${await this.#refOf(original.id)}; point at the original instead`,
        );
      }
    }

    const added = await tx
      .insert(relations)
      .values({ taskId: task.id, kind, otherId: other.id, createdBy: actor })
      .onConflictDoNothing()
      .returning();
    if (!added.length) {
      return false;
    }

    await this.#logRelation(tx, 'add', task, kind, other, actor);
    return true;
  }

  async #logRelation(
    tx: Tx,
    action: 'add' | 'remove',
    task: Located,
    kind: RelationKind,
    other: Located,
    actor: string,
  ): Promise<void> {
    await this.#log(tx, task.id, 'relation', actor, {
      action,
      kind,
      other: other.ref,
      direction: 'outward',
    });
    await this.#log(tx, other.id, 'relation', actor, {
      action,
      kind,
      other: task.ref,
      direction: kind === 'relates' ? 'outward' : 'inward',
    });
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
        .selectDistinct({ taskId: relations.taskId })
        .from(relations)
        .innerJoin(blocker, eq(blocker.id, relations.otherId))
        .where(
          and(
            inArray(relations.taskId, ids),
            eq(relations.kind, 'blocks'),
            notInArray(blocker.status, CLOSED),
          ),
        ),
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
