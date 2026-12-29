import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkTarget, parseAssignee, parseLinkKind, parseStatus, parseStatuses } from './parse.ts';

test('statuses accept the ways people write them', () => {
  assert.equal(parseStatus('in-progress'), 'in_progress');
  assert.equal(parseStatus('In Progress'), 'in_progress');
  assert.deepEqual(parseStatuses('todo,review'), ['todo', 'review']);
  assert.throws(() => parseStatus('doing'), /unknown status/);
});

test('assignees are users unless they say agent', () => {
  assert.deepEqual(parseAssignee('anurag'), { kind: 'USER', name: 'anurag' });
  assert.deepEqual(parseAssignee('agent:claude-k8s'), { kind: 'AGENT', name: 'claude-k8s' });
  assert.equal(parseAssignee('me'), 'me');
  assert.throws(() => parseAssignee('bot:x'), /invalid assignee/);
});

test('link kinds are checked and forgejo urls get short refs', () => {
  assert.equal(parseLinkKind('pr'), 'PR');
  assert.throws(() => parseLinkKind('issue'), /unknown link kind/);
  assert.deepEqual(linkTarget('https://git.anurag.sh/anurag/k8s/pulls/12'), {
    ref: 'anurag/k8s#12',
    url: 'https://git.anurag.sh/anurag/k8s/pulls/12',
  });
  assert.deepEqual(linkTarget('https://git.anurag.sh/anurag/k8s/actions/runs/5765'), {
    ref: 'anurag/k8s@5765',
    url: 'https://git.anurag.sh/anurag/k8s/actions/runs/5765',
  });
  assert.deepEqual(linkTarget('main'), { ref: 'main' });
});
