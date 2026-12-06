import { capture, fs } from '@ortzi/host';
import { UsageError } from '@ortzi/kit';
import { parse } from 'yaml';
import { publishArtifact, publishCluster } from '../render/hydrate';
import { appPath, CLUSTER_ROOT } from '../render/flux-objects';
import { planApp } from '../render/plan';
import { discover, VERSIONS, worldOf } from '../repo/discover';

const APPS_BUNDLE = 'platform/apps.yaml';

export function publish(names: string[]): number {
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
