import type { App, Build } from '../core/types.ts';
import type { Fail } from '../core/provider.ts';
import { granted } from './ci.ts';
import { workloadImages } from '../components/workload/workload.ts';

export const inRepoBuild = (app: App): Build | undefined =>
  app.repository ? undefined : app.builds?.[0];

export const imageName = (image: string) => image.split('/').pop()!;

export const buildSecretEnv = (id: string) =>
  `ORTZI_BUILD_SECRET_${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;

export const buildRefs = (app: App): Record<string, unknown>[] =>
  (app.builds ?? []).flatMap((build) =>
    Object.values(build.secrets ?? {}).map(({ secret }) => ({ secret })),
  );

export function validateBuilds(app: App, fail: Fail) {
  const builds = app.builds ?? [];

  const images = builds.map((build) => build.image);
  for (const image of images) {
    if (images.indexOf(image) !== images.lastIndexOf(image)) {
      fail(`builds: ${image} is listed twice`);
    }
    if (!workloadImages(app).includes(image)) {
      fail(`builds: ${image} is not used by any workload`);
    }
  }

  if (!app.repository) {
    if (builds.length > 1) {
      fail('builds: an app in this repo builds one image, from its generated ci workflow');
    }
    for (const build of builds) {
      if (!build.ci) {
        fail(`builds.${imageName(build.image)}: needs ci for an app in this repo`);
      }
      if (build.secrets) {
        fail(`builds.${imageName(build.image)}: secrets are only read by \`ortzi app publish\``);
      }
    }
    return;
  }

  const grants = granted(app);
  for (const build of builds) {
    const where = `builds.${imageName(build.image)}`;
    for (const key of ['ci', 'paths', 'test'] as const) {
      if (build[key]) {
        fail(`${where}: ${key} is for apps in this repo; this one builds in ${app.repository}`);
      }
    }
    if (!build.context) {
      fail(`${where}: needs a context in ${app.repository}`);
    }
    for (const [id, { secret }] of Object.entries(build.secrets ?? {})) {
      if (!grants.has(secret)) {
        fail(`${where}.secrets.${id}: ${secret} is not in ci.secrets.resources`);
      }
    }
  }
}

export function releaseArgs(
  build: Build,
  tags: { sha: string; release: string },
  committedAt: number,
  platform: string,
): string[] {
  const context = build.context as string;

  return [
    'buildx',
    'build',
    '--platform',
    platform,
    '--file',
    build.dockerfile ?? `${context}/Dockerfile`,
    ...[tags.sha, 'latest', tags.release].flatMap((tag) => ['--tag', `${build.image}:${tag}`]),
    '--label',
    `net.inf-k8s.commit-sha=${tags.sha}`,
    '--label',
    `net.inf-k8s.committed-at=${committedAt}`,
    ...Object.entries(build.args ?? {}).flatMap(([k, v]) => ['--build-arg', `${k}=${v}`]),
    ...Object.keys(build.secrets ?? {}).flatMap((id) => [
      '--secret',
      `id=${id},env=${buildSecretEnv(id)}`,
    ]),
    '--cache-from',
    `type=registry,ref=${build.image}:buildcache`,
    '--cache-to',
    `type=registry,ref=${build.image}:buildcache,mode=max`,
    '--push',
    context,
  ];
}
