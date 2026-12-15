// What `ortzi ci run` hands docker, kept free of host calls so it can be tested under node.

// renovate: datasource=docker depName=data.forgejo.org/forgejo/runner
export const RUNNER_IMAGE = 'data.forgejo.org/forgejo/runner:13.2.0';
// the job image the fleet runners map every label to (ansible/local/roles/forgejo-runner)
export const JOB_IMAGE =
  'registry.anurag.sh/ghcr/bjw-s-labs/forgejo-runner:ubuntu-24.04@sha256:4288050ddd71ac2e5f42465c474aec8b838792dec85bb284405db7c180138580';
export const DEFAULT_LABELS = ['ubuntu-latest', 'default', 'docker', 'multiarch'];
export const CONTAINER_PREFIX = 'ortzi-ci-';
export const LABEL_RUNNER = 'ortzi.ci.runner';
export const LABEL_JOB = 'ortzi.ci.job';
export const LABEL_URL = 'ortzi.ci.url';

export interface QueuedJob {
  id: string;
  name: string;
  handle?: string | null;
  runsOn: string[];
  url?: string | null;
  run?: { workflow: string; title: string } | null;
}

/** `app-graph › build`: job names alone are mostly build and test. */
export function jobLabel(job: QueuedJob): string {
  const workflow = job.run?.workflow.replace(/\.ya?ml$/, '');
  return workflow ? `${workflow} › ${job.name}` : job.name;
}

export interface Registration {
  id: string;
  name: string;
  uuid: string;
  token: string;
  url: string;
}

// `one-job` takes its connection from flags, so the config only says how jobs run. Cache is
// off: the build cache is on the LAN and its secret stays on the fleet runners.
// path: the job image's PATH for the platform jobs run as. Once a step writes GITHUB_PATH the
// runner rebuilds PATH from the image config docker inspects natively, and the job image keeps
// node under an arch dir, so amd64 jobs on Apple silicon lose node without it.
export function runnerConfig(path: string): string {
  return `log:
  level: info
runner:
  capacity: 1
  timeout: 3h
  shutdown_timeout: 3m
  envs:
    PATH: ${JSON.stringify(path)}
cache:
  enabled: false
container:
  # empty gives each job its own network, so services resolve by name (e.g. db)
  network: ""
  docker_host: automount
  force_pull: true
`;
}

/** PATH from `docker image inspect --format '{{json .Config.Env}}'`. */
export function imagePath(envJson: string): string {
  const env: string[] = JSON.parse(envJson) ?? [];
  const path = env.find((entry) => entry.startsWith('PATH='));
  if (!path) {
    throw new Error('the job image sets no PATH');
  }
  return path.slice('PATH='.length);
}

export function parseLabels(value: string | undefined): string[] {
  if (value === undefined) {
    return DEFAULT_LABELS;
  }
  const labels = [
    ...new Set(
      value
        .split(',')
        .map((label) => label.trim())
        .filter(Boolean),
    ),
  ];
  if (!labels.length) {
    throw new Error('--labels needs at least one label');
  }
  for (const label of labels) {
    if (!/^[A-Za-z0-9._-]+$/.test(label)) {
      throw new Error(`label ${label} has characters a runner label can't`);
    }
  }
  return labels;
}

/** The queued jobs to start runners for now: unclaimed ones, oldest first, up to the free slots. */
export function toStart(queued: QueuedJob[], claimed: Set<string>, free: number): QueuedJob[] {
  return queued
    .filter((job) => job.handle && !claimed.has(job.handle))
    .sort((a, b) => Number(a.id) - Number(b.id))
    .slice(0, Math.max(free, 0));
}

export interface RunnerMounts {
  /** host dir holding the runner's token file */
  dir: string;
  /** host path of CONFIG */
  config: string;
  /** host dir holding a docker config.json that can pull JOB_IMAGE */
  dockerConfig: string;
}

export function dockerRunArgs(
  runner: Registration,
  job: QueuedJob,
  labels: string[],
  mounts: RunnerMounts,
  /** the platform jobs run as, e.g. linux/amd64; the runner guesses badly without one */
  platform: string,
): string[] {
  return [
    'run',
    '--detach',
    '--name',
    `${CONTAINER_PREFIX}${runner.id}`,
    '--label',
    `${LABEL_RUNNER}=${runner.id}`,
    '--label',
    `${LABEL_JOB}=${jobLabel(job)}`,
    '--label',
    `${LABEL_URL}=${job.url ?? ''}`,
    '--user',
    '0:0',
    '--volume',
    // not /data: that's the runner's working dir, where it caches actions
    `${mounts.dir}:/secrets:ro`,
    '--volume',
    `${mounts.config}:/config.yml:ro`,
    '--volume',
    `${mounts.dockerConfig}:/docker:ro`,
    '--volume',
    '/var/run/docker.sock:/var/run/docker.sock',
    '--env',
    'DOCKER_CONFIG=/docker',
    RUNNER_IMAGE,
    'forgejo-runner',
    'one-job',
    '--config',
    '/config.yml',
    '--url',
    runner.url,
    '--uuid',
    runner.uuid,
    '--token-url',
    'file:///secrets/token',
    '--handle',
    job.handle!,
    ...labels.flatMap((label) => [
      '--label',
      `${label}:docker://${JOB_IMAGE}?platform=${platform}`,
    ]),
  ];
}

export const PS_FORMAT = [
  '{{.Names}}',
  '{{.State}}',
  `{{.Label "${LABEL_RUNNER}"}}`,
  `{{.Label "${LABEL_JOB}"}}`,
  `{{.Label "${LABEL_URL}"}}`,
].join('\t');

export interface Container {
  name: string;
  state: string;
  runner: string;
  job: string;
  url: string;
}

/** Parses `docker ps --format PS_FORMAT` into the containers this command started. */
export function parsePs(output: string): Container[] {
  return output
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => {
      const [name = '', state = '', runner = '', job = '', url = ''] = line.split('\t');
      return { name, state, runner, job, url };
    })
    .filter((row) => row.name.startsWith(CONTAINER_PREFIX) && row.runner);
}

/** How a finished `one-job` container went, from its exit code and the end of its log. */
export function outcome(code: number, logTail: string): 'ran' | 'taken' | 'failed' {
  if (code === 0) {
    return 'ran';
  }
  return /no task received/i.test(logTail) ? 'taken' : 'failed';
}
