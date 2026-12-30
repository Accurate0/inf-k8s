import { cli, Kube, parseMinutes, UsageError } from '@ortzi/kit';
import { listApps } from './cluster/flux';
import { doctor } from './commands/doctor';
import { diff } from './commands/diff';
import { env } from './commands/env';
import { fmt } from './commands/fmt';
import { graph } from './commands/graph';
import { history } from './commands/history';
import { list } from './commands/list';
import { autosync, heal } from './commands/policy';
import { buildApp } from './commands/build';
import { publish } from './commands/publish';
import { publishImages } from './commands/publish-images';
import { render } from './commands/render';
import { rollback } from './commands/rollback';
import { version } from './commands/version';
import { status } from './commands/status';
import { supergraph, supergraphCheck } from './commands/supergraph';
import { appPaths, discover, inK8sRepo, loadApp, requireApp } from './repo/discover';
import { CLUSTER_PLATFORM } from './ci/docker';

const USAGE = `usage: ortzi app <command> [flags]

definition (run from the root of the k8s repo):
  render                   validate manifests, then write each app's flux manifests under kubernetes/
  diff [app]               show what render would change, exit 1 if anything would
  fmt [file...]            put every app.yaml (or the given files) in canonical key order and style
  list                     list apps and what they declare
  graph [app]              print how apps depend on each other, as mermaid (--format dot for graphviz)
  publish [app...]         pin each named app's release: latest images to the newest release flux
                           resolves (rescanning the registry), commit and push that as deploy <app>,
                           then push the kustomize build of each app with an artifact and manifests
                           to its oci repo (default: all of them) and kubernetes/ as the
                           platform/apps.yaml cluster artifact; unchanged pushes are skipped

app repos (run from the root of the repo an app's repository names):
  publish <app> [image...] on a clean main, build each of the app's builds (default: all of them)
                           from its app.yaml on k8s main for --platform, with secrets read from
                           OpenBao; push it tagged <sha>, latest and the v1.0.<n>-<short sha>
                           release tag flux deploys (<n> counts commits touching its context), and
                           sign it
  version [--path P]...    print v1.0.<commits touching the paths>-<short sha>; paths use workflow
                           on.push.paths syntax (!x excludes), default the whole repo
  supergraph               fetch every subgraph resource's federation sdl and compose the supergraph,
                           public schema and router.yaml into the app declaring the supergraph
  supergraph check <subgraph> --schema F [--documents F] [--mcp F]
                           compose with a candidate sdl (and persisted documents, mcp operations) for one subgraph
                           against the others, fail if it doesn't compose or breaks a document,
                           and list other breaking changes to the public schema

cluster:
  status                   what needs attention (--all lists every app)
  status <app>             one app's state and images
  env <app> [workload]     each env var, where it comes from, and whether its secret key exists
  doctor <app>             check workloads, secrets, volumes, routes, oidc and databases on the cluster
  history <app>            helm release history
  build <app>              build the app's image from its build block for --platform (default
                           linux/amd64), push it tagged with the commit sha (sha-dirty-<time>
                           with uncommitted changes) and sign it
  rollback <app> <tag>     edit the app's images to the given tag on the cluster, suspending
                           the app first
  heal <app> on|off        set flux drift correction; off also holds new git commits
  autosync <app> on|off    suspend the app in flux, or resume it (returns the app to git)

flags:
  --format FMT     graph: mermaid or dot (default mermaid)
  --check          render, supergraph, fmt: write nothing, exit 1 if invalid or out of date
  --commit         render: commit what changed, one commit per app
  --changed        render: only validate what the working tree touches
  --force          render: regenerate every file, even those already up to date
  --context CTX    kube context (default: current)
  --all            status: list every app
  --latest         status: also compare against ghcr's latest tag
  --image IMAGE    rollback: only this image
  --path P         version: count commits touching P (repeatable)
  --platform P     build, publish: target platform (default linux/amd64)
  --schema F       supergraph check: the candidate subgraph sdl
  --documents F    supergraph check: the candidate persisted documents manifest
  --mcp F          supergraph check: the candidate mcp operations
  --yes            apply; writes are a dry run without this
  --wait           rollback, autosync on: follow the change and fail if it doesn't finish
  --timeout MIN    with --wait: minutes to allow for each step (default 5)`;

