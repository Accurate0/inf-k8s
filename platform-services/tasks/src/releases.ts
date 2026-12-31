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

const headsKey = (heads: ReleaseHead[]) =>
  heads
    .map((head) => `${head.repository.toLowerCase()}@${head.sha.toLowerCase()}`)
    .sort()
    .join(',');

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

  async record(app: string, heads: Head[]): Promise<IncomingEvent | undefined> {
    if (!heads.length) {
      return undefined;
    }

    const [state] = await this.#db
      .select({ value: automationState.value })
      .from(automationState)
      .where(eq(automationState.key, `app:${app}`));
    const previous = Array.isArray(state?.value) ? (state.value as Head[]) : null;
    const key = headsKey(heads);
    if (previous && headsKey(previous) === key) {
      return undefined;
    }

    const [known] = await this.#db
      .select({ id: releases.id })
      .from(releases)
      .where(and(eq(releases.app, app), eq(releases.headsKey, key)));
    if (known) {
      return undefined;
    }

    const range: RangeEntry[] = [];
    let truncated = false;
    for (const head of heads) {
      const before = previous?.find(
        (entry) => entry.repository.toLowerCase() === head.repository.toLowerCase(),
      );
      if (!before || sameSha(before.sha, head.sha)) {
        continue;
      }

      const listed = await this.#ancestry.commits(head.repository, before.sha, head.sha);
      truncated ||= listed.truncated;
      range.push(...listed.commits.map((commit) => ({ ...commit, repository: head.repository })));
    }

    const shipped = await this.#shipped(app, heads, range);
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
          heads: heads.map((head) => ({ repository: head.repository, sha: head.sha })),
          previousHeads: previous,
          headsKey: key,
          truncated,
          createdAt: at,
        })
        .onConflictDoNothing({ target: [releases.app, releases.headsKey] })
        .returning();
      if (!release) {
        return undefined;
      }

      if (shipped.length) {
        await tx
          .insert(releaseTasks)
          .values(shipped.map((entry) => ({ releaseId: release.id, taskId: entry.id })))
          .onConflictDoNothing();
      }

      const seen = new Set<string>();
      const rows = range.flatMap((commit, position) => {
        const id = `${commit.repository}@${commit.sha}`;
        if (seen.has(id)) {
          return [];
        }
        seen.add(id);
        return [
          {
            releaseId: release.id,
            position,
            repository: commit.repository,
            sha: commit.sha,
            title: commit.title,
            author: commit.author,
            committedAt:
              commit.date && !Number.isNaN(Date.parse(commit.date)) ? new Date(commit.date) : null,
          },
        ];
      });
      if (rows.length) {
        await tx.insert(releaseCommits).values(rows).onConflictDoNothing();
      }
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
          heads: heads.map((head) => `${head.repository}@${head.sha.slice(0, 8)}`),
          commits: range.length,
        },
      },
    };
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

  async #shipped(app: string, heads: Head[], range: RangeEntry[]): Promise<Shipped[]> {
    const shas = new Map<string, string[]>();
    for (const entry of [...heads, ...range]) {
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
            'Release notes, written once for every deploy of a Flux app: the heads it runs, the tasks that shipped and the commits since the deploy before.',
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
    const lines = [
      `Deployed ${at.toISOString().slice(0, 10)} at ${at.toISOString().slice(11, 16)} UTC · [${release.app} in the console](${this.#console}/apps/${release.app})`,
      '',
      '## Heads',
      '',
    ];

    for (const head of release.heads) {
      const before = release.previousHeads?.find(
        (entry) => entry.repository.toLowerCase() === head.repository.toLowerCase(),
      );
      const now = this.#link(
        head.repository,
        head.sha,
        `${head.repository}@${head.sha.slice(0, 8)}`,
      );
      const from = !before
        ? ' (first deploy)'
        : sameSha(before.sha, head.sha)
          ? ' (unchanged)'
          : ` (from ${this.#link(before.repository, before.sha, before.sha.slice(0, 8))})`;
      lines.push(`- ${now}${from}`);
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
    if (!range.length) {
      lines.push(
        release.previousHeads
          ? 'No new commits.'
          : 'The first deploy recorded for this app, so there is no range to list.',
      );
    }

    const repositories = [...new Set(range.map((commit) => commit.repository))];
    for (const repository of repositories) {
      if (repositories.length > 1) {
        lines.push(`### ${repository}`, '');
      }
      for (const commit of range.filter((entry) => entry.repository === repository)) {
        const author = commit.author ? ` · ${oneLine(commit.author)}` : '';
        lines.push(
          `- ${this.#link(repository, commit.sha, commit.sha.slice(0, 8))} ${oneLine(commit.title)}${author}`,
        );
      }
      lines.push('');
    }
    if (lines.at(-1) === '') {
      lines.pop();
    }

    if (release.truncated) {
      lines.push(
        '',
        '_Some commits are left out: a range was longer than Forgejo lists or could not be compared._',
      );
    }
    return `${lines.join('\n')}\n`;
  }
}
