import type { PageStore, PageView } from './pages/store.ts';
import type { SimilarHit, Store, TaskView } from './store.ts';
import type { Comment } from './tables.ts';

export const MAX_PARENT_BODY = 4_000;
export const MAX_PAGE_BODIES = 40_000;
export const MAX_BRIEF_COMMENTS = 20;
const MAX_FINISHED = 5;

export interface BriefApplication {
  name: string;
  deleted: boolean;
  page: PageView | undefined;
  pageBody: string | null;
}

export interface Brief {
  parentBody: string | null;
  comments: Comment[];
  applications: BriefApplication[];
  finished: SimilarHit[];
  notes: string[];
}

export function cut(text: string, limit: number): string {
  if (text.length <= limit) {
    return text;
  }

  const head = text.slice(0, limit).replace(/[\ud800-\udbff]$/, '');
  const line = head.lastIndexOf('\n');
  return line > limit / 2 ? head.slice(0, line) : head;
}

export function shares(lengths: number[], budget: number): number[] {
  const granted = lengths.map(() => 0);
  const order = lengths.map((_, index) => index).sort((a, b) => lengths[a]! - lengths[b]!);

  let left = budget;
  order.forEach((index, position) => {
    const share = Math.floor(left / (order.length - position));
    granted[index] = Math.min(lengths[index]!, share);
    left -= granted[index]!;
  });
  return granted;
}

export async function briefOf(store: Store, pages: PageStore, view: TaskView): Promise<Brief> {
  const [parent, comments, deleted, documents, related] = await Promise.all([
    view.parentId ? store.taskById(view.parentId) : undefined,
    store.comments(view.id),
    store.deletedApplications(view.applications),
    Promise.all(view.applications.map((app) => pages.componentPage(view.boardId, app))),
    store.relatedIds(view.id),
  ]);
  const finished = await store.similar(
    view.boardKey,
    view.title,
    view.body,
    [view.id, ...related],
    MAX_FINISHED,
    true,
  );

  const notes: string[] = [];

  const parentBody = parent ? cut(parent.body, MAX_PARENT_BODY) : null;
  if (parent && parentBody!.length < parent.body.length) {
    const ref = `${parent.boardKey}-${parent.number}`;
    notes.push(
      `The description of parent ${ref} is cut at ${parentBody!.length} of ${parent.body.length} characters; read it with tasks_get.`,
    );
  }

  const omitted = comments.length - MAX_BRIEF_COMMENTS;
  if (omitted > 0) {
    notes.push(
      `${omitted} earlier comments are left out; read them with tasks_get on ${view.boardKey}-${view.number}.`,
    );
  }

  const unique = new Map(documents.flatMap((page) => (page ? [[page.id, page] as const] : [])));
  const found = [...unique.values()];
  const limits = shares(
    found.map((page) => page.body.length),
    MAX_PAGE_BODIES,
  );
  const bodies = new Map(found.map((page, index) => [page.id, cut(page.body, limits[index]!)]));
  for (const page of found) {
    const body = bodies.get(page.id)!;
    if (body.length < page.body.length) {
      notes.push(
        `Page ${page.spaceKey}/${page.slug} is cut at ${body.length} of ${page.body.length} characters; read it with pages_get.`,
      );
    }
  }

  const shown = new Map<string, string>();
  const applications = view.applications.map((name, index): BriefApplication => {
    const page = documents[index];
    const entry = { name, deleted: deleted.has(name), page };
    if (!page) {
      notes.push(`No component page found for ${name}; try pages_search.`);
      return { ...entry, pageBody: null };
    }

    const first = shown.get(page.id);
    if (first) {
      notes.push(`${name} is documented on the same page as ${first}, where its text is.`);
      return { ...entry, pageBody: null };
    }

    shown.set(page.id, name);
    return { ...entry, pageBody: bodies.get(page.id)! };
  });

  return {
    parentBody,
    comments: comments.slice(-MAX_BRIEF_COMMENTS),
    applications,
    finished,
    notes,
  };
}
