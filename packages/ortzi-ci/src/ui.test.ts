import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearLines, color, finished, render, runOf, type View } from './ui.ts';

const plain = color(false);
const base: View = {
  platform: 'linux/amd64',
  labels: ['docker', 'ubuntu-latest'],
  slots: 4,
  active: [],
  waiting: 0,
  counts: { ran: 3, taken: 1, failed: 0 },
  interval: 2,
  now: 3_000,
  width: 80,
};

test('runs are named by repository and number', () => {
  assert.equal(
    runOf('https://git.anurag.sh/anurag/k8s/actions/runs/3500/jobs/1/attempt/1'),
    'anurag/k8s #3500',
  );
  assert.equal(runOf(''), '');
});

test('idle view shows the slots, counts and how often the queue is checked', () => {
  const lines = render(base, plain);
  assert.match(lines[0]!, /ortzi ci {2}linux\/amd64 · docker, ubuntu-latest/);
  assert.match(
    lines[1]!,
    /□□□□ 0\/4 {2}│ {2}✓ 3 {2}│ {2}· 1 elsewhere {2}│ {2}✗ 0 {2}│ {2}queue empty/,
  );
  assert.match(lines.at(-1)!, /waiting for jobs · checking every 2s · ctrl-c to stop/);
});

test('busy view lists jobs oldest first, clipped to the width, with elapsed time', () => {
  const lines = render(
    {
      ...base,
      waiting: 2,
      now: 200_000,
      active: [
        {
          runner: '2',
          job: 'publish (ortzi-graph)',
          url: 'https://git/anurag/k8s/actions/runs/3500/jobs/2',
          startedAt: 150_000,
        },
        {
          runner: '1',
          job: 'build '.repeat(30),
          url: 'https://git/anurag/k8s/actions/runs/3499/jobs/1',
          startedAt: 70_000,
        },
      ],
    },
    plain,
  );
  assert.match(lines[1]!, /■■□□ 2\/4/);
  assert.match(lines[1]!, /2 queued/);
  const [first, second] = lines.slice(3);
  assert.match(first!, /build build.*… {2}anurag\/k8s #3499 {2}\s*2m 10s$/);
  assert.match(second!, /publish \(ortzi-graph\)\s+anurag\/k8s #3500 {2}\s*50s$/);
  assert.ok(
    lines.every((line) => line.length <= 80),
    'no line wraps',
  );
});

test('finished jobs say where they went', () => {
  assert.match(
    finished('ran', 'build', 'https://git/a/b/actions/runs/7/jobs/1', 61_000, plain),
    /^✓ build {2}a\/b #7 {2}1m 1s/,
  );
  assert.match(finished('taken', 'build', '', 0, plain), /went to another runner/);
  assert.match(finished('failed', 'build', '', 0, plain), /^✗ build {2}runner failed/);
});

test('clearing moves up over the last view', () => {
  assert.equal(clearLines(3), '\x1b[3F\x1b[0J');
  assert.equal(clearLines(0), '\x1b[0J');
});
