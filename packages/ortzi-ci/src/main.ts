import {
  capture,
  captureAsync,
  env,
  fs,
  pullConfig,
  run as exec,
  runAsync,
  sleep,
  stdinIsTerminal,
  writeStdout,
} from '@ortzi/host';
import { cli, graphqlAsync, UsageError } from '@ortzi/kit';
import {
  imagePath,
  runnerConfig,
  type Container,
  CONTAINER_PREFIX,
  dockerRunArgs,
  jobLabel,
  JOB_IMAGE,
  outcome,
  PS_FORMAT,
  parseLabels,
  parsePs,
  type QueuedJob,
  type Registration,
  RUNNER_IMAGE,
  toStart,
} from './runner';
import { type Active, clearLines, color, FRAME_MS, finished, render } from './ui';

const USAGE = `usage: ortzi ci run [flags]

Serves queued Forgejo jobs from this machine's docker until stopped (ctrl-c).
Each job gets its own ephemeral runner, registered for that job's handle and removed
after it, so nothing stays registered. Runners that are mid-job when you stop keep
going; the next run cleans them up.

flags:
  --slots N          jobs to run at once (default 8)
  --labels A,B       runs-on labels to serve (default ubuntu-latest,default,docker,multiarch)
  --drain            exit once the queue is empty instead of waiting for more jobs
  --interval SECS    how often to check the queue (default 2)
  --platform P       platform jobs run as: linux/amd64 like the fleet (default), native for
                     docker's own (e.g. linux/arm64 on Apple silicon), or any docker platform`;

const DIR = '~/.config/ortzi/ci';
const PULL_CONFIG_TTL_MS = 30 * 60_000;
const REAP_EVERY_MS = 1000;

interface Options {
  slots: number;
  labels: string[];
  drain: boolean;
  interval: number;
  platform: string;
}

function positive(value: string | undefined, fallback: number, flag: string): number {
  if (value === undefined) {
    return fallback;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw new UsageError(`${flag} must be a whole number above 0`);
  }
  return n;
}

// bridge versions before run existed reject the field; drop it once and carry on without
let withRun = true;

async function queued(labels: string[]): Promise<QueuedJob[]> {
  const ask = () =>
    graphqlAsync<{ forgejoWorkflowQueuedJobs: QueuedJob[] | null }>(
      `query ($labels: [String!]) {
        forgejoWorkflowQueuedJobs(labels: $labels) {
          id name handle runsOn url ${withRun ? 'run { workflow title }' : ''}
        }
      }`,
      { labels },
    );
  try {
    return (await ask()).forgejoWorkflowQueuedJobs ?? [];
  } catch (e) {
    if (!withRun || !/Cannot query field "run"/.test((e as Error).message)) {
      throw e;
    }
    withRun = false;
    return (await ask()).forgejoWorkflowQueuedJobs ?? [];
  }
}

async function register(name: string): Promise<Registration> {
  const { forgejoRunnerRegister: runner } = await graphqlAsync<{
    forgejoRunnerRegister: Registration | null;
  }>(
    `mutation ($name: String!) {
      forgejoRunnerRegister(name: $name) { id name uuid token url }
    }`,
    { name },
  );
  if (!runner) {
    throw new Error('registering a runner returned nothing');
  }
  return runner;
}

async function unregister(id: string): Promise<string | undefined> {
  try {
    await graphqlAsync('mutation ($id: ID!) { forgejoRunnerDelete(id: $id) }', { id });
    return undefined;
  } catch (e) {
    return `could not delete runner ${id}, remove it in Forgejo: ${(e as Error).message}`;
  }
}

