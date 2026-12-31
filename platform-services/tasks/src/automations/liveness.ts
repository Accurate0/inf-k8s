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

  let checked = 0;
  for (const commit of commits) {
    for (const appHeads of heads.values()) {
      for (const head of appHeads.filter((entry) => entry.repository === commit.repository)) {
        if (!(await ancestry.contains(commit.repository, head.sha, commit.sha))) {
          return { state: 'pending', commits, heads };
        }
        checked += 1;
      }
    }
  }

  return { state: checked ? 'live' : 'pending', commits, heads };
}
