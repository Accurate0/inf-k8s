import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forgejoTarget, resolveLink } from '../src/links.ts';

const FORGEJO = 'https://git.anurag.sh';

test('bare refs take the board repo', () => {
  assert.deepEqual(resolveLink('commit', '8a712501', null, 'anurag/k8s', FORGEJO), {
    ref: 'anurag/k8s@8a712501',
    url: 'https://git.anurag.sh/anurag/k8s/commit/8a712501',
  });
  assert.deepEqual(resolveLink('pr', '#12', null, 'anurag/k8s', FORGEJO), {
    ref: 'anurag/k8s#12',
    url: 'https://git.anurag.sh/anurag/k8s/pulls/12',
  });
  assert.deepEqual(resolveLink('run', '5765', null, 'anurag/k8s', FORGEJO), {
    ref: 'anurag/k8s@5765',
    url: 'https://git.anurag.sh/anurag/k8s/actions/runs/5765',
  });
  assert.deepEqual(resolveLink('branch', 'feat/x', null, 'anurag/k8s', FORGEJO), {
    ref: 'feat/x',
    url: 'https://git.anurag.sh/anurag/k8s/src/branch/feat/x',
  });
});

test('qualified refs keep their own repo, and nothing is invented without one', () => {
  assert.equal(
    resolveLink('commit', 'anurag/web@abcdef1', null, 'anurag/k8s', FORGEJO).url,
    'https://git.anurag.sh/anurag/web/commit/abcdef1',
  );
  assert.deepEqual(resolveLink('commit', '8a712501', null, null, FORGEJO), {
    ref: '8a712501',
    url: null,
  });
  assert.deepEqual(resolveLink('url', 'docs', 'https://example.com', 'anurag/k8s', FORGEJO), {
    ref: 'docs',
    url: 'https://example.com',
  });
});

test('qualified links name their forgejo object', () => {
  assert.deepEqual(forgejoTarget({ kind: 'commit', ref: 'anurag/k8s@8a712501' }), {
    kind: 'commit',
    repo: 'anurag/k8s',
    value: '8a712501',
  });
  assert.deepEqual(forgejoTarget({ kind: 'pr', ref: 'anurag/k8s#12' })?.value, '12');
  assert.equal(forgejoTarget({ kind: 'repo', ref: 'anurag/k8s' })?.repo, 'anurag/k8s');
  assert.equal(forgejoTarget({ kind: 'commit', ref: '8a712501' }), null);
  assert.equal(forgejoTarget({ kind: 'url', ref: 'https://example.com' }), null);
});
