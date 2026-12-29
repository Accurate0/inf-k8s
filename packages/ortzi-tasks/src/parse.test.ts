import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cleared,
  commitRef,
  parseDue,
  parseEstimate,
  parseTypes,
  linkTarget,
  parseAssignee,
  parseLinkKind,
  parsePriority,
  parseStatus,
  parseStatuses,
} from './parse.ts';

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

test('priorities are levels, and a prefix is enough', () => {
  assert.equal(parsePriority('High'), 'HIGH');
  assert.equal(parsePriority('crit'), 'CRITICAL');
  assert.equal(parsePriority(undefined), undefined);
  assert.throws(() => parsePriority('2'), /unknown priority/);
});

test('bare commit shas take the repo when one is given', () => {
  assert.equal(commitRef('8a712501', 'anurag/k8s'), 'anurag/k8s@8a712501');
  assert.equal(commitRef('8a712501', undefined), '8a712501');
  assert.equal(commitRef('anurag/k8s@8a712501', 'other/repo'), 'anurag/k8s@8a712501');
});

test('types, due dates and estimates parse, and none clears', () => {
  assert.deepEqual(parseTypes('epic,Bug'), ['EPIC', 'BUG']);
  assert.throws(() => parseTypes('chore'), /unknown type/);
  assert.equal(parseDue('2027-01-31'), '2027-01-31');
  assert.throws(() => parseDue('2027-02-30'), /invalid due date/);
  assert.equal(parseEstimate('5'), 5);
  assert.throws(() => parseEstimate('1.5'), /invalid estimate/);
  assert.equal(cleared('none', parseDue), null);
  assert.equal(cleared(undefined, parseDue), undefined);
  assert.equal(cleared('3', parseEstimate), 3);
});
