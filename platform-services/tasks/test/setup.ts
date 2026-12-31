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
      sql`truncate tasks_automation_runs, tasks_automation_events, tasks_automation_state, tasks_automations, tasks_events, tasks_links, tasks_dependencies, tasks_assignees, tasks_users, tasks_tasks, tasks_boards, tasks_applications cascade`,
    );
    await store.syncApplications(['tasks', 'console', 'registry', 'graph']);
    await store.createBoard('k8s', 'Cluster');
    await db.execute(
      sql`insert into tasks_users (kind, name, created_by) values ('user', 'anurag', 'test'), ('user', 'sam', 'test'), ('agent', 'claude-code', 'test')`,
    );
  };

  return { db, pool, bus, store, reset, close: () => pool.end() };
}
