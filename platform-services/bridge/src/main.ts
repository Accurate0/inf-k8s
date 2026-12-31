import { Authenticator, parseConfig } from './auth.ts';
import { DeployNotifier, schemaAppNames, schemaApps } from './deploys.ts';
import { Forgejo } from './forgejo.ts';
import { Kubernetes, watched } from './kubernetes.ts';
import { Logs } from './logs.ts';
import { Prometheus } from './prometheus.ts';
import { Proxmox, ProxmoxBackupServer } from './proxmox.ts';
import { resolvers } from './resolvers.ts';
import { executableSchema } from './schema.ts';
import { server } from './server.ts';
import { startTracing } from './tracing.ts';

const env = (name: string, fallback?: string) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`${name} is not set`);
  }
  return value;
};

const stopTracing = startTracing(process.env.OTEL_TRACING_URL);

const kubernetes = new Kubernetes();
await kubernetes.watch(watched);

// proxmox is optional, but never reached without its own ca
const proxmox = process.env.PROXMOX_URL
  ? new Proxmox(env('PROXMOX_URL'), {
      tokenId: env('PROXMOX_TOKEN_ID'),
      tokenSecret: env('PROXMOX_TOKEN_SECRET'),
      publicUrl: env('PROXMOX_PUBLIC_URL'),
      ca: env('PROXMOX_CA'),
      servername: process.env.PROXMOX_SERVERNAME,
    })
  : undefined;

const backups = process.env.PBS_URL
  ? new ProxmoxBackupServer(env('PBS_URL'), {
      tokenId: env('PBS_TOKEN_ID'),
      tokenSecret: env('PBS_TOKEN_SECRET'),
      datastores: env('PBS_DATASTORES').split(','),
      ca: env('PBS_CA'),
      servername: process.env.PBS_SERVERNAME,
    })
  : undefined;

const schema = executableSchema(
  resolvers({
    kubernetes,
    forgejo: new Forgejo(
      env('FORGEJO_URL'),
      env('FORGEJO_TOKEN'),
      env('FORGEJO_PUBLIC_URL', 'https://git.anurag.sh'),
    ),
    prometheus: new Prometheus(env('PROMETHEUS_URL')),
    logs: new Logs(env('LOGS_URL')),
    proxmox,
    backups,
    buildRepository: env('BUILD_REPOSITORY', 'anurag/k8s'),
  }),
);
const deploys =
  process.env.TASKS_HOOK_URL && process.env.TASKS_HOOK_TOKEN
    ? new DeployNotifier({
        url: process.env.TASKS_HOOK_URL,
        token: process.env.TASKS_HOOK_TOKEN,
        buildRepository: env('BUILD_REPOSITORY', 'anurag/k8s'),
        apps: schemaApps(schema),
        names: schemaAppNames(schema),
        changes: kubernetes.changes,
      })
    : undefined;

const auth = new Authenticator(parseConfig(process.env.SUBGRAPH_AUTH));
const port = Number(env('PORT', '4000'));

const app = server(schema, auth);
await app.listen({ port, host: '0.0.0.0' });
console.log(`listening on :${port}`);
deploys?.start();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    deploys?.stop();
    kubernetes.stop();
    void app
      .close()
      .then(stopTracing)
      .finally(() => process.exit(0));
  });
}
