import { createHash } from 'node:crypto';
import {
  and,
  arrayContains,
  arrayOverlaps,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  ne,
  not,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import { generateKeyBetween } from 'fractional-indexing';
import { GraphQLError } from 'graphql';
import type { Bus, SpaceEvent, SpaceEventKind } from '../bus.ts';
import type { Db, Tx } from '../db.ts';
import {
  actorOf,
  BODY_HEADLINE,
  type Caller,
  checkLabels,
  checkTitle,
  invalid,
  isUuid,
  likePattern,
  notFound,
  parseHeadline,
  parseQuery,
  SIMILARITY,
  type Snippet,
  type Store,
  substringSnippet,
  TITLE_HEADLINE,
} from '../store.ts';
import {
  boards,
  type Page,
  type PageStatus,
  type PageVersion,
  pageLinks,
  pageRelations,
  pages,
  pageVersions,
  type Space,
  spaces,
  taskVector,
} from '../tables.ts';
import { type PageStorage, versionKey } from './storage.ts';

export interface PageView extends Page {
  spaceKey: string;
}

export interface NewPage {
  space: string;
  parent?: string | null;
  after?: string | null;
  title: string;
  slug?: string | null;
  body: string;
  status?: PageStatus | null;
  labels: string[];
  applications: string[];
  message?: string | null;
}

export interface PageEdit {
  baseVersion: number;
  title?: string | null;
  slug?: string | null;
  body?: string | null;
  message?: string | null;
}

export interface PageMeta {
  labels?: string[] | null;
  applications?: string[] | null;
}

export interface PageFilter {
  space?: string | null;
  status?: PageStatus[] | null;
  label?: string | null;
  application?: string | null;
}

export type PageSearchField = 'ref' | 'title' | 'body';

export interface PageMatch extends Snippet {
  field: PageSearchField;
}

export interface PageHit {
  view: PageView;
  score: number;
  matches: PageMatch[];
}

export interface VersionBody {
  row: PageVersion;
  body: string;
}

const MAX_BODY = 500_000;
const MAX_MESSAGE = 500;
const SLUG = /^[a-z0-9][a-z0-9-]{0,99}$/;
const SPACE_KEY = /^[a-z][a-z0-9]{0,15}$/;
const LEGACY_REF = /^[a-z][a-z0-9]{0,15}-\d{1,9}$/;
const MAX_SEARCH = 50;
const NOT_COMPONENT = ['memory', 'release'];
const BOOST = 1.5;

export const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '') || 'page';

const PAGE_MENTION = String.raw`\]\(/pages/([a-z0-9]+)/([a-z0-9-]+)\)`;

const TASK_MENTION = String.raw`(?:^|[^a-z0-9/-])([a-z][a-z0-9]*)-([0-9]+)(?![a-z0-9-])`;

const sha256 = (body: string) => createHash('sha256').update(body, 'utf8').digest('hex');

function checkBody(body: string): string {
  if (body.length > MAX_BODY) {
    throw invalid(`a page must be at most ${MAX_BODY} characters`);
  }
  return body;
}

function checkSlug(slug: string): string {
  const trimmed = slug.trim().toLowerCase();
  if (!SLUG.test(trimmed)) {
    throw invalid(
      `invalid slug ${JSON.stringify(slug)}: lowercase letters, digits and dashes, up to 100`,
    );
  }
  return trimmed;
}

function checkMessage(message: string | null | undefined): string | null {
  const trimmed = message?.trim() || null;
  if (trimmed !== null && trimmed.length > MAX_MESSAGE) {
    throw invalid(`a version message must be at most ${MAX_MESSAGE} characters`);
  }
  return trimmed;
}

export const conflict = (live: number) =>
  new GraphQLError(`the page changed since version you edited; it is now at version ${live}`, {
    extensions: { code: 'CONFLICT', version: live },
  });

export class PageStore {
  readonly #db: Db;
  readonly #bus: Bus;
  readonly #storage: PageStorage;
  readonly #store: Store;

  constructor(db: Db, bus: Bus, storage: PageStorage, store: Store) {
    this.#db = db;
    this.#bus = bus;
    this.#storage = storage;
    this.#store = store;
  }

  spaces(): Promise<Space[]> {
    return this.#db.select().from(spaces).orderBy(asc(spaces.key));
  }

