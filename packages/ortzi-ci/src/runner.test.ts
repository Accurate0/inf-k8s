import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_LABELS,
  dockerRunArgs,
  imagePath,
  jobLabel,
  JOB_IMAGE,
  outcome,
  parseLabels,
  parsePs,
  type QueuedJob,
  RUNNER_IMAGE,
  runnerConfig,
  toStart,
} from './runner.ts';

const job = (id: string, handle: string | null = `h${id}`): QueuedJob => ({
  id,
  name: `job ${id}`,
  handle,
  runsOn: ['docker'],
  url: `https://git/jobs/${id}`,
});

test('labels default to the fleet runners and are validated', () => {
  assert.deepEqual(parseLabels(undefined), DEFAULT_LABELS);
  assert.deepEqual(parseLabels('docker, docker,ubuntu-latest'), ['docker', 'ubuntu-latest']);
  assert.throws(() => parseLabels(' , '), /at least one/);
  assert.throws(() => parseLabels('docker:host'), /characters/);
});

test('only unclaimed jobs with a handle start, oldest first, up to the free slots', () => {
  const queued = [job('4'), job('2', null), job('3'), job('1'), job('5')];
  assert.deepEqual(
    toStart(queued, new Set(['h3']), 2).map((j) => j.id),
    ['1', '4'],
  );
  assert.deepEqual(toStart(queued, new Set(), 0), []);
  assert.deepEqual(toStart(queued, new Set(), -1), []);
});

test('each runner runs one-job for its handle with every label mapped to the job image', () => {
  const args = dockerRunArgs(
    {
      id: '41',
      name: 'ortzi-ci-mac-1',
      uuid: 'u-41',
      token: 'secret',
      url: 'https://git.anurag.sh',
    },
    job('1'),
    ['docker', 'multiarch'],
    {
      dir: '/Users/me/.config/ortzi/ci/41',
      config: '/Users/me/.config/ortzi/ci/config.yml',
      dockerConfig: '/tmp/pull',
    },
    'linux/arm64',
  );
  assert.equal(args.includes('secret'), false, 'the token goes through a file, not argv');
  assert.deepEqual(args.slice(0, 4), ['run', '--detach', '--name', 'ortzi-ci-41']);
  const image = args.indexOf(RUNNER_IMAGE);
  assert.deepEqual(args.slice(image + 1), [
    'forgejo-runner',
    'one-job',
    '--config',
    '/config.yml',
    '--url',
    'https://git.anurag.sh',
    '--uuid',
    'u-41',
    '--token-url',
    'file:///secrets/token',
    '--handle',
    'h1',
    '--label',
    `docker:docker://${JOB_IMAGE}?platform=linux/arm64`,
    '--label',
    `multiarch:docker://${JOB_IMAGE}?platform=linux/arm64`,
  ]);
  assert.ok(args.includes('/Users/me/.config/ortzi/ci/41:/secrets:ro'));
  assert.ok(args.includes('/tmp/pull:/docker:ro'));
});

test('docker ps rows keep only our containers, job names with commas intact', () => {
  const rows = parsePs(
    [
      'ortzi-ci-41\texited\t41\tbuild, test\thttps://git/jobs/1',
      'ortzi-ci-42\trunning\t42\tlint\t',
      'something-else\trunning\t\t\t',
      '',
    ].join('\n'),
  );
  assert.deepEqual(rows, [
    {
      name: 'ortzi-ci-41',
      state: 'exited',
      runner: '41',
      job: 'build, test',
      url: 'https://git/jobs/1',
    },
    { name: 'ortzi-ci-42', state: 'running', runner: '42', job: 'lint', url: '' },
  ]);
});

test('jobs are labelled with their workflow when the run is known', () => {
  assert.equal(
    jobLabel({ ...job('1'), run: { workflow: 'app-graph.yaml', title: 't' } }),
    'app-graph › job 1',
  );
  assert.equal(jobLabel(job('1')), 'job 1');
});

test('a runner whose job went elsewhere is told apart from one that failed', () => {
  assert.equal(outcome(0, ''), 'ran');
  assert.equal(outcome(1, 'level=error msg="no task received"'), 'taken');
  assert.equal(outcome(1, 'Error: cannot connect'), 'failed');
});

test('imagePath reads PATH from the image env', () => {
  const env = JSON.stringify(['A=1', 'PATH=/opt/node/x64/bin:/usr/bin', 'B=2']);
  assert.equal(imagePath(env), '/opt/node/x64/bin:/usr/bin');
  assert.throws(() => imagePath('["A=1"]'));
});

test('runnerConfig pins PATH for the job platform', () => {
  assert.match(
    runnerConfig('/opt/node/x64/bin:/usr/bin'),
    /\n {4}PATH: "\/opt\/node\/x64\/bin:\/usr\/bin"\n/,
  );
});
