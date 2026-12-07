import { fs, run as exec } from '@ortzi/host';
import { UsageError } from '@ortzi/kit';
import { parse } from 'yaml';
import { inRepoBuild } from '../ci/builds';
import {
  type App,
  imageValuesPath,
  legacyImageValuesPath,
  renderImageValues,
  isCurrent,
  HEADER,
  renderAppWorkflow,
  renderWorkflow,
  stamped,
  passthroughWarnings,
  appWorkflowPath,
  appWorkflowPaths,
  workflowPath,
} from '../render/render';
import { renderOutputs } from '../outputs';
import { type ClusterTree, renderFluxIndex } from '../outputs/flux-index';
import { CLUSTER_ROOT } from '../render/flux-objects';
import { planApp } from '../render/plan';
import { generatedFiles } from '../render/files';
import { type RenderedOutput, validateManifests } from '../render/validate';
import { appTerraformPath, renderAppTerraform, TERRAFORM_APPS } from '../ci/terraform';
import { changedScope, parseStatus } from '../repo/changed';
import { planCommits } from '../repo/commits';
import { discover, VERSIONS, worldOf } from '../repo/discover';

export function staleFiles(only?: string, force = false): { path: string; wanted: string }[] {
  const { charts: versions, actions, tools = {} } = parse(fs.readText(VERSIONS));
  const stale = [];
  const apps = discover();
  const world = worldOf(apps.map(({ app }) => app));

  if (only && !apps.some(({ app }) => app.name === only)) {
    throw new Error(`no app named ${only}`);
  }

  for (const { app, target } of apps) {
    if (only && app.name !== only) {
      continue;
    }
    for (const [path, wanted] of renderOutputs(planApp(app, versions, target, world), app)) {
      if (force || !fs.exists(path) || !isCurrent(fs.readText(path), wanted)) {
        stale.push({ path, wanted: stamped(wanted, new Date()) });
      }
    }

    if (inRepoBuild(app)) {
      const workflow = workflowPath(app);
      const rendered = renderWorkflow(app, target, actions);
      if (force || !fs.exists(workflow) || !isCurrent(fs.readText(workflow), rendered)) {
        stale.push({ path: workflow, wanted: stamped(rendered, new Date()) });
      }
    }

    for (const workflow of app.workflows ?? []) {
      const path = appWorkflowPath(app, workflow);
      const rendered = renderAppWorkflow(app, workflow, actions, tools);
      if (force || !fs.exists(path) || !isCurrent(fs.readText(path), rendered)) {
        stale.push({ path, wanted: stamped(rendered, new Date()) });
      }
    }

    if (app.workloads) {
      const values = imageValuesPath(app);
      const current = fs.exists(values) ? fs.readText(values) : undefined;
      const output = renderImageValues(app, current);
      if (force || current !== output) {
        stale.push({ path: values, wanted: output });
      }
    }
  }

  const selected = apps.filter(({ app }) => !only || app.name === only);
  for (const { path, content, stamp } of generatedFiles(world, selected, fs.readText)) {
    const current = fs.exists(path) ? fs.readText(path) : undefined;
    if (stamp) {
      if (force || current === undefined || !isCurrent(current, content)) {
        stale.push({ path, wanted: stamped(content, new Date()) });
      }
    } else if (force || current !== content) {
      stale.push({ path, wanted: content });
    }
  }

  const plans = apps.map(({ app, target }) => planApp(app, versions, target, world));
  // every app renders flux objects, so every app's namespace needs its index, artifact or not
  for (const [path, wanted] of renderFluxIndex(plans, clusterTree())) {
    if (force || !fs.exists(path) || !isCurrent(fs.readText(path), wanted)) {
      stale.push({ path, wanted: stamped(wanted, new Date()) });
    }
  }

  return stale;
}

function clusterTree(): ClusterTree {
  const dirs = (path: string) =>
    fs.exists(path)
      ? fs
          .readDir(path)
          .filter((entry) => entry.dir)
          .map((entry) => entry.name)
      : [];

  const namespaces = dirs(CLUSTER_ROOT);
  const components = namespaces.flatMap((namespace) =>
    dirs(`${CLUSTER_ROOT}/${namespace}`)
      .filter((name) => name !== 'app' && name !== 'config')
      .map((name) => `${namespace}/${name}/ks.yaml`)
      .filter((path) => {
        const file = `${CLUSTER_ROOT}/${path}`;
        return fs.exists(file) && !fs.readText(file).startsWith(HEADER);
      }),
  );
  return { namespaces, components };
}