interface Ctx {
  kube: () => Kube;
}

const DEFAULT_TIMEOUT_MINUTES = 5;

const appNames = (ctx: Ctx, position: number) =>
  position === 0 ? listApps(ctx.kube()).map((app) => app.name) : [];

const appThenOnOff = (ctx: Ctx, position: number) =>
  position === 1 ? ['on', 'off'] : appNames(ctx, position);

function requireOnOff(
  command: string,
  name: string | undefined,
  state: string | undefined,
): { name: string; state: 'on' | 'off' } {
  if (!name || (state !== 'on' && state !== 'off')) {
    throw new UsageError(`usage: ortzi app ${command} <app> on|off`);
  }
  return { name, state };
}

export const run = cli({
  usage: USAGE,
  flags: {
    check: { type: 'boolean' },
    commit: { type: 'boolean' },
    changed: { type: 'boolean' },
    force: { type: 'boolean' },
    format: { type: 'string' },
    context: { type: 'string' },
    all: { type: 'boolean' },
    latest: { type: 'boolean' },
    image: { type: 'string', multiple: true },
    path: { type: 'string', multiple: true },
    platform: { type: 'string', default: CLUSTER_PLATFORM },
    schema: { type: 'string' },
    documents: { type: 'string' },
    mcp: { type: 'string' },
    yes: { type: 'boolean' },
    wait: { type: 'boolean' },
    timeout: { type: 'string' },
  },
  setup: (values): Ctx => {
    let kube: Kube | undefined;
    return { kube: () => (kube ??= Kube.connect(values.context)) };
  },
  commands: {
    render: (_ctx, values) => render(values.check, values.commit, values.changed, values.force),
    diff: (_ctx, _values, rest) => diff(rest[0]),
    fmt: (_ctx, values, rest) => fmt(rest.length ? rest : appPaths(), values.check),
    publish: (ctx, values, rest) =>
      inK8sRepo()
        ? publish(rest, () => ctx.kube())
        : publishImages(rest[0], rest.slice(1), values.platform as string),
    supergraph: (_ctx, values, rest) =>
      rest[0] === 'check'
        ? supergraphCheck(discover(), rest[1], values.schema, values.documents, values.mcp)
        : supergraph(discover(), values.check),
    list: () => list(),
    graph: (_ctx, values, [name]) => graph(name, values.format),
    version: (_ctx, values) => version(values.path),
    status: (ctx, values, [name]) => status(ctx.kube(), name, values.all, values.latest),
    env: (ctx, _, [name, workload]) => {
      const { app, world } = loadApp(name, 'env');
      return env(ctx.kube(), app, world, workload);
    },
    doctor: (ctx, _, [name]) => {
      const { app, world } = loadApp(name, 'doctor');
      return doctor(ctx.kube(), app, world);
    },
    history: (ctx, _, [name]) => history(ctx.kube(), requireApp(name, 'history')),
    build: (_ctx, values, [name]) => {
      const app = requireApp(name, 'build');
      const found = discover().find(({ app: candidate }) => candidate.name === app);
      if (!found) {
        throw new Error(`no app named ${app}`);
      }
      return buildApp(found.app, found.target, { platform: values.platform as string });
    },
    rollback: (ctx, values, [name, tag]) =>
      rollback(ctx.kube(), requireApp(name, 'rollback'), {
        tag,
        image: values.image[0],
        yes: values.yes,
        wait: values.wait,
        timeoutMinutes: parseMinutes(values.timeout, DEFAULT_TIMEOUT_MINUTES),
      }),
    heal: (ctx, values, [app, value]) => {
      const { name, state } = requireOnOff('heal', app, value);
      return heal(ctx.kube(), name, state, values.yes);
    },
    autosync: (ctx, values, [app, value]) => {
      const { name, state } = requireOnOff('autosync', app, value);
      return autosync(ctx.kube(), name, state, values.yes, {
        wait: values.wait,
        timeoutMinutes: parseMinutes(values.timeout, DEFAULT_TIMEOUT_MINUTES),
      });
    },
  },
  completers: {
    graph: appNames,
    status: appNames,
    env: appNames,
    doctor: appNames,
    history: appNames,
    build: appNames,
    rollback: appNames,
    heal: appThenOnOff,
    autosync: appThenOnOff,
  },
});
