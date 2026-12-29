import { sql } from 'drizzle-orm';
import { MemoryBus } from '../src/bus.ts';
import { connect, migrate } from '../src/db.ts';
import { Store } from '../src/store.ts';

export const skip = process.env.DATABASE_URL ? false : 'DATABASE_URL is not set';

export async function fresh() {
  const { db, pool } = connect(process.env.DATABASE_URL!);
  await migrate(pool);

  const bus = new MemoryBus();
  const store = new Store(db, bus);
  const reset = async () => {
    await db.execute(
      sql`truncate tasks_events, tasks_links, tasks_dependencies, tasks_assignees, tasks_tasks, tasks_boards cascade`,
    );
    await store.createBoard('k8s', 'Cluster');
  };

  return { db, pool, bus, store, reset, close: () => pool.end() };
}
