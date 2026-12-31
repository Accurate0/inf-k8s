import { and, arrayContains, asc, count, desc, eq, gte, ne, notExists, sql } from 'drizzle-orm';
import type { Ancestry, RangeCommit } from './automations/forgejo.ts';
import type { Head, IncomingEvent } from './automations/sources.ts';
import type { Db } from './db.ts';
import { forgejoTarget } from './links.ts';
import type { PageStore, PageView } from './pages/store.ts';
import {
  AUTOMATION_USER,
  type Caller,
  decodeCursor,
  isUuid,
  type Store,
  type TaskView,
} from './store.ts';
import {
  automationState,
  boards,
  links,
  type Release,
  type ReleaseCommit,
  type ReleaseHead,
  releaseCommits,
  releaseTasks,
  releases,
  tasks,
  type TaskType,
} from './tables.ts';

export interface ReleasesOptions {
  space?: string;
  consoleURL?: string;
  commitURL?: (repository: string, sha: string) => string;
}

export interface ReleasePage {
  releases: Release[];
  offset: number;
  more: boolean;
  total: number;
}

interface Shipped {
  id: string;
  ref: string;
  title: string;
  type: TaskType;
}

export interface LiveDeploy {
  heads: Head[];
  revision?: string;
  paths?: string[];
}

interface RangeEntry extends RangeCommit {
  repository: string;
}

const MAX_PAGE = 100;
const SECTIONS: { title: string; types: TaskType[] }[] = [
  { title: 'Stories & tasks', types: ['story', 'task'] },
  { title: 'Bugs', types: ['bug'] },
  { title: 'Upgrades', types: ['upgrade'] },
  { title: 'Epics', types: ['epic'] },
];

const CALLER: Caller = { name: AUTOMATION_USER, agent: 'releases', automation: true };

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

const baselineOf = (value: unknown) =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { revision?: unknown }).revision === 'string'
    ? (value as { revision: string }).revision
    : null;

const sameSha = (a: string, b: string) => {
  const left = a.toLowerCase();
  const right = b.toLowerCase();
  return left.startsWith(right) || right.startsWith(left);
};

const pad = (value: number) => String(value).padStart(2, '0');

const dayOf = (at: Date) =>
  `${at.getUTCFullYear()}.${pad(at.getUTCMonth() + 1)}.${pad(at.getUTCDate())}`;

const startOfDay = (at: Date) =>
  new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()));

const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim();

export const releaseName = (app: string, at: Date, number: number) =>
  `${app} ${dayOf(at)}-${number}`;

export class Releases {
  readonly #db: Db;
  readonly #store: Store;
  readonly #pages: PageStore | undefined;
  readonly #ancestry: Ancestry;
  readonly #space: string;
  readonly #console: string;
  readonly #commitURL: ReleasesOptions['commitURL'];

  constructor(
    db: Db,
    store: Store,
    pages: PageStore | undefined,
    ancestry: Ancestry,
    options: ReleasesOptions = {},
  ) {
    this.#db = db;
    this.#store = store;
    this.#pages = pages;
    this.#ancestry = ancestry;
    this.#space = options.space ?? 'k8s';
    this.#console = (options.consoleURL ?? 'https://ortzi.cloud').replace(/\/+$/, '');
    this.#commitURL = options.commitURL;
  }

  url(release: Release): string {
    return `${this.#console}/releases/${release.id}`;
  }

  commitURL(repository: string, sha: string): string | null {
    return this.#commitURL ? this.#commitURL(repository, sha) : null;
  }

