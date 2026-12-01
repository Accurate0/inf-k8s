import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectCalls, collected, connections, redactedPath, tracedFetch } from '../src/tracing.ts';

test('paths without a template hide ids, opaque tokens and queries', () => {
  assert.equal(
    redactedPath(new URL('https://git/api/v1/repos/anurag/k8s/actions/runs/3705/jobs')),
    '/api/v1/repos/anurag/k8s/actions/runs/{id}/jobs',
  );
  assert.equal(
    redactedPath(new URL('https://git/api/v1/repos/anurag/k8s/git/commits/dc816721ab08025a834c')),
    '/api/v1/repos/anurag/k8s/git/commits/{redacted}',
  );
  assert.equal(
    redactedPath(new URL('https://idm/oauth2/openid/graph/userinfo?x=1')),
    '/oauth2/openid/graph/userinfo?{redacted}',
  );
});

test('calls group per connection by count, span and failures, in start order', () => {
  assert.deepEqual(
    connections([
      { connection: 'forgejo', start: 5, end: 40.04, failed: false },
      { connection: 'kubernetes', start: 2, end: 3, failed: false },
      { connection: 'forgejo', start: 10, end: 20, failed: true },
      { connection: 'forgejo', start: 1, end: 1, failed: false, cached: true },
      { connection: 'prometheus', start: 7, end: 7, failed: false, cached: true },
    ]),
    [
      { name: 'forgejo', calls: 2, cached: 1, startMs: 5, durationMs: 35, errors: 1 },
      { name: 'kubernetes', calls: 1, cached: 0, startMs: 2, durationMs: 1, errors: 0 },
      { name: 'prometheus', calls: 0, cached: 1, startMs: 7, durationMs: 0, errors: 0 },
    ],
  );
});

test('only calls made inside a collection are recorded', async () => {
  const ok = tracedFetch('git', (async () => new Response('{}')) as typeof fetch);
  const down = tracedFetch('kube', (async () => {
    throw new Error('refused');
  }) as typeof fetch);

  await ok('https://git/outside');
  const found = await collectCalls(async () => {
    await ok('https://git/a');
    await ok('https://git/b');
    await assert.rejects(down('https://kube/c'));
    return collected();
  });

  assert.deepEqual(
    found.map(({ name, calls, errors }) => ({ name, calls, errors })),
    [
      { name: 'git', calls: 2, errors: 0 },
      { name: 'kube', calls: 1, errors: 1 },
    ],
  );
  assert.deepEqual(collected(), []);
});
