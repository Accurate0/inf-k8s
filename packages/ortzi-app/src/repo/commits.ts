import { type App, appDatabases } from '../render/render.ts';
import { databasePath } from '../components/database/database.ts';
import { TERRAFORM_APPS } from '../ci/terraform.ts';
import { appNamespace } from '../core/app.ts';
import { fluxDir } from '../render/flux-objects.ts';

const INDEX = `${TERRAFORM_APPS}/_index.tf.json`;

export interface PlannedCommit {
  message: string;
  paths: string[];
}

function owner(
  path: string,
  databases: Map<string, string>,
  fluxDirs: [string, string][],
): string | undefined {
  if (path === INDEX) {
    return undefined;
  }

  const database = databases.get(path);
  if (database) {
    return database;
  }

  const flux = fluxDirs.find(([dir]) => path.startsWith(`${dir}/`));
  if (flux) {
    return flux[1];
  }

  const match =
    path.match(/^(?:projects|platform-services)\/([^/]+)\//) ??
    path.match(/^\.(?:github|forgejo)\/workflows\/app-(.+)\.yaml$/) ??
    path.match(new RegExp(`^${TERRAFORM_APPS}/(.+)\\.tf\\.json$`));
  return match?.[1];
}

export function planCommits(paths: string[], apps: App[]): PlannedCommit[] {
  const fluxDirs = apps
    .map((app): [string, string] => [
      fluxDir({ name: app.name, namespace: appNamespace(app) }),
      app.name,
    ])
    .sort(([a], [b]) => b.length - a.length);

  const databases = new Map(
    apps.flatMap((app) =>
      Object.keys(appDatabases(app)).map((database) => [databasePath(database), app.name] as const),
    ),
  );

  const owned = new Map<string, string[]>();
  const shared: string[] = [];
  for (const path of paths) {
    const name = owner(path, databases, fluxDirs);
    if (name) {
      owned.set(name, [...(owned.get(name) ?? []), path]);
    } else {
      shared.push(path);
    }
  }

  const commits = [...owned.keys()].sort().map((name) => ({
    message: `chore(render): update ${name}`,
    paths: owned.get(name) as string[],
  }));

  if (shared.length) {
    commits.push({
      message: 'chore(render): update shared generated files',
      paths: shared,
    });
  }
  return commits;
}