  async record(app: string, live: LiveDeploy): Promise<IncomingEvent | undefined> {
    const paths = live.paths ?? [];
    const revision = live.revision?.toLowerCase();
    if (!revision || !paths.length) {
      return undefined;
    }

    const origin = live.heads.find((head) => sameSha(head.sha, revision));
    if (!origin) {
      return undefined;
    }

    const key = `release:${app}`;
    const [state] = await this.#db
      .select({ value: automationState.value })
      .from(automationState)
      .where(eq(automationState.key, key));
    const previous = baselineOf(state?.value);
    if (!previous) {
      await this.#baseline(this.#db, key, revision);
      return undefined;
    }
    if (sameSha(previous, revision)) {
      return undefined;
    }

    const [known] = await this.#db
      .select({ id: releases.id })
      .from(releases)
      .where(and(eq(releases.app, app), eq(releases.revision, revision)));
    if (known) {
      return undefined;
    }

    const repository = origin.repository;
    const listed = await this.#ancestry.commits(repository, previous, revision, paths);
    if (!listed.commits.length) {
      if (await this.#ancestry.contains(repository, previous, revision)) {
        return undefined;
      }

      await this.#baseline(this.#db, key, revision);
      return undefined;
    }

    const range: RangeEntry[] = listed.commits.map((commit) => ({ ...commit, repository }));
    const heads: ReleaseHead[] = [
      { repository, sha: revision, role: 'revision' },
      ...live.heads
        .filter((head) => !sameSha(head.sha, revision))
        .map((head) => ({ repository: head.repository, sha: head.sha, role: 'image' as const })),
    ];
    const shipped = await this.#shipped(app, range);
    const at = new Date();
    const created = await this.#db.transaction(async (tx) => {
      const [today] = await tx
        .select({ count: count() })
        .from(releases)
        .where(and(eq(releases.app, app), gte(releases.createdAt, startOfDay(at))));
      const number = (today?.count ?? 0) + 1;

      const [release] = await tx
        .insert(releases)
        .values({
          app,
          name: releaseName(app, at, number),
          number,
          repository,
          revision,
          previousRevision: previous,
          heads,
          truncated: listed.truncated,
          createdAt: at,
        })
        .onConflictDoNothing({ target: [releases.app, releases.revision] })
        .returning();
      if (!release) {
        return undefined;
      }

      await this.#baseline(tx, key, revision);

      if (shipped.length) {
        await tx
          .insert(releaseTasks)
          .values(shipped.map((entry) => ({ releaseId: release.id, taskId: entry.id })))
          .onConflictDoNothing();
      }

      await tx
        .insert(releaseCommits)
        .values(
          range.map((commit, position) => ({
            releaseId: release.id,
            position,
            repository: commit.repository,
            sha: commit.sha,
            title: commit.title,
            author: commit.author,
            committedAt:
              commit.date && !Number.isNaN(Date.parse(commit.date)) ? new Date(commit.date) : null,
          })),
        )
        .onConflictDoNothing();
      return release;
    });
    if (!created) {
      return undefined;
    }

    const notes = await this.#notes(created, shipped, range).catch((error) => {
      console.error(`releases: notes for ${created.name}: ${errorText(error)}`);
      return undefined;
    });
    if (notes) {
      await this.#db.update(releases).set({ pageId: notes.id }).where(eq(releases.id, created.id));
    }

    const refs = shipped.map((entry) => entry.ref);
    return {
      trigger: 'release.created',
      dedupeKey: `release:${created.id}`,
      summary: `${created.name}: ${refs.length ? refs.join(', ') : 'no task shipped'}`,
      payload: {
        release: {
          id: created.id,
          app,
          name: created.name,
          page: notes ? `${notes.spaceKey}/${notes.slug}` : '',
          tasks: refs,
          url: this.url(created),
          revision: `${repository}@${revision.slice(0, 8)}`,
          previousRevision: `${repository}@${previous.slice(0, 8)}`,
          heads: heads.map((head) => `${head.repository}@${head.sha.slice(0, 8)}`),
          commits: range.length,
        },
      },
    };
  }

  async #baseline(db: Pick<Db, 'insert'>, key: string, revision: string): Promise<void> {
    const value = { revision };
    await db
      .insert(automationState)
      .values({ key, value })
      .onConflictDoUpdate({ target: automationState.key, set: { value, updatedAt: new Date() } });
  }

  async list(
    app: string | null | undefined,
    first: number,
    after?: string | null,
  ): Promise<ReleasePage> {
    const limit = Math.min(Math.max(first, 1), MAX_PAGE);
    const offset = decodeCursor(after);
    const where = app ? eq(releases.app, app.toLowerCase()) : undefined;
    const [rows, [total]] = await Promise.all([
      this.#db
        .select()
        .from(releases)
        .where(where)
        .orderBy(desc(releases.createdAt), desc(releases.number))
        .limit(limit + 1)
        .offset(offset),
      this.#db.select({ count: count() }).from(releases).where(where),
    ]);
    return {
      releases: rows.slice(0, limit),
      offset,
      more: rows.length > limit,
      total: total?.count ?? 0,
    };
  }

  async byId(id: string): Promise<Release | undefined> {
    const raw = id.startsWith('tasks:release:') ? id.slice('tasks:release:'.length) : id;
    if (!isUuid(raw)) {
      return undefined;
    }

    const [row] = await this.#db.select().from(releases).where(eq(releases.id, raw));
    return row;
  }

  async forTask(taskId: string): Promise<Release[]> {
    const rows = await this.#db
      .select({ release: releases })
      .from(releaseTasks)
      .innerJoin(releases, eq(releases.id, releaseTasks.releaseId))
      .where(eq(releaseTasks.taskId, taskId))
      .orderBy(desc(releases.createdAt));
    return rows.map((row) => row.release);
  }

  async tasksOf(releaseId: string): Promise<TaskView[]> {
    const rows = await this.#db
      .select({ id: releaseTasks.taskId })
      .from(releaseTasks)
      .innerJoin(tasks, eq(tasks.id, releaseTasks.taskId))
      .innerJoin(boards, eq(boards.id, tasks.boardId))
      .where(eq(releaseTasks.releaseId, releaseId))
      .orderBy(asc(boards.key), asc(tasks.number));
    const views = await Promise.all(rows.map((row) => this.#store.taskById(row.id)));
    return views.filter((view): view is TaskView => view !== undefined);
  }

  async taskCount(releaseId: string): Promise<number> {
    const [row] = await this.#db
      .select({ count: count() })
      .from(releaseTasks)
      .where(eq(releaseTasks.releaseId, releaseId));
    return row?.count ?? 0;
  }

  commitsOf(releaseId: string): Promise<ReleaseCommit[]> {
    return this.#db
      .select()
      .from(releaseCommits)
      .where(eq(releaseCommits.releaseId, releaseId))
      .orderBy(asc(releaseCommits.position));
  }

  async commitCount(releaseId: string): Promise<number> {
    const [row] = await this.#db
      .select({ count: count() })
      .from(releaseCommits)
      .where(eq(releaseCommits.releaseId, releaseId));
    return row?.count ?? 0;
  }

  async #shipped(app: string, range: RangeEntry[]): Promise<Shipped[]> {
    const shas = new Map<string, string[]>();
    for (const entry of range) {
      const repository = entry.repository.toLowerCase();
      shas.set(repository, [...(shas.get(repository) ?? []), entry.sha]);
    }

    const rows = await this.#db
      .select({
        id: tasks.id,
        number: tasks.number,
        title: tasks.title,
        type: tasks.type,
        board: boards.key,
        kind: links.kind,
        ref: links.ref,
      })
      .from(tasks)
      .innerJoin(boards, eq(boards.id, tasks.boardId))
      .innerJoin(
        links,
        and(eq(links.taskId, tasks.id), eq(links.kind, 'commit'), eq(links.role, 'work')),
      )
      .where(
        and(
          arrayContains(tasks.applications, [app]),
          ne(tasks.status, 'cancelled'),
          notExists(
            this.#db
              .select({ one: sql`1` })
              .from(releaseTasks)
              .innerJoin(releases, eq(releases.id, releaseTasks.releaseId))
              .where(and(eq(releaseTasks.taskId, tasks.id), eq(releases.app, app))),
          ),
        ),
      )
      .orderBy(asc(boards.key), asc(tasks.number));

    const found = new Map<string, Shipped>();
    for (const row of rows) {
      const target = forgejoTarget(row);
      const candidates = target ? shas.get(target.repo.toLowerCase()) : undefined;
      if (!target || !candidates?.some((sha) => sameSha(sha, target.value))) {
        continue;
      }
      found.set(row.id, {
        id: row.id,
        ref: `${row.board}-${row.number}`,
        title: row.title,
        type: row.type,
      });
    }
    return [...found.values()];
  }

  async #notes(
    release: Release,
    shipped: Shipped[],
    range: RangeEntry[],
  ): Promise<PageView | undefined> {
    const pages = this.#pages;
    if (!pages) {
      return undefined;
    }
    if (!(await pages.space(this.#space))) {
      console.error(`releases: no space ${this.#space}; ${release.name} has no notes page`);
      return undefined;
    }

    const applications = await this.#store.liveApplications([release.app]);
    const root =
      (await pages.page(`${this.#space}/releases`)) ??
      (await pages.createPage(
        {
          space: this.#space,
          slug: 'releases',
          title: 'Releases',
          body: [
            'Release notes, written once for every deploy of a Flux app that brings commits to its own directory or its manifests: the revision it runs, the tasks that shipped and those commits since the deploy before.',
            '',
            'Each app has a page here, with one child page per release. They are generated when a deploy goes live and are not rewritten afterwards.',
          ].join('\n'),
          labels: ['release'],
          applications: [],
        },
        CALLER,
      ));

    const appPage =
      (await pages.page(`${this.#space}/releases-${release.app}`)) ??
      (await pages.createPage(
        {
          space: this.#space,
          parent: `${root.spaceKey}/${root.slug}`,
          slug: `releases-${release.app}`,
          title: `${release.app} releases`,
          body: `Release notes for every deploy of [${release.app}](${this.#console}/apps/${release.app}), one child page per release.`,
          labels: ['release'],
          applications,
        },
        CALLER,
      ));

    return pages.createPage(
      {
        space: this.#space,
        parent: `${appPage.spaceKey}/${appPage.slug}`,
        title: release.name,
        body: this.#body(release, shipped, range),
        labels: ['release'],
        applications,
        message: `deploy of ${release.app}`,
      },
      CALLER,
    );
  }

  #link(repository: string, sha: string, label: string): string {
    const url = this.commitURL(repository, sha);
    return url ? `[${label}](${url})` : label;
  }

  #body(release: Release, shipped: Shipped[], range: RangeEntry[]): string {
    const at = release.createdAt;
    const from = this.#link(
      release.repository,
      release.previousRevision,
      release.previousRevision.slice(0, 8),
    );
    const to = this.#link(release.repository, release.revision, release.revision.slice(0, 8));
    const lines = [
      `Deployed ${at.toISOString().slice(0, 10)} at ${at.toISOString().slice(11, 16)} UTC · [${release.app} in the console](${this.#console}/apps/${release.app})`,
      '',
      `Revision ${from} → ${to} in ${release.repository}`,
      '',
      '## Heads',
      '',
    ];

    for (const head of release.heads) {
      const label = this.#link(
        head.repository,
        head.sha,
        `${head.repository}@${head.sha.slice(0, 8)}`,
      );
      lines.push(`- ${label} (${head.role === 'revision' ? 'cluster revision' : 'image'})`);
    }

    lines.push('', '## Shipped', '');
    if (!shipped.length) {
      lines.push('No task shipped in this deploy.');
    }
    for (const section of SECTIONS) {
      const entries = shipped.filter((entry) => section.types.includes(entry.type));
      if (!entries.length) {
        continue;
      }
      lines.push(
        `### ${section.title}`,
        '',
        ...entries.map((entry) => `- ${entry.ref} ${oneLine(entry.title)}`),
        '',
      );
    }
    if (lines.at(-1) === '') {
      lines.pop();
    }

    lines.push('', '## Commits', '');
    for (const commit of range) {
      const author = commit.author ? ` · ${oneLine(commit.author)}` : '';
      lines.push(
        `- ${this.#link(commit.repository, commit.sha, commit.sha.slice(0, 8))} ${oneLine(commit.title)}${author}`,
      );
    }

    if (release.truncated) {
      lines.push(
        '',
        `_Only the newest ${range.length} commits are listed: the range is longer than that._`,
      );
    }
    return `${lines.join('\n')}\n`;
  }
}
