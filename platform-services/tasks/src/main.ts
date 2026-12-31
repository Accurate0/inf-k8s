import { Engine } from './automations/engine.ts';
import { ForgejoAncestry } from './automations/forgejo.ts';
import { Guards } from './automations/guards.ts';
import { Automations } from './automations/repo.ts';
import { Authenticator, parseConfig } from './auth.ts';
import { RedisBus } from './bus.ts';
import { connect, migrate } from './db.ts';
import { hooks } from './hooks.ts';
import { S3Storage } from './pages/storage.ts';
import { PageStore } from './pages/store.ts';
import { Releases } from './releases.ts';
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
const storage = new S3Storage({
  endpoint: env('S3_ENDPOINT'),
  region: env('S3_REGION'),
  bucket: env('S3_BUCKET'),
  accessKeyId: env('S3_ACCESS_KEY_ID'),
  secretAccessKey: env('S3_SECRET_ACCESS_KEY'),
});
const pages = new PageStore(db, bus, storage, store);

const forgejo = env('FORGEJO_URL').replace(/\/+$/, '');
const ancestry = new ForgejoAncestry(forgejo, process.env.FORGEJO_TOKEN);
const commitURL = (repository: string, sha: string) => `${forgejo}/${repository}/commit/${sha}`;
const releases = new Releases(db, store, pages, ancestry, { commitURL });
const engine = new Engine(db, pool, store, ancestry, { commitURL, releases });
const guards = new Guards(db, store, ancestry);
store.setGuard(guards);
const automations = new Automations(db, () => guards.invalidate());

const schema = executableSchema(
  resolvers(store, bus, pages, { automations, engine, guards, releases }),
);
const auth = new Authenticator(parseConfig(process.env.SUBGRAPH_AUTH));
const port = Number(env('PORT', '4000'));

const app = server(schema, auth, (principal) =>
  principal.kind === 'user' ? store.touchUser(principal.name) : Promise.resolve(),
);
hooks(
  app,
  {
    alertmanager: process.env.ALERTMANAGER_HOOK_TOKEN,
    bridge: process.env.BRIDGE_HOOK_TOKEN,
    forgejo: process.env.FORGEJO_WEBHOOK_SECRET,
  },
  (events) => engine.ingest(events),
  (names) => store.syncApplications(names),
);
await app.listen({ port, host: '0.0.0.0' });
console.log(`listening on :${port}`);
engine.start();

void pages
  .backfill()
  .then((uploaded) => uploaded && console.log(`stored ${uploaded} page versions`))
  .catch((error: Error) => console.error(`page backfill: ${error.message}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void app
      .close()
      .then(() => engine.stop())
      .then(() => bus.close())
      .then(() => pool.end())
      .then(stopTracing)
      .finally(() => process.exit(0));
  });
}
