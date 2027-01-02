import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alertPeriods } from '../src/rules.ts';

const START = 1_798_800_000;
const END = START + 3600;
const iso = (seconds: number) => new Date((START + seconds) * 1000).toISOString();
const periods = (at: number[], step = 60) =>
  alertPeriods([{ name: 'down', at: at.map((second) => START + second) }], START, END, step).map(
    ({ firedAt, resolvedAt }) => [firedAt, resolvedAt],
  );

test('joins gaps of up to five minutes and splits longer ones, newest first', () => {
  assert.deepEqual(periods([600, 660, 960]), [[iso(600), iso(960)]]);
  assert.deepEqual(periods([600, 660, 1020]), [
    [iso(1020), iso(1020)],
    [iso(600), iso(660)],
  ]);
});

test('a wide step never splits consecutive samples', () => {
  assert.deepEqual(periods([600, 1200, 1800], 600), [[iso(600), iso(1800)]]);
});

test('has no start when already firing and no end when still firing', () => {
  assert.deepEqual(periods([0, 60]), [[undefined, iso(60)]]);
  assert.deepEqual(periods([3300, 3360, 3420, 3480, 3540, 3600]), [[iso(3300), undefined]]);
});
