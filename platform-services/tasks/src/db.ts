import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate as runMigrations } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import * as tables from './tables.ts';

export type Db = NodePgDatabase<typeof tables>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const MIGRATIONS = new URL('../migrations', import.meta.url).pathname;
const LOCK = 7_348_211;

export function connect(url: string): { db: Db; pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  pool.on('error', (error) => console.error(`postgres: ${error.message}`));
  return { db: drizzle(pool, { schema: tables }), pool };
}

// replicas starting together take turns; the pooler runs in session mode, so the lock holds
export async function migrate(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [LOCK]);
    await runMigrations(drizzle(client), {
      migrationsFolder: MIGRATIONS,
      migrationsTable: 'tasks_migrations',
      migrationsSchema: 'public',
    });
  } finally {
    await client.query('select pg_advisory_unlock($1)', [LOCK]).catch(() => {});
    client.release();
  }
}
