import { capture, dockerLogin, httpSend, run, signImage } from '@ortzi/host';
import { UsageError } from '@ortzi/kit';
import { parse } from 'yaml';
import type { App, Build } from '../core/types';
import { buildSecretEnv, imageName, releaseArgs } from '../ci/builds';
import { openbaoPath } from '../ci/ci';
import { validate } from '../render/render';
import { LOCATIONS } from '../repo/discover';
import { currentReleaseTag } from './version';

// the api skips the bot check that /raw/branch/ serves to non-browsers
const K8S_RAW = 'https://git.anurag.sh/api/v1/repos/anurag/k8s/raw';
const RELEASE_BRANCH = 'main';

const repoName = (url: string) =>
  url
    .trim()
    .replace(/\.git$/, '')
    .split(/[/:]/)
    .pop()!;

function fetchApp(name: string): App {
  for (const location of LOCATIONS) {
    const url = `${K8S_RAW}/${location}/${name}/app.yaml?ref=main`;
    const response = httpSend({ url, timeoutMs: 10000 });
    if (response.status === 200) {
      if (response.body.trimStart().startsWith('<')) {
        throw new Error(`${url}: got an html page instead of app.yaml`);
      }
      return validate(parse(response.body), url);
    }
    if (response.status !== 404) {
      throw new Error(`${url}: ${response.status}`);
    }
  }
  throw new Error(`no app named ${name} on k8s main`);
}

function readSecrets(app: App, builds: Build[]): Record<string, string> {
  const resources = [
    ...new Set(builds.flatMap((build) => Object.values(build.secrets ?? {}).map((s) => s.secret))),
  ];
  const values = new Map(
    resources.map((resource) => [
      resource,
      JSON.parse(
        capture('ortzi', ['secrets', 'env', '--json', openbaoPath(app, resource)], {
          stderr: 'inherit',
        }),
      ) as Record<string, string>,
    ]),
  );

  return Object.fromEntries(
    builds.flatMap((build) =>
      Object.entries(build.secrets ?? {}).map(([id, { secret, key }]) => {
        const value = values.get(secret)?.[key];
        if (value === undefined) {
          throw new Error(`${openbaoPath(app, secret)} has no key ${key}`);
        }
        return [buildSecretEnv(id), value];
      }),
    ),
  );
}

function digestOf(ref: string): string {
  const manifest = JSON.parse(
    capture('docker', ['buildx', 'imagetools', 'inspect', ref, '--format', '{{json .Manifest}}']),
  ) as { digest?: string };
  if (!manifest.digest) {
    throw new Error(`no digest for ${ref}`);
  }
  return manifest.digest;
}

export function publishImages(name: string | undefined, names: string[], platform: string): number {
  if (!name) {
    throw new UsageError('usage: ortzi app publish <app> [image...]');
  }
  const app = fetchApp(name);
  if (!app.repository || !app.builds) {
    throw new UsageError(`${name} has no builds with a repository; its images build in k8s`);
  }

  const origin = capture('git', ['remote', 'get-url', 'origin']);
  if (repoName(origin) !== repoName(app.repository)) {
    console.error(`${name} builds from ${app.repository}, not ${origin.trim()}`);
    return 1;
  }

  const unknown = names.filter((n) => !app.builds!.some((build) => imageName(build.image) === n));
  if (unknown.length) {
    throw new UsageError(
      `${name} builds no image named ${unknown.join(', ')} (has ${app.builds.map((build) => imageName(build.image)).join(', ')})`,
    );
  }
  const builds = names.length
    ? app.builds.filter((build) => names.includes(imageName(build.image)))
    : app.builds;

  const branch = capture('git', ['branch', '--show-current']).trim();
  const merged = run('git', ['merge-base', '--is-ancestor', 'HEAD', `origin/${RELEASE_BRANCH}`], {
    stdout: 'null',
    stderr: 'null',
    check: false,
  }).ok;
  if (branch !== RELEASE_BRANCH && !merged) {
    console.error(`on ${branch || 'a detached HEAD'}; release builds come from ${RELEASE_BRANCH}`);
    return 1;
  }
  if (capture('git', ['status', '--porcelain']).trim()) {
    console.error('uncommitted changes; the release tag names a commit, so commit first');
    return 1;
  }

  const sha = capture('git', ['rev-parse', 'HEAD']).trim();
  const committedAt = Number(capture('git', ['show', '-s', '--format=%ct', sha]).trim());
  const releases = builds.map((build) => currentReleaseTag([build.context as string]));
  const secrets = readSecrets(app, builds);

  dockerLogin(['containers']);

  builds.forEach((build, index) => {
    const release = releases[index]!;
    console.log(`building ${build.image}:${release}`);
    run('docker', releaseArgs(build, { sha, release }, committedAt, platform), { env: secrets });

    const digest = digestOf(`${build.image}:${release}`);
    signImage(`${build.image}@${digest}`);
    console.log(`pushed ${build.image}:${release} (${digest})`);
  });

  return 0;
}
