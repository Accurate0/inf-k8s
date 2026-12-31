import type { Store, TaskView } from '../store.ts';

export const refOf = (view: { boardKey: string; number: number }) =>
  `${view.boardKey}-${view.number}`;

export async function snapshot(
  store: Store,
  view: TaskView,
): Promise<Record<string, unknown> & { ref: string }> {
  const parent = view.parentId ? await store.taskById(view.parentId) : undefined;
  return {
    ref: refOf(view),
    board: view.boardKey,
    title: view.title,
    type: view.type.toUpperCase(),
    status: view.status.toUpperCase(),
    priority: view.priority.toUpperCase(),
    labels: view.labels,
    applications: view.applications,
    assignees: view.assignees.map((assignee) => assignee.name),
    parent: parent ? refOf(parent) : '',
  };
}