async function ciRun(options: Options): Promise<number> {
  const home = env().HOME;
  if (!home) {
    throw new Error('HOME is not set');
  }
  const hostDir = `${home}/.config/ortzi/ci`;
  fs.mkdir(DIR);

  const host = capture('hostname', ['-s']).trim() || 'local';
  // workflows assume the fleet's amd64 (ortzi itself has no arm64 build); Apple silicon runs
  // these through Rosetta
  // native: whatever docker runs without emulation, e.g. linux/arm64 on Apple silicon
  const platform =
    options.platform === 'native'
      ? capture('docker', ['version', '--format', '{{.Server.Os}}/{{.Server.Arch}}']).trim()
      : options.platform;
  let dockerConfig = { dir: '', at: 0 };
  const freshDockerConfig = () => {
    if (Date.now() - dockerConfig.at > PULL_CONFIG_TTL_MS) {
      const path = pullConfig(['ghcr']);
      dockerConfig = { dir: path.slice(0, path.lastIndexOf('/')), at: Date.now() };
    }
    return dockerConfig.dir;
  };

  // pull up front so the first jobs start as fast as the fleet's would; the job image is ~3GB
  // --config swaps out the whole docker config, current context included, so pin the endpoint
  const dockerHost = capture('docker', [
    'context',
    'inspect',
    '--format',
    '{{.Endpoints.docker.Host}}',
  ]).trim();
  const pull = (args: string[]) =>
    exec('docker', args, { env: dockerHost ? { DOCKER_HOST: dockerHost } : {} });
  // the runner itself runs as docker's own platform
  const runnerPresent = exec('docker', ['image', 'inspect', RUNNER_IMAGE], {
    stdout: 'null',
    stderr: 'null',
    check: false,
  }).ok;
  if (!runnerPresent) {
    console.log(`pulling ${RUNNER_IMAGE}`);
    pull(['pull', RUNNER_IMAGE]);
  }
  // jobs run as the platform they're served for, so pull that variant every time: one pulled for
  // another platform counts as present but lacks these layers, and creating the job then fails.
  // layers already here are skipped
  console.log(`pulling ${JOB_IMAGE} for ${platform}`);
  pull(['--config', freshDockerConfig(), 'pull', '--platform', platform, JOB_IMAGE]);

  const jobPath = imagePath(
    capture('docker', [
      'image',
      'inspect',
      '--platform',
      platform,
      '--format',
      '{{json .Config.Env}}',
      JOB_IMAGE,
    ]),
  );
  fs.write(`${DIR}/config.yml`, runnerConfig(jobPath));

  const tty = stdinIsTerminal();
  const c = color(tty);
  const counts = { ran: 0, taken: 0, failed: 0 };
  // containers docker reports, by name; started when this run first saw them
  const running = new Map<string, Container & { startedAt: number }>();
  // jobs whose runner is being registered or started, by handle
  const starting = new Map<string, QueuedJob & { startedAt: number }>();
  // handles with a runner, until its container is reaped
  const claimed = new Map<string, string>();
  const reaping = new Set<string>();
  let waiting: QueuedJob[] = [];
  let checkedAt = 0;
  let columns = 100;
  let drawn = 0;

  const draw = () => {
    if (!tty) {
      return;
    }
    const now = Date.now();
    const active: Active[] = [
      ...[...running.values()].map((r) => ({
        runner: r.runner,
        job: r.job,
        url: r.url,
        startedAt: r.startedAt,
      })),
      ...[...starting.values()].map((job) => ({
        runner: '',
        job: `${jobLabel(job)} (starting)`,
        url: job.url ?? '',
        startedAt: job.startedAt,
      })),
    ];
    const lines = render(
      {
        platform,
        labels: options.labels,
        slots: options.slots,
        active,
        waiting: waiting.filter(
          (job) => job.handle && !claimed.has(job.handle) && !starting.has(job.handle),
        ).length,
        counts,
        interval: options.interval,
        now,
        width: columns,
      },
      c,
    );
    writeStdout(`${clearLines(drawn)}${lines.join('\n')}\n`);
    drawn = lines.length;
  };
  // a line that stays in scrollback, above the live view
  const log = (line: string) => {
    if (tty) {
      writeStdout(`${clearLines(drawn)}${line}\n`);
      drawn = 0;
      draw();
    } else {
      console.log(line);
    }
  };

  const reap = async (container: Container) => {
    reaping.add(container.name);
    try {
      const [inspect, logs] = await Promise.all([
        captureAsync('docker', ['inspect', '--format', '{{.State.ExitCode}}', container.name]),
        runAsync('docker', ['logs', '--tail', '30', container.name], {
          stdout: 'piped',
          stderr: 'piped',
          check: false,
        }),
      ]);
      const code = Number(inspect.trim());
      const result = outcome(code, `${logs.stdout}\n${logs.stderr}`);
      counts[result] += 1;
      const startedAt = running.get(container.name)?.startedAt ?? Date.now();
      log(finished(result, container.job, container.url, Date.now() - startedAt, c));
      if (result === 'failed') {
        for (const line of (logs.stdout + logs.stderr).trimEnd().split('\n').slice(-5)) {
          log(c.gray(`    ${line}`));
        }
      }
      const [problem] = await Promise.all([
        unregister(container.runner),
        runAsync('docker', ['rm', '--force', container.name], { stdout: 'null', check: false }),
      ]);
      if (problem) {
        log(c.yellow(problem));
      }
      if (fs.exists(`${DIR}/${container.runner}`)) {
        fs.remove(`${DIR}/${container.runner}`);
      }
    } finally {
      running.delete(container.name);
      reaping.delete(container.name);
      for (const [handle, runner] of claimed) {
        if (runner === container.runner) {
          claimed.delete(handle);
        }
      }
    }
  };

  const refresh = async () => {
    const seen = parsePs(
      await captureAsync('docker', [
        'ps',
        '--all',
        '--filter',
        'name=^ortzi-ci-',
        '--format',
        PS_FORMAT,
      ]),
    );
    for (const container of seen) {
      if (reaping.has(container.name)) {
        continue;
      }
      if (['running', 'created', 'restarting'].includes(container.state)) {
        if (!running.has(container.name)) {
          running.set(container.name, { ...container, startedAt: Date.now() });
        }
      } else {
        void reap(container).catch((e) => log(c.red(`reaping ${container.name}: ${e.message}`)));
      }
    }
  };

  const start = async (job: QueuedJob) => {
    starting.set(job.handle!, { ...job, startedAt: Date.now() });
    try {
      const runner = await register(`${host}-${job.id}`);
      fs.mkdir(`${DIR}/${runner.id}`);
      fs.write(`${DIR}/${runner.id}/token`, runner.token);
      claimed.set(job.handle!, runner.id);
      const started = await runAsync(
        'docker',
        dockerRunArgs(
          runner,
          job,
          options.labels,
          {
            dir: `${hostDir}/${runner.id}`,
            config: `${hostDir}/config.yml`,
            dockerConfig: freshDockerConfig(),
          },
          platform,
        ),
        { stdout: 'null', stderr: 'piped', check: false },
      );
      if (!started.ok) {
        counts.failed += 1;
        claimed.delete(job.handle!);
        log(`${c.red('✗')} ${jobLabel(job)}: docker run failed: ${started.stderr.trim()}`);
        const problem = await unregister(runner.id);
        if (problem) {
          log(c.yellow(problem));
        }
        fs.remove(`${DIR}/${runner.id}`);
        return;
      }
      const name = `${CONTAINER_PREFIX}${runner.id}`;
      running.set(name, {
        name,
        state: 'running',
        runner: runner.id,
        job: jobLabel(job),
        url: job.url ?? '',
        startedAt: Date.now(),
      });
      if (!tty) {
        console.log(`▶ ${jobLabel(job)} on ${runner.name}${job.url ? `  ${job.url}` : ''}`);
      }
    } catch (e) {
      counts.failed += 1;
      log(`${c.red('✗')} ${jobLabel(job)}: ${(e as Error).message}`);
    } finally {
      starting.delete(job.handle!);
    }
  };

  // runners left from an interrupted run: running ones count against --slots, the rest are reaped
  await refresh();
  if (running.size) {
    log(c.gray(`${running.size} runner(s) from an earlier run are still working`));
  }
  if (!tty) {
    console.log(
      `serving ${options.labels.join(', ')} on ${platform} with up to ${options.slots} job(s) at once`,
    );
  }

  let checking: Promise<void> | undefined;
  let refreshing: Promise<void> | undefined;
  let refreshedAt = Date.now();
  let measuredAt = 0;
  let announcedIdle = false;

  for (;;) {
    const now = Date.now();

    if (!refreshing && now - refreshedAt >= REAP_EVERY_MS) {
      refreshing = refresh()
        .catch((e) => log(c.red(`docker ps: ${(e as Error).message}`)))
        .finally(() => {
          refreshing = undefined;
          refreshedAt = Date.now();
        });
    }

    if (!checking && now - checkedAt >= options.interval * 1000) {
      checking = queued(options.labels)
        .then((jobs) => {
          waiting = jobs;
          const busy = running.size + starting.size;
          const taken = new Set([...claimed.keys(), ...starting.keys()]);
          for (const job of toStart(jobs, taken, options.slots - busy)) {
            void start(job);
          }
        })
        .catch((e) => log(c.red((e as Error).message)))
        .finally(() => {
          checking = undefined;
          checkedAt = Date.now();
        });
    }

    const idle =
      checkedAt > 0 && !running.size && !starting.size && !reaping.size && !waiting.length;
    if (idle) {
      if (options.drain && !checking) {
        break;
      }
      if (!tty && !announcedIdle) {
        console.log('queue empty, waiting for jobs');
      }
      announcedIdle = true;
    } else {
      announcedIdle = false;
    }

    if (tty) {
      if (now - measuredAt >= 5000) {
        measuredAt = now;
        void captureAsync('tput', ['cols'], { stderr: 'inherit', check: false })
          .then((cols) => {
            columns = Number(cols.trim()) || columns;
          })
          .catch(() => {});
      }
      draw();
      await sleep(FRAME_MS);
    } else {
      await sleep(500);
    }
  }

  log(
    `done: ${counts.ran} job(s) run here, ${counts.taken} picked up elsewhere, ${counts.failed} runner failure(s)`,
  );
  return counts.failed ? 1 : 0;
}

export const run = cli({
  usage: USAGE,
  flags: {
    slots: { type: 'string' },
    labels: { type: 'string' },
    drain: { type: 'boolean' },
    interval: { type: 'string' },
    platform: { type: 'string' },
  },
  setup: () => undefined,
  commands: {
    run: (_, values) => {
      let labels: string[];
      try {
        labels = parseLabels(values.labels);
      } catch (e) {
        throw new UsageError((e as Error).message);
      }
      return ciRun({
        slots: positive(values.slots, 8, '--slots'),
        labels,
        drain: values.drain ?? false,
        interval: positive(values.interval, 2, '--interval'),
        platform: values.platform ?? 'linux/amd64',
      });
    },
  },
});
