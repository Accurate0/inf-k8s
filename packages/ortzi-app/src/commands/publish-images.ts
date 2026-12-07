import { capture, dockerLogin, fs, run, signImage } from '@ortzi/host';
import { UsageError } from '@ortzi/kit';
import {
  environmentOf,
  type Image,
  IMAGES_FILE,
  parseImages,
  releaseArgs,
  shortName,
} from '../ci/images';
import { currentReleaseTag } from './version';

const RELEASE_BRANCH = 'main';

const isSet = (name: string) =>
  run('printenv', [name], { stdout: 'null', stderr: 'null', check: false }).ok;

function digestOf(ref: string): string {
  const manifest = JSON.parse(
    capture('docker', ['buildx', 'imagetools', 'inspect', ref, '--format', '{{json .Manifest}}']),
  ) as { digest?: string };
  if (!manifest.digest) {
    throw new Error(`no digest for ${ref}`);
  }
  return manifest.digest;
}

export function publishImages(names: string[], platform: string): number {
  const all = parseImages(fs.readText(IMAGES_FILE));

  const unknown = names.filter((name) => !all.some(({ image }) => shortName(image) === name));
  if (unknown.length) {
    throw new UsageError(
      `${IMAGES_FILE} has no image named ${unknown.join(', ')} (have ${all.map(({ image }) => shortName(image)).join(', ')})`,
    );
  }
  const images = names.length ? all.filter(({ image }) => names.includes(shortName(image))) : all;

  const branch = capture('git', ['branch', '--show-current']).trim();
  if (branch !== RELEASE_BRANCH) {
    console.error(`on ${branch || 'a detached HEAD'}; release builds come from ${RELEASE_BRANCH}`);
    return 1;
  }
  if (capture('git', ['status', '--porcelain']).trim()) {
    console.error('uncommitted changes; the release tag names a commit, so commit first');
    return 1;
  }

  const missing = [...new Set(images.flatMap(environmentOf))].filter((name) => !isSet(name));
  if (missing.length) {
    console.error(`set ${missing.join(', ')} in the environment; the build reads them`);
    return 1;
  }

  const sha = capture('git', ['rev-parse', 'HEAD']).trim();
  const committedAt = Number(capture('git', ['show', '-s', '--format=%ct', sha]).trim());
  const releases = new Map<Image, string>(
    images.map((image) => [image, currentReleaseTag([image.context])]),
  );

  dockerLogin(['containers']);

  for (const image of images) {
    const release = releases.get(image)!;
    console.log(`building ${image.image}:${release}`);
    run('docker', releaseArgs(image, { sha, release }, committedAt, platform));

    const digest = digestOf(`${image.image}:${release}`);
    signImage(`${image.image}@${digest}`);
    console.log(`pushed ${image.image}:${release} (${digest})`);
  }

  return 0;
}