function staleWorkflows(apps: App[]): string[] {
  const wanted = new Set([
    ...apps.filter((app) => inRepoBuild(app)).map(workflowPath),
    ...apps.flatMap(appWorkflowPaths),
  ]);
  return ['.github/workflows', '.forgejo/workflows'].flatMap((dir) =>
    fs
      .readDir(dir)
      .map((entry) => `${dir}/${entry.name}`)
      .filter(
        (path) =>
          /\/app-[^/]+\.yaml$/.test(path) &&
          !wanted.has(path) &&
          fs.readText(path).startsWith(HEADER),
      ),
  );
}

function staleTerraform(apps: App[]): string[] {
  const wanted = new Set(apps.filter((app) => renderAppTerraform(app)).map(appTerraformPath));
  return fs
    .readDir(TERRAFORM_APPS)
    .map((entry) => `${TERRAFORM_APPS}/${entry.name}`)
    .filter(
      (path) => path.endsWith('.tf.json') && !path.endsWith('/_index.tf.json') && !wanted.has(path),
    );
}

function commitAll(paths: string[], apps: App[]) {
  for (const { message, paths: group } of planCommits(paths, apps)) {
    exec('git', ['add', '-A', '--', ...group]);
    if (exec('git', ['diff', '--cached', '--quiet'], { check: false }).ok) {
      continue;
    }
    exec('git', ['commit', '--quiet', '-m', message]);
    console.log(`committed ${message}`);
  }
}

function changedPaths(generated: Map<string, RenderedOutput>): string[] {
  const status = exec('git', ['status', '--porcelain', '-z', '--no-renames', '-uall'], {
    stdout: 'piped',
  });

  const rerendered = [...generated]
    .filter(([path, { content }]) => !fs.exists(path) || !isCurrent(fs.readText(path), content))
    .map(([path]) => path);
  return [...parseStatus(status.stdout), ...rerendered];
}

// image.values.yaml moved from the app dir to kubernetes/; carry the live tags across once
function migrateImageValues(check: boolean): string[] {
  return discover().flatMap(({ app, target }) => {
    const legacy = legacyImageValuesPath(app, target);
    if (!fs.exists(legacy)) {
      return [];
    }

    const moved = imageValuesPath(app);
    console.log(`${check ? 'stale' : 'moved'} ${legacy} -> ${moved}`);
    if (!check) {
      if (!fs.exists(moved)) {
        fs.mkdir(moved.slice(0, moved.lastIndexOf('/')));
        fs.write(moved, fs.readText(legacy));
      }
      fs.remove(legacy);
    }
    return [legacy, moved];
  });
}

export function render(check: boolean, commit: boolean, changed: boolean, force: boolean): number {
  if (check && commit) {
    throw new UsageError('--check and --commit cannot be used together');
  }
  if (force && check) {
    throw new UsageError('--force and --check cannot be used together');
  }
  if (force && changed) {
    throw new UsageError('--force and --changed cannot be used together');
  }

  const migrated = migrateImageValues(check);

  const versions = parse(fs.readText(VERSIONS)).charts;
  const apps = discover();
  for (const { app } of apps) {
    for (const warning of passthroughWarnings(app)) {
      console.error(`warning: ${warning}`);
    }
  }

  const world = worldOf(apps.map(({ app }) => app));
  const generated = new Map(
    apps.flatMap(({ app, target }) => {
      const plan = planApp(app, versions, target, world);
      return renderOutputs(plan, app).map(([path, content]): [string, RenderedOutput] => [
        path,
        { content, plan },
      ]);
    }),
  );

  const failures = validateManifests(
    generated,
    changed ? changedScope(changedPaths(generated)) : undefined,
  );
  if (failures.length) {
    for (const failure of failures) {
      console.error(failure);
    }
    console.error(`${failures.length} validation failure(s), nothing written`);
    return 1;
  }

  const stale = staleFiles(undefined, force);
  for (const { path, wanted } of stale) {
    console.log(`${check ? 'stale' : 'wrote'} ${path}`);
    if (!check) {
      fs.mkdir(path.slice(0, path.lastIndexOf('/')));
      fs.write(path, wanted);
    }
  }

  const removed = [...staleTerraform(world.apps), ...staleWorkflows(world.apps)];
  for (const path of removed) {
    console.log(`${check ? 'stale' : 'removed'} ${path}`);
    if (!check) {
      fs.remove(path);
    }
  }

  if (!stale.length && !removed.length && !migrated.length) {
    console.log('everything is up to date');
  }
  if (commit) {
    commitAll([...migrated, ...stale.map(({ path }) => path), ...removed], world.apps);
  }

  return check && stale.length + removed.length + migrated.length > 0 ? 1 : 0;
}
