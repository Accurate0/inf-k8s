import assert from 'node:assert/strict';
import { test } from 'node:test';
import { environmentOf, parseImages, releaseArgs } from './images.ts';
import { RELEASE_TAG } from '../render/flux-objects.ts';
import { releaseTag } from '../repo/release-tag.ts';

const WEB = `
images:
  - image: registry.anurag.sh/containers/maccas-web
    context: web
    args: {BINARY_NAME: web}
    secretArgs: [API_SECRET]
    secrets: {node_auth_token: NODE_AUTH_TOKEN}
`;

test('parses the images file', () => {
  const [web] = parseImages(WEB);
  assert.equal(web!.context, 'web');
  assert.deepEqual(environmentOf(web!), ['API_SECRET', 'NODE_AUTH_TOKEN']);
});

test('rejects images outside the containers project and duplicates', () => {
  assert.throws(() => parseImages('images: [{image: ghcr.io/foo/bar, context: .}]'), /pattern/);
  assert.throws(
    () =>
      parseImages(`images:
  - {image: registry.anurag.sh/containers/a, context: .}
  - {image: registry.anurag.sh/containers/a, context: web}`),
    /listed twice/,
  );
});

test('release builds push the sha, latest and the release tag flux deploys in one build', () => {
  const [web] = parseImages(WEB);
  const release = releaseTag(12, 'abcdef1');
  assert.match(release, new RegExp(RELEASE_TAG.replace('(?P<', '(?<')));

  const args = releaseArgs(web!, { sha: 'abcdef1234', release }, 1700000000, 'linux/amd64');
  const image = 'registry.anurag.sh/containers/maccas-web';

  assert.ok(args.includes('web/Dockerfile'));
  for (const tag of ['abcdef1234', 'latest', release]) {
    assert.ok(args.includes(`${image}:${tag}`));
  }
  assert.ok(args.includes('net.inf-k8s.commit-sha=abcdef1234'));
  assert.ok(args.includes('net.inf-k8s.committed-at=1700000000'));
  assert.ok(args.includes('BINARY_NAME=web'));
  assert.equal(args[args.indexOf('API_SECRET') - 1], '--build-arg');
  assert.ok(args.includes('id=node_auth_token,env=NODE_AUTH_TOKEN'));
  assert.ok(args.includes(`type=registry,ref=${image}:buildcache,mode=max`));
  assert.deepEqual(args.slice(-2), ['--push', 'web']);
});
