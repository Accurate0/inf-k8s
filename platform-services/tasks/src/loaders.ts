import DataLoader from 'dataloader';
import type { Caller, Filter, Store, TaskPage } from './store.ts';

export interface ListKey {
  filter: Filter;
  first: number;
}

export function taskLists(store: Store, caller: Caller): DataLoader<ListKey, TaskPage> {
  return new DataLoader<ListKey, TaskPage>(
    async (keys) => {
      const pages: (TaskPage | Error)[] = new Array(keys.length);
      const groups = Map.groupBy(keys.keys(), (index) => {
        const { filter, first } = keys[index]!;
        const { status: _, ...rest } = filter;
        return JSON.stringify([first, Object.entries(rest).sort(([a], [b]) => (a < b ? -1 : 1))]);
      });

      await Promise.all(
        [...groups.values()].map(async (indexes) => {
          const { filter, first } = keys[indexes[0]!]!;
          const { status: _, ...rest } = filter;
          const statuses = [...new Set(indexes.flatMap((index) => keys[index]!.filter.status!))];
          try {
            const found = await store.listByStatus(rest, statuses, caller, first);
            for (const index of indexes) {
              pages[index] = found.get(keys[index]!.filter.status![0]!)!;
            }
          } catch (error) {
            for (const index of indexes) {
              pages[index] = error as Error;
            }
          }
        }),
      );
      return pages;
    },
    { cache: false },
  );
}
