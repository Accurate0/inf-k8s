import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validate } from '../render/render.ts';
import { RELEASE_TAG } from '../render/flux-objects.ts';
import { releaseTag } from '../repo/release-tag.ts';
import { buildSecretEnv, releaseArgs } from './builds.ts';

const WEB = 'registry.anurag.sh/containers/maccas-web';

const external = (builds: unknown[], extra: Record<string, unknown> = {}) => ({
  name: 'maccas-api',
  repository: 'https://github.com/Accurate0/maccas-api',
  network: { ingress: [] },
  resources: [{ name: 'npm', type: 'secret', secretName: 'maccas-npm-secrets' }],
  workloads: [{ name: 'web', image: WEB }],
  ci: { secrets: { repos: ['anurag/maccas-api'], resources: ['npm'] } },
  builds,
  ...extra,
});

const web = {
  image: WEB,
  context: 'web',
  args: { BINARY_NAME: 'web' },
  secrets: { node_auth_token: { secret: 'npm', key: 'NPM_TOKEN' } },
};

test('an app with a repository builds images from it with granted secrets', () => {
  validate(external([web]), 'x');

  assert.throws(() => validate(external([{ ...web, context: undefined }]), 'x'), /needs a context/);
  assert.throws(
    () => validate(external([{ ...web, ci: 'forgejo' }]), 'x'),
    /ci is for apps in this repo/,
  );
  assert.throws(
    () =>
      validate(
        external([web], {
          resources: [
            ...external([]).resources,
            { name: 'other', type: 'secret', secretName: 'other' },
          ],
          ci: { secrets: { repos: ['anurag/maccas-api'], resources: ['other'] } },
        }),
        'x',
      ),
    /npm is not in ci.secrets.resources/,
  );
  assert.throws(() => validate(external([web, web]), 'x'), /listed twice/);
  assert.throws(
    () => validate(external([{ ...web, image: 'registry.anurag.sh/containers/x' }]), 'x'),
    /not used by any workload/,
  );
});

test('an app in this repo builds one image from its ci workflow, without secrets', () => {
  const app = (builds: unknown[]) => ({
    name: 'foo',
    network: { ingress: [] },
    workloads: [{ name: 'foo', image: 'i' }],
    builds,
  });
  validate(app([{ image: 'i', ci: 'forgejo' }]), 'x');

  assert.throws(() => validate(app([{ image: 'i' }]), 'x'), /needs ci/);
  assert.throws(
    () => validate(app([{ image: 'i', ci: 'forgejo', secrets: web.secrets }]), 'x'),
    /secrets are only read by/,
  );
});

test('release builds push the sha, latest and the release tag flux deploys in one build', () => {
  const release = releaseTag(12, 'abcdef1');
  assert.match(release, new RegExp(RELEASE_TAG.replace('(?P<', '(?<')));

  const args = releaseArgs(web, { sha: 'abcdef1234', release }, 1700000000, 'linux/amd64');

  assert.ok(args.includes('web/Dockerfile'));
  for (const tag of ['abcdef1234', 'latest', release]) {
    assert.ok(args.includes(`${WEB}:${tag}`));
  }
  assert.ok(args.includes('net.inf-k8s.commit-sha=abcdef1234'));
  assert.ok(args.includes('net.inf-k8s.committed-at=1700000000'));
  assert.ok(args.includes('BINARY_NAME=web'));
  assert.ok(args.includes(`id=node_auth_token,env=${buildSecretEnv('node_auth_token')}`));
  assert.ok(!args.some((arg) => arg.includes('NPM_TOKEN')));
  assert.ok(args.includes(`type=registry,ref=${WEB}:buildcache,mode=max`));
  assert.deepEqual(args.slice(-2), ['--push', 'web']);
});
