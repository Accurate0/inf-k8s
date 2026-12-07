import { capture, fs, run } from '@ortzi/host';
import { type Kube, UsageError } from '@ortzi/kit';
import { latestReleases, withReleases } from '../cluster/release';
import type { App } from '../core/types';
import { imageValuesPath } from '../render/render';
import { parse } from 'yaml';
import { publishArtifact, publishCluster } from '../render/hydrate';
import { appPath, CLUSTER_ROOT } from '../render/flux-objects';
import { planApp } from '../render/plan';
import { APPS_BUNDLE, discover, VERSIONS, worldOf } from '../repo/discover';

// pin each named app to the newest release flux resolves, committed like flux's own image updates
function deploy(kube: Kube, apps: App[]): boolean {
  let committed = false;
  for (const app of apps) {
    const releases = latestReleases(kube, app);
    if (!releases.length) {
      continue;
    }

    const path = imageValuesPath(app);
    const current = fs.readText(path);
    const next = withReleases(current, releases);
    for (const { image, tag } of releases) {
      console.log(`${app.name}: ${image}:${tag}`);
    }
    if (next === current) {
      continue;
    }

    fs.write(path, next);
    run('git', ['add', '--', path]);
    run('git', ['commit', '-m', `deploy ${app.name}`, '--', path]);
    committed = true;
  }
  return committed;
}

export function publish(names: string[], kube: () => Kube): number {
  const versions = parse(fs.readText(VERSIONS)).charts;
  const apps = discover();
  const world = worldOf(apps.map(({ app }) => app));

  const unknown = names.filter(
    (name) => !apps.some(({ app }) => app.name === name && app.artifact),
  );
  if (unknown.length) {
    throw new UsageError(`no app with an artifact named ${unknown.join(', ')}`);
  }

  const dirs = [
    ...apps.map(({ app, target }) => `${target.location}/${app.name}`),
    APPS_BUNDLE,
    CLUSTER_ROOT,
  ];
  if (capture('git', ['status', '--porcelain', '--', ...dirs]).trim()) {
    console.error(`uncommitted changes in ${dirs.join(', ')}; commit before publishing`);
    return 1;
  }

  const named = apps.filter(({ app }) => names.includes(app.name)).map(({ app }) => app);
  if (named.length && deploy(kube(), named)) {
    run('git', ['push', 'origin', 'HEAD:main']);
  }

  const revision = capture('git', ['rev-parse', 'HEAD']).trim();
  for (const { app, target } of apps) {
    if (app.artifact && (!names.length || names.includes(app.name))) {
      publishArtifact(planApp(app, versions, target, world), revision);
    }
  }

  const { artifact, bootstrap } = parse(fs.readText(APPS_BUNDLE)) as {
    artifact: { repo: string; tag: string };
    bootstrap: string[];
  };
  const missing = bootstrap.filter((name) => !apps.some(({ app }) => app.name === name));
  if (missing.length) {
    throw new Error(`${APPS_BUNDLE}: bootstrap names unknown apps ${missing.join(', ')}`);
  }

  publishCluster(
    {
      ...artifact,
      root: CLUSTER_ROOT,
      apps: apps
        .filter(({ app }) => !bootstrap.includes(app.name))
        .map(({ app, target }) => {
          const plan = planApp(app, versions, target, world);
          return {
            name: app.name,
            path: appPath(plan),
            revision: capture('git', [
              'log',
              '-1',
              '--format=%H',
              '--',
              plan.directory,
              `${CLUSTER_ROOT}/${appPath(plan)}`,
            ]).trim(),
          };
        }),
    },
    revision,
  );

  return 0;
}