  async space(key: string): Promise<Space | undefined> {
    const [row] = await this.#db
      .select()
      .from(spaces)
      .where(eq(spaces.key, key.trim().toLowerCase()));
    return row;
  }

  async spaceById(id: string): Promise<Space | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }
    const [row] = await this.#db.select().from(spaces).where(eq(spaces.id, id));
    return row;
  }

  async createSpace(key: string, name: string, board?: string | null): Promise<Space> {
    const normalized = key.trim().toLowerCase();
    if (!SPACE_KEY.test(normalized)) {
      throw invalid(
        `invalid space key ${JSON.stringify(key)}: a letter, then up to 15 letters or digits`,
      );
    }
    const title = name.trim();
    if (!title || title.length > 100) {
      throw invalid('a space name must be 1-100 characters');
    }

    let boardId: string | null = null;
    if (board) {
      const [row] = await this.#db
        .select({ id: boards.id })
        .from(boards)
        .where(eq(boards.key, board.trim().toLowerCase()));
      if (!row) {
        throw notFound(`board ${board}`);
      }
      boardId = row.id;
    }

    const [row] = await this.#db
      .insert(spaces)
      .values({ key: normalized, name: title, boardId })
      .onConflictDoNothing()
      .returning();
    if (!row) {
      throw invalid(`space ${normalized} already exists`);
    }
    return row;
  }

  async tree(spaceId: string): Promise<PageView[]> {
    const rows = await this.#db
      .select()
      .from(pages)
      .where(eq(pages.spaceId, spaceId))
      .orderBy(asc(pages.position), asc(pages.title));
    return this.#hydrate(rows);
  }

  async page(address: string): Promise<PageView | undefined> {
    const row = await this.#locate(this.#db, address);
    return row ? (await this.#hydrate([row]))[0] : undefined;
  }

  async pageById(id: string): Promise<PageView | undefined> {
    if (!isUuid(id)) {
      return undefined;
    }
    const [row] = await this.#db.select().from(pages).where(eq(pages.id, id));
    return row ? (await this.#hydrate([row]))[0] : undefined;
  }

  async children(pageId: string): Promise<PageView[]> {
    const rows = await this.#db
      .select()
      .from(pages)
      .where(eq(pages.parentId, pageId))
      .orderBy(asc(pages.position), asc(pages.title));
    return this.#hydrate(rows);
  }

  async ancestors(page: Page): Promise<PageView[]> {
    if (!page.parentId) {
      return [];
    }
    const result = await this.#db.execute<{ id: string; depth: number }>(sql`
      with recursive up(id, parent_id, depth) as (
        select ${pages.id}, ${pages.parentId}, 1 from ${pages} where ${pages.id} = ${page.parentId}
        union all
        select p.id, p.parent_id, up.depth + 1 from ${pages} p join up on p.id = up.parent_id where up.depth < 50
      )
      select id, depth from up
    `);
    const order = new Map(result.rows.map((row) => [row.id, Number(row.depth)]));
    const rows = order.size
      ? await this.#db
          .select()
          .from(pages)
          .where(inArray(pages.id, [...order.keys()]))
      : [];
    rows.sort((a, b) => order.get(b.id)! - order.get(a.id)!);
    return this.#hydrate(rows);
  }

  versions(pageId: string, first: number): Promise<PageVersion[]> {
    return this.#db
      .select()
      .from(pageVersions)
      .where(eq(pageVersions.pageId, pageId))
      .orderBy(desc(pageVersions.version))
      .limit(Math.min(Math.max(first, 1), 200));
  }

  async version(page: Page, version: number): Promise<PageVersion | undefined> {
    const [row] = await this.#db
      .select()
      .from(pageVersions)
      .where(and(eq(pageVersions.pageId, page.id), eq(pageVersions.version, version)));
    return row;
  }

  async versionBody(row: PageVersion): Promise<string> {
    if (row.objectKey) {
      const body = await this.#storage.get(row.objectKey);
      if (body !== undefined) {
        return body;
      }
    }

    const [page] = await this.#db
      .select({ body: pages.body, version: pages.version })
      .from(pages)
      .where(eq(pages.id, row.pageId));
    if (page && page.version === row.version) {
      return page.body;
    }
    throw new GraphQLError(`version ${row.version} of the page is missing from storage`, {
      extensions: { code: 'INTERNAL_SERVER_ERROR' },
    });
  }

  async tasksOf(pageId: string) {
    const rows = await this.#db
      .select({ id: pageLinks.taskId })
      .from(pageLinks)
      .where(eq(pageLinks.pageId, pageId))
      .orderBy(asc(pageLinks.createdAt));
    const views = await Promise.all(rows.map((row) => this.#store.taskById(row.id)));
    return views.filter((view) => view !== undefined);
  }

  async pagesOf(taskId: string): Promise<PageView[]> {
    const rows = await this.#db
      .select({ page: pages })
      .from(pageLinks)
      .innerJoin(pages, eq(pages.id, pageLinks.pageId))
      .where(eq(pageLinks.taskId, taskId))
      .orderBy(asc(pageLinks.createdAt));
    return this.#hydrate(rows.map((row) => row.page));
  }

  async componentPage(boardId: string, app: string): Promise<PageView | undefined> {
    const name = app.toLowerCase();
    const [row] = await this.#db
      .select({ page: pages })
      .from(pages)
      .innerJoin(spaces, eq(spaces.id, pages.spaceId))
      .where(
        and(
          eq(spaces.boardId, boardId),
          ne(pages.status, 'obsolete'),
          or(eq(pages.slug, name), arrayContains(pages.applications, [name])),
          not(arrayOverlaps(pages.labels, NOT_COMPONENT)),
        ),
      )
      .orderBy(
        desc(sql`${pages.slug} = ${name}`),
        desc(sql`${pages.status} = 'active'`),
        asc(sql`cardinality(${pages.applications})`),
        asc(pages.createdAt),
        asc(pages.id),
      )
      .limit(1);
    return row ? (await this.#hydrate([row.page]))[0] : undefined;
  }

  async relatedOf(pageId: string): Promise<PageView[]> {
    const rows = await this.#db
      .select({ page: pages })
      .from(pageRelations)
      .innerJoin(
        pages,
        or(
          and(eq(pageRelations.pageId, pageId), eq(pages.id, pageRelations.relatedId)),
          and(eq(pageRelations.relatedId, pageId), eq(pages.id, pageRelations.pageId)),
        ),
      )
      .where(or(eq(pageRelations.pageId, pageId), eq(pageRelations.relatedId, pageId)))
      .orderBy(asc(pages.title));
    return this.#hydrate(rows.map((row) => row.page));
  }

  async createPage(input: NewPage, caller: Caller): Promise<PageView> {
    const actor = actorOf(caller);
    const title = checkTitle(input.title);
    const body = checkBody(input.body);
    const labels = checkLabels(input.labels);
    const applications = await this.#store.checkApplications(this.#db, input.applications);
    const message = checkMessage(input.message);

    const { id, space } = await this.#db.transaction(async (tx) => {
      await this.#store.checkAgent(tx, caller);
      const [space] = await tx
        .select()
        .from(spaces)
        .where(eq(spaces.key, input.space.trim().toLowerCase()))
        .for('update');
      if (!space) {
        throw notFound(`space ${input.space}`);
      }

      const parent = input.parent ? await this.#find(tx, input.parent) : undefined;
      if (parent && parent.spaceId !== space.id) {
        throw invalid('a page and its parent must be in the same space');
      }

      const slug = input.slug
        ? await this.#freeSlug(tx, space.id, checkSlug(input.slug), true)
        : await this.#freeSlug(tx, space.id, slugify(title), false);
      const position = await this.#positionAfter(tx, space.id, parent?.id ?? null, input.after);

      const [page] = await tx
        .insert(pages)
        .values({
          spaceId: space.id,
          parentId: parent?.id ?? null,
          position,
          slug,
          title,
          status: input.status ?? 'active',
          labels,
          applications,
          body,
          version: 1,
          createdBy: actor,
          updatedBy: actor,
        })
        .returning();

      await this.#writeVersion(tx, page!, 1, title, body, actor, message);
      return { id: page!.id, space: space.key };
    });

    await this.#publish({ space, pageId: id, kind: 'created', actor });
    return (await this.pageById(id))!;
  }

  updatePage(address: string, edit: PageEdit, caller: Caller): Promise<PageView> {
    return this.#change(address, caller, 'edited', async (tx, page, actor) => {
      if (edit.baseVersion !== page.version) {
        throw conflict(page.version);
      }

      const title =
        edit.title !== undefined && edit.title !== null ? checkTitle(edit.title) : page.title;
      const body = edit.body !== undefined && edit.body !== null ? checkBody(edit.body) : page.body;
      const slug =
        edit.slug !== undefined && edit.slug !== null && checkSlug(edit.slug) !== page.slug
          ? await this.#freeSlug(tx, page.spaceId, checkSlug(edit.slug), true)
          : page.slug;

      const content = title !== page.title || body !== page.body;
      if (!content && slug === page.slug) {
        return false;
      }

      const version = content ? page.version + 1 : page.version;
      if (content) {
        await this.#writeVersion(tx, page, version, title, body, actor, checkMessage(edit.message));
      }
      await tx
        .update(pages)
        .set({ title, body, slug, version, updatedBy: actor })
        .where(eq(pages.id, page.id));
      return true;
    });
  }

  restoreVersion(
    address: string,
    version: number,
    baseVersion: number,
    caller: Caller,
  ): Promise<PageView> {
    return this.#change(address, caller, 'edited', async (tx, page, actor) => {
      if (baseVersion !== page.version) {
        throw conflict(page.version);
      }
      const [old] = await tx
        .select()
        .from(pageVersions)
        .where(and(eq(pageVersions.pageId, page.id), eq(pageVersions.version, version)));
      if (!old) {
        throw notFound(`version ${version}`);
      }

      const body = await this.versionBody(old);
      if (body === page.body && old.title === page.title) {
        return false;
      }

      const next = page.version + 1;
      await this.#writeVersion(
        tx,
        page,
        next,
        old.title,
        body,
        actor,
        `restored version ${version}`,
      );
      await tx
        .update(pages)
        .set({ title: old.title, body, version: next, updatedBy: actor })
        .where(eq(pages.id, page.id));
      return true;
    });
  }

  // parent undefined keeps it, null moves the page to the top of its space
  movePage(
    address: string,
    parent: string | null | undefined,
    position: { after?: string | null; before?: string | null },
    caller: Caller,
  ): Promise<PageView> {
    return this.#change(address, caller, 'moved', async (tx, page) => {
      let parentId = page.parentId;
      if (parent !== undefined) {
        if (parent === null) {
          parentId = null;
        } else {
          const target = await this.#find(tx, parent);
          if (target.spaceId !== page.spaceId) {
            throw invalid('a page and its parent must be in the same space');
          }
          if (target.id === page.id || (await this.#isDescendant(tx, target.id, page.id))) {
            throw invalid('a page cannot move under itself or one of its children');
          }
          parentId = target.id;
        }
      }

      const rank = await this.#rankBetween(tx, page, parentId, position);
      if (parentId === page.parentId && (rank === null || rank === page.position)) {
        return false;
      }

      await tx
        .update(pages)
        .set({
          parentId,
          position: rank ?? (await this.#positionAfter(tx, page.spaceId, parentId, null, page.id)),
        })
        .where(eq(pages.id, page.id));

      if (parentId) {
        const [low, high] = page.id < parentId ? [page.id, parentId] : [parentId, page.id];
        await tx
          .delete(pageRelations)
          .where(and(eq(pageRelations.pageId, low), eq(pageRelations.relatedId, high)));
      }
      return true;
    });
  }

  setStatus(address: string, status: PageStatus, caller: Caller): Promise<PageView> {
    return this.#change(address, caller, 'status', async (tx, page, actor) => {
      if (page.status === status) {
        return false;
      }
      await tx.update(pages).set({ status, updatedBy: actor }).where(eq(pages.id, page.id));
      return true;
    });
  }

  setMeta(address: string, meta: PageMeta, caller: Caller): Promise<PageView> {
    return this.#change(address, caller, 'edited', async (tx, page, actor) => {
      const set: Partial<Page> = {};
      if (meta.labels !== undefined && meta.labels !== null) {
        set.labels = checkLabels(meta.labels);
      }
      if (meta.applications !== undefined && meta.applications !== null) {
        set.applications = await this.#store.checkApplications(
          tx,
          meta.applications,
          page.applications,
        );
      }

      const changed = Object.keys(set).some(
        (field) =>
          JSON.stringify(set[field as keyof Page]) !== JSON.stringify(page[field as keyof Page]),
      );
      if (!changed) {
        return false;
      }
      await tx
        .update(pages)
        .set({ ...set, updatedBy: actor })
        .where(eq(pages.id, page.id));
      return true;
    });
  }

  async deletePage(address: string, caller: Caller): Promise<boolean> {
    const actor = actorOf(caller);
    const { page, space } = await this.#db.transaction(async (tx) => {
      await this.#store.checkAgent(tx, caller);
      const page = await this.#find(tx, address);
      const children = await tx
        .select()
        .from(pages)
        .where(eq(pages.parentId, page.id))
        .orderBy(asc(pages.position), asc(pages.title));

      let last = await this.#lastPosition(tx, page.spaceId, page.parentId, page.id);
      for (const child of children) {
        last = generateKeyBetween(last, null);
        await tx
          .update(pages)
          .set({ parentId: page.parentId, position: last })
          .where(eq(pages.id, child.id));
      }
      await tx.delete(pages).where(eq(pages.id, page.id));

      const [space] = await tx.select().from(spaces).where(eq(spaces.id, page.spaceId));
      return { page, space: space!.key };
    });

    await this.#publish({ space, pageId: page.id, kind: 'deleted', actor });
    return true;
  }

  async link(taskRef: string, address: string, caller: Caller): Promise<PageView> {
    const task = await this.#store.task(taskRef);
    if (!task) {
      throw notFound(`task ${taskRef}`);
    }
    return this.#change(address, caller, 'linked', async (tx, page, actor) => {
      const added = await tx
        .insert(pageLinks)
        .values({ taskId: task.id, pageId: page.id, createdBy: actor })
        .onConflictDoNothing()
        .returning();
      return added.length > 0;
    });
  }

  async unlink(taskRef: string, address: string, caller: Caller): Promise<PageView> {
    const task = await this.#store.task(taskRef);
    if (!task) {
      throw notFound(`task ${taskRef}`);
    }
    return this.#change(address, caller, 'linked', async (tx, page) => {
      const removed = await tx
        .delete(pageLinks)
        .where(and(eq(pageLinks.taskId, task.id), eq(pageLinks.pageId, page.id)))
        .returning();
      return removed.length > 0;
    });
  }

  async relate(address: string, other: string, caller: Caller): Promise<PageView> {
    return this.#change(address, caller, 'linked', async (tx, page, actor) => {
      const related = await this.#find(tx, other);
      if (related.id === page.id) {
        throw invalid('a page cannot be related to itself');
      }

      const [low, high] = page.id < related.id ? [page.id, related.id] : [related.id, page.id];
      const added = await tx
        .insert(pageRelations)
        .values({ pageId: low, relatedId: high, createdBy: actor })
        .onConflictDoNothing()
        .returning();
      return added.length > 0;
    });
  }

  async unrelate(address: string, other: string, caller: Caller): Promise<PageView> {
    return this.#change(address, caller, 'linked', async (tx, page) => {
      const related = await this.#find(tx, other);
      const [low, high] = page.id < related.id ? [page.id, related.id] : [related.id, page.id];
      const removed = await tx
        .delete(pageRelations)
        .where(and(eq(pageRelations.pageId, low), eq(pageRelations.relatedId, high)))
        .returning();
      return removed.length > 0;
    });
  }

  async search(query: string, filter: PageFilter, first: number, offset = 0) {
    const limit = Math.min(Math.max(first, 1), MAX_SEARCH * 4);
    const needle = query.trim();
    if (!needle || needle.length > 500) {
      throw invalid('query must be 1-500 characters');
    }

    const conditions: (SQL | undefined)[] = [];
    if (filter.space) {
      const space = await this.space(filter.space);
      if (!space) {
        return { hits: [] as PageHit[], total: 0, more: false };
      }
      conditions.push(eq(pages.spaceId, space.id));
    }
    if (filter.status?.length) {
      conditions.push(inArray(pages.status, filter.status));
    }
    if (filter.label) {
      conditions.push(sql`${pages.labels} @> array[${filter.label.toLowerCase()}]::text[]`);
    }
    if (filter.application) {
      conditions.push(
        sql`${pages.applications} @> array[${filter.application.toLowerCase()}]::text[]`,
      );
    }

    const tsquery = sql`websearch_to_tsquery('english', ${needle})`;
    const vector = taskVector(pages.title, pages.body);
    const { alternatives, excluded } = parseQuery(needle);
    const exact = LEGACY_REF.test(needle.toLowerCase())
      ? eq(pages.legacyRef, needle.toLowerCase())
      : undefined;

    const contains = (term: string) =>
      or(ilike(pages.title, likePattern(term)), ilike(pages.body, likePattern(term)))!;
    const substring = alternatives.length
      ? or(...alternatives.map((terms) => and(...terms.map(contains))!))!
      : sql`false`;
    const words = alternatives.map((terms) => terms.flatMap((term) => term.split(/\s+/)));
    const similar = words.length
      ? or(
          ...words.map((group) =>
            and(
              ...group.map((word) => sql`word_similarity(${word}, ${pages.title}) > ${SIMILARITY}`),
            )!,
          ),
        )!
      : sql`false`;
    const similarity = words.length
      ? sql`greatest(${sql.join(
          words.map((group) => sql`word_similarity(${group.join(' ')}, ${pages.title})`),
          sql`, `,
        )})`
      : sql`0`;

    const matches: SQL[] = [sql`${vector} @@ ${tsquery}`, substring, similar];
    if (exact) {
      matches.push(exact);
    }
    conditions.push(or(...matches)!);
    for (const term of excluded) {
      conditions.push(sql`not (${vector} @@ phraseto_tsquery('english', ${term}))`);
    }

    const score = sql<number>`((ts_rank_cd(${vector}, ${tsquery}) + case when ${similar} then 0.2 * ${similarity} else 0 end + case when ${substring} then 0.1 else 0 end) * ${BOOST} * case when ${pages.status} = 'obsolete' then 0.8 else 1 end)::float8`;
    const headline = (column: unknown, options: string) =>
      sql<string>`ts_headline('english', ${column}, ${tsquery}, ${options})`;
    const where = and(...conditions);
    const [rows, [total]] = await Promise.all([
      this.#db
        .select({
          page: pages,
          score,
          exact: sql<boolean>`${exact ?? sql`false`}`,
          title: headline(pages.title, TITLE_HEADLINE),
          body: headline(pages.body, BODY_HEADLINE),
        })
        .from(pages)
        .where(where)
        .orderBy(
          ...(exact ? [desc(sql`${exact}`)] : []),
          desc(score),
          desc(pages.updatedAt),
          asc(pages.id),
        )
        .limit(limit + 1)
        .offset(offset),
      this.#db
        .select({ count: sql<number>`count(*)::int` })
        .from(pages)
        .where(where),
    ]);

    const slice = rows.slice(0, limit);
    const views = await this.#hydrate(slice.map((row) => row.page));
    const highlight = alternatives[0]?.[0] ?? needle;
    const hits: PageHit[] = views.map((view, index) => {
      const row = slice[index]!;
      const found: PageMatch[] = [];
      if (row.exact && view.legacyRef) {
        found.push({
          field: 'ref',
          snippet: view.legacyRef,
          highlights: [{ start: 0, length: view.legacyRef.length }],
        });
      }
      const title = parseHeadline(row.title) ?? substringSnippet(view.title, highlight, true);
      if (title) {
        found.push({ field: 'title', ...title });
      }
      const body = parseHeadline(row.body) ?? substringSnippet(view.body, highlight, false);
      if (body) {
        found.push({ field: 'body', ...body });
      }
      if (!found.length) {
        found.push({ field: 'title', snippet: view.title, highlights: [] });
      }
      return {
        view,
        score: Number(row.score) + (row.exact ? 1000 : 0),
        matches: found,
      };
    });
    return { hits, total: total?.count ?? 0, more: rows.length > limit };
  }

  async backfill(): Promise<number> {
    const missing = await this.#db
      .select({ version: pageVersions, page: pages })
      .from(pageVersions)
      .innerJoin(pages, eq(pages.id, pageVersions.pageId))
      .where(and(isNull(pageVersions.objectKey), eq(pageVersions.version, pages.version)));

    let uploaded = 0;
    for (const { version, page } of missing) {
      const key = versionKey(page.id, version.version);
      await this.#storage.put(key, page.body);
      await this.#db
        .update(pageVersions)
        .set({ objectKey: key })
        .where(eq(pageVersions.id, version.id));
      uploaded += 1;
    }
    return uploaded;
  }

  async #writeVersion(
    tx: Tx,
    page: Page,
    version: number,
    title: string,
    body: string,
    author: string,
    message: string | null,
  ): Promise<void> {
    const key = versionKey(page.id, version);
    await this.#storage.put(key, body);
    await tx.insert(pageVersions).values({
      pageId: page.id,
      version,
      title,
      objectKey: key,
      size: Buffer.byteLength(body, 'utf8'),
      sha256: sha256(body),
      author,
      message,
    });
    await this.#linkMentions(tx, page.id, body, author);
  }

  async #linkMentions(tx: Tx, pageId: string, body: string, actor: string) {
    await tx.execute(sql`
      insert into tasks_page_relations (page_id, related_id, created_by)
      select distinct least(${pageId}::uuid, r.id), greatest(${pageId}::uuid, r.id), ${actor}
      from regexp_matches(${body}::text, ${PAGE_MENTION}, 'g') as m
      join tasks_spaces sp on sp.key = m[1]
      join tasks_pages r on r.space_id = sp.id and r.slug = m[2]
      join tasks_pages self on self.id = ${pageId}::uuid
      where r.id <> self.id
        and r.parent_id is distinct from self.id
        and self.parent_id is distinct from r.id
      on conflict do nothing
    `);

    await tx.execute(sql`
      insert into tasks_page_links (task_id, page_id, created_by)
      select distinct t.id, ${pageId}::uuid, ${actor}
      from regexp_matches(${body}::text, ${TASK_MENTION}, 'gi') as m
      join tasks_boards b on b.key = lower(m[1])
      join tasks_tasks t on t.board_id = b.id and t.number = m[2]::int
      on conflict do nothing
    `);
  }

  async #change(
    address: string,
    caller: Caller,
    kind: SpaceEventKind,
    change: (tx: Tx, page: Page, actor: string) => Promise<boolean>,
  ): Promise<PageView> {
    const actor = actorOf(caller);
    const { page, changed } = await this.#db.transaction(async (tx) => {
      await this.#store.checkAgent(tx, caller);
      const page = await this.#find(tx, address);
      const changed = await change(tx, page, actor);
      if (changed) {
        await tx.update(pages).set({ updatedAt: new Date() }).where(eq(pages.id, page.id));
      }
      return { page, changed };
    });

    const view = (await this.pageById(page.id))!;
    if (changed) {
      await this.#publish({ space: view.spaceKey, pageId: page.id, kind, actor });
    }
    return view;
  }

  async #locate(db: Db | Tx, address: string, lock = false): Promise<Page | undefined> {
    const value = address.trim();
    let where: SQL | undefined;
    if (value.startsWith('tasks:page:')) {
      const id = value.slice('tasks:page:'.length);
      where = isUuid(id) ? eq(pages.id, id) : undefined;
    } else if (isUuid(value)) {
      where = eq(pages.id, value);
    } else if (value.includes('/')) {
      const [key, slug] = value.toLowerCase().split('/', 2);
      const [space] = await db.select({ id: spaces.id }).from(spaces).where(eq(spaces.key, key!));
      where = space ? and(eq(pages.spaceId, space.id), eq(pages.slug, slug!)) : undefined;
    } else if (LEGACY_REF.test(value.toLowerCase())) {
      where = eq(pages.legacyRef, value.toLowerCase());
    }
    if (!where) {
      return undefined;
    }

    const query = db.select().from(pages).where(where);
    const [row] = lock ? await query.for('update') : await query;
    return row;
  }

  async #find(tx: Tx, address: string): Promise<Page> {
    const page = await this.#locate(tx, address, true);
    if (!page) {
      throw notFound(`page ${address}`);
    }
    return page;
  }

  async #freeSlug(tx: Tx, spaceId: string, base: string, strict: boolean): Promise<string> {
    const taken = await tx
      .select({ slug: pages.slug })
      .from(pages)
      .where(and(eq(pages.spaceId, spaceId), sql`${pages.slug} ~ ${`^${base}(-[0-9]+)?$`}`));
    const used = new Set(taken.map((row) => row.slug));
    if (!used.has(base)) {
      return base;
    }
    if (strict) {
      throw invalid(`slug ${base} is already used in this space`);
    }
    for (let n = 2; ; n += 1) {
      if (!used.has(`${base}-${n}`)) {
        return `${base}-${n}`;
      }
    }
  }

  async #lastPosition(
    tx: Tx,
    spaceId: string,
    parentId: string | null,
    except?: string,
  ): Promise<string | null> {
    const [last] = await tx
      .select({ position: pages.position })
      .from(pages)
      .where(
        and(
          eq(pages.spaceId, spaceId),
          parentId ? eq(pages.parentId, parentId) : isNull(pages.parentId),
          except ? sql`${pages.id} <> ${except}` : undefined,
        ),
      )
      .orderBy(desc(pages.position))
      .limit(1);
    return last?.position ?? null;
  }

  async #positionAfter(
    tx: Tx,
    spaceId: string,
    parentId: string | null,
    after: string | null | undefined,
    except?: string,
  ): Promise<string> {
    if (after) {
      const sibling = await this.#find(tx, after);
      if (sibling.spaceId === spaceId && sibling.parentId === parentId) {
        const fake = { id: except ?? '', spaceId, parentId, position: '' } as Page;
        const rank = await this.#rankBetween(tx, fake, parentId, { after });
        if (rank) {
          return rank;
        }
      }
    }
    return generateKeyBetween(await this.#lastPosition(tx, spaceId, parentId, except), null);
  }

  // the position between the named siblings under parentId, or null when none are named
  async #rankBetween(
    tx: Tx,
    page: Page,
    parentId: string | null,
    position: { after?: string | null; before?: string | null },
  ): Promise<string | null> {
    if (!position.after && !position.before) {
      return null;
    }

    const sibling = async (address: string) => {
      const other = await this.#find(tx, address);
      if (other.spaceId !== page.spaceId || other.parentId !== parentId) {
        throw invalid(`${address} is not a sibling under that parent`);
      }
      return other.id === page.id ? null : other.position;
    };
    const near = async (rank: string, direction: 'after' | 'before') => {
      const [row] = await tx
        .select({ position: pages.position })
        .from(pages)
        .where(
          and(
            eq(pages.spaceId, page.spaceId),
            parentId ? eq(pages.parentId, parentId) : isNull(pages.parentId),
            page.id ? sql`${pages.id} <> ${page.id}` : undefined,
            direction === 'after'
              ? sql`${pages.position} > ${rank}`
              : sql`${pages.position} < ${rank}`,
          ),
        )
        .orderBy(direction === 'after' ? asc(pages.position) : desc(pages.position))
        .limit(1);
      return row?.position ?? null;
    };

    let low = position.after ? await sibling(position.after) : null;
    let high = position.before ? await sibling(position.before) : null;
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

  async #isDescendant(tx: Tx, candidate: string, ancestor: string): Promise<boolean> {
    const result = await tx.execute<{ found: boolean }>(sql`
      with recursive down(id) as (
        select ${pages.id} from ${pages} where ${pages.parentId} = ${ancestor}
        union
        select p.id from ${pages} p join down d on p.parent_id = d.id
      )
      select exists (select 1 from down where id = ${candidate}) as found
    `);
    return result.rows[0]?.found ?? false;
  }

  async #publish(event: SpaceEvent): Promise<void> {
    try {
      await this.#bus.publishSpace(event);
    } catch (error) {
      console.error(`publish space ${event.space}: ${(error as Error).message}`);
    }
  }

  async #hydrate(rows: Page[]): Promise<PageView[]> {
    if (!rows.length) {
      return [];
    }
    const ids = [...new Set(rows.map((row) => row.spaceId))];
    const keys = new Map(
      (
        await this.#db
          .select({ id: spaces.id, key: spaces.key })
          .from(spaces)
          .where(inArray(spaces.id, ids))
      ).map((row) => [row.id, row.key]),
    );
    return rows.map((row) => ({ ...row, spaceKey: keys.get(row.spaceId)! }));
  }
}
