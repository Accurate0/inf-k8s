import { inArray } from 'drizzle-orm';
import type { Db } from '../db.ts';
import { forgejoTarget } from '../links.ts';
import type { Store, TaskView } from '../store.ts';
import { automationState } from '../tables.ts';
import type { Ancestry } from './forgejo.ts';
import type { Head } from './sources.ts';

export type LiveState = 'live' | 'pending' | 'none';

export interface Commit {
  repository: string;
  sha: string;
}

export interface Liveness {
  state: LiveState;
  commits: Commit[];
  heads: Map<string, Head[]>;
}

export async function workCommits(store: Store, taskId: string): Promise<Commit[]> {
  return (await store.links(taskId)).flatMap((link) => {
    if (link.role !== 'work') {
      return [];
    }
    const target = forgejoTarget(link);
    return target?.kind === 'commit' ? [{ repository: target.repo, sha: target.value }] : [];
  });
}

async function deployed(
  ancestry: Ancestry,
  app: string,
  heads: Head[],
  commit: Commit,
): Promise<boolean> {
  const contains = (head: Head) => ancestry.contains(commit.repository, head.sha, commit.sha);
  const images = heads.filter((head) => head.image);
  const revisions = heads.filter((head) => !head.image);

  if (!revisions.length) {
    for (const image of images) {
      if (await contains(image)) {
        return true;
      }
    }
    return false;
  }

  for (const revision of revisions) {
    if (!(await contains(revision))) {
      return false;
    }
  }

  for (const image of images) {
    if (!(await contains(image))) {
      return !(await ancestry.rebuilds(commit.repository, revisions[0]!.sha, app, commit.sha));
    }
  }
  return true;
}

export async function liveness(
  db: Db,
  store: Store,
  ancestry: Ancestry,
  view: TaskView,
): Promise<Liveness> {
  const heads = new Map<string, Head[]>();
  const commits = await workCommits(store, view.id);
  if (!commits.length || !view.applications.length) {
    return { state: 'none', commits, heads };
  }

  const states = await db
    .select()
    .from(automationState)
    .where(
      inArray(
        automationState.key,
        view.applications.map((name) => `app:${name}`),
      ),
    );
  for (const state of states) {
    heads.set(state.key.slice(4), state.value as Head[]);
  }
  if (states.length < view.applications.length) {
    return { state: 'pending', commits, heads };
  }

  for (const commit of commits) {
    let covered = false;
    for (const [app, appHeads] of heads) {
      const own = appHeads.filter((entry) => entry.repository === commit.repository);
      if (!own.length) {
        continue;
      }
      if (!(await deployed(ancestry, app, own, commit))) {
        return { state: 'pending', commits, heads };
      }
      covered = true;
    }

    if (!covered) {
      return { state: 'pending', commits, heads };
    }
  }

  return { state: 'live', commits, heads };
}
