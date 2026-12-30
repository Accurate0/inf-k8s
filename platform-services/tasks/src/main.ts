import { Authenticator, parseConfig } from './auth.ts';
import { RedisBus } from './bus.ts';
import { connect, migrate } from './db.ts';
import { resolvers } from './resolvers.ts';
import { executableSchema } from './schema.ts';
import { server } from './server.ts';
import { Store } from './store.ts';
import { startTracing } from './tracing.ts';

const env = (name: string, fallback?: string) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`${name} is not set`);
  }
  return value;
};

const stopTracing = startTracing(process.env.OTEL_TRACING_URL);

const { db, pool } = connect(env('DATABASE_URL'));
await migrate(pool);

const bus = await RedisBus.connect(env('REDIS_URL'));
const store = new Store(db, bus, env('FORGEJO_URL'));

const schema = executableSchema(resolvers(store, bus));
const auth = new Authenticator(parseConfig(process.env.SUBGRAPH_AUTH));
const port = Number(env('PORT', '4000'));

const app = server(schema, auth, (principal) =>
  principal.kind === 'user' ? store.touchUser(principal.name) : Promise.resolve(),
);
await app.listen({ port, host: '0.0.0.0' });
console.log(`listening on :${port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void app
      .close()
      .then(() => bus.close())
      .then(() => pool.end())
      .then(stopTracing)
      .finally(() => process.exit(0));
  });
}
