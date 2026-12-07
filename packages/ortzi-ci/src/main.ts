import {
  capture,
  env,
  fs,
  pullConfig,
  run as exec,
  stdinIsTerminal,
  writeStdout,
} from '@ortzi/host';
import { cli, graphql, UsageError } from '@ortzi/kit';
import {
  CONFIG,
  JOB_IMAGE,
  type Container,
  CONTAINER_PREFIX,
  dockerRunArgs,
  outcome,
  PS_FORMAT,
  parseLabels,
  parsePs,
  type QueuedJob,
  type Registration,
  RUNNER_IMAGE,
  toStart,
} from './runner';
import { clearLines, color, FRAME_MS, finished, render, type View } from './ui';

const USAGE = `usage: ortzi ci run [flags]

Serves queued Forgejo jobs from this machine's docker until stopped (ctrl-c).
Each job gets its own ephemeral runner, registered for that job's handle and removed
after it, so nothing stays registered. Runners that are mid-job when you stop keep
going; the next run cleans them up.

flags:
  --slots N          jobs to run at once (default 8)
  --labels A,B       runs-on labels to serve (default ubuntu-latest,default,docker,multiarch)
  --drain            exit once the queue is empty instead of waiting for more jobs
  --interval SECS    how often to check the queue (default 2)`;

const DIR = '~/.config/ortzi/ci';
const PULL_CONFIG_TTL_MS = 30 * 60_000;

interface Options {
  slots: number;
  labels: string[];
  drain: boolean;
  interval: number;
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

function queued(labels: string[]): QueuedJob[] {
  return (
    graphql<{ forgejoWorkflowQueuedJobs: QueuedJob[] | null }>(
      `
        query ($labels: [String!]) {
          forgejoWorkflowQueuedJobs(labels: $labels) {
            id
            name
            handle
            runsOn
            url
          }
        }
      `,
      { labels },
    ).forgejoWorkflowQueuedJobs ?? []
  );
}

function register(name: string): Registration {
  const runner = graphql<{ forgejoRunnerRegister: Registration | null }>(
    `
      mutation ($name: String!) {
        forgejoRunnerRegister(name: $name) {
          id
          name
          uuid
          token
          url
        }
      }
    `,
    { name },
  ).forgejoRunnerRegister;
  if (!runner) {
    throw new Error('registering a runner returned nothing');
  }
  return runner;
}

function unregister(id: string): void {
  try {
    graphql('mutation ($id: ID!) { forgejoRunnerDelete(id: $id) }', { id });
  } catch (e) {
    console.error(`  could not delete runner ${id}, remove it in Forgejo: ${(e as Error).message}`);
  }
}

function containers(): Container[] {
  return parsePs(
    capture('docker', ['ps', '--all', '--filter', 'name=^ortzi-ci-', '--format', PS_FORMAT]),
  );
}

function sleep(seconds: number): void {
  exec('sleep', [String(seconds)]);
}

function ciRun(options: Options): number {
  const home = env().HOME;
  if (!home) {
    throw new Error('HOME is not set');
  }
  const hostDir = `${home}/.config/ortzi/ci`;
  fs.mkdir(DIR);
  fs.write(`${DIR}/config.yml`, CONFIG);

  const host = capture('hostname', ['-s']).trim() || 'local';
  // jobs run as docker's own platform; without it the runner defaults to emulated amd64
  const platform = capture('docker', [
    'version',
    '--format',
    '{{.Server.Os}}/{{.Server.Arch}}',
  ]).trim();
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
  for (const [image, config] of [
    [RUNNER_IMAGE, []],
    [JOB_IMAGE, ['--config', freshDockerConfig()]],
  ] as const) {
    const present = exec('docker', ['image', 'inspect', image], {
      stdout: 'null',
      stderr: 'null',
      check: false,
    }).ok;
    if (!present) {
      console.log(`pulling ${image}`);
      exec('docker', [...config, 'pull', image], {
        env: dockerHost ? { DOCKER_HOST: dockerHost } : {},
      });
    }
  }

  // handles we started a runner for, until its container is reaped
  const claimed = new Map<string, string>();
  const startedAt = new Map<string, number>();
  const counts = { ran: 0, taken: 0, failed: 0 };
  const live = stdinIsTerminal();
  const c = color(live);
  let drawn = 0;
  let view: View | undefined;

  const width = () => {
    const out = exec('tput', ['cols'], { stdout: 'piped', stderr: 'inherit', check: false });
    return Number(out.stdout.trim()) || 100;
  };
  let columns = live ? width() : 100;

  const redraw = () => {
    if (!live || !view) {
      return;
    }
    const lines = render({ ...view, now: Date.now(), width: columns }, c);
    writeStdout(`${clearLines(drawn)}${lines.join('\n')}\n`);
    drawn = lines.length;
  };
  // a line that stays in scrollback, above the live view
  const log = (line: string) => {
    if (live) {
      writeStdout(`${clearLines(drawn)}${line}\n`);
      drawn = 0;
      redraw();
    } else {
      console.log(line);
    }
  };

  const reap = (all: Container[]): Container[] => {
    const running: Container[] = [];
    for (const container of all) {
      if (['running', 'created', 'restarting'].includes(container.state)) {
        running.push(container);
        if (!startedAt.has(container.name)) {
          startedAt.set(container.name, Date.now());
        }
        continue;
      }
      const code = Number(
        capture('docker', ['inspect', '--format', '{{.State.ExitCode}}', container.name]).trim(),
      );
      const logs = exec('docker', ['logs', '--tail', '30', container.name], {
        stdout: 'piped',
        stderr: 'piped',
        check: false,
      });
      const result = outcome(code, `${logs.stdout}\n${logs.stderr}`);
      counts[result] += 1;
      const took = Date.now() - (startedAt.get(container.name) ?? Date.now());
      log(finished(result, container.job, container.url, took, c));
      if (result === 'failed') {
        for (const line of (logs.stdout + logs.stderr).trimEnd().split('\n').slice(-5)) {
          log(c.gray(`    ${line}`));
        }
      }
      unregister(container.runner);
      exec('docker', ['rm', '--force', container.name], { stdout: 'null', check: false });
      if (fs.exists(`${DIR}/${container.runner}`)) {
        fs.remove(`${DIR}/${container.runner}`);
      }
      startedAt.delete(container.name);
      for (const [handle, runner] of claimed) {
        if (runner === container.runner) {
          claimed.delete(handle);
        }
      }
    }
    return running;
  };

  // runners left from an interrupted run: let running ones finish, clean up the rest
  let running = reap(containers());
  if (running.length) {
    log(c.gray(`${running.length} runner(s) from an earlier run are still working`));
  }
  if (!live) {
    console.log(
      `serving ${options.labels.join(', ')} on ${platform} with up to ${options.slots} job(s) at once`,
    );
  }

  let waiting: QueuedJob[] = [];
  let checkedAt = 0;
  let reapedAt = 0;
  let measuredAt = Date.now();
  let announcedIdle = false;
  for (;;) {
    const now = Date.now();
    if (now - reapedAt >= 1000) {
      running = reap(containers());
      reapedAt = now;
    }
    if (now - checkedAt >= options.interval * 1000) {
      waiting = queued(options.labels);
      checkedAt = Date.now();
      const start = toStart(waiting, new Set(claimed.keys()), options.slots - running.length);

      if (!running.length && !start.length) {
        if (options.drain) {
          break;
        }
        if (!live && !announcedIdle) {
          console.log('queue empty, waiting for jobs');
          announcedIdle = true;
        }
      }

      for (const job of start) {
        announcedIdle = false;
        const runner = register(`${host}-${job.id}`);
        fs.mkdir(`${DIR}/${runner.id}`);
        fs.write(`${DIR}/${runner.id}/token`, runner.token);
        const started = exec(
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
          log(`${c.red('✗')} ${job.name}: docker run failed: ${started.stderr.trim()}`);
          unregister(runner.id);
          fs.remove(`${DIR}/${runner.id}`);
          counts.failed += 1;
          continue;
        }
        claimed.set(job.handle!, runner.id);
        const name = `${CONTAINER_PREFIX}${runner.id}`;
        startedAt.set(name, Date.now());
        running.push({
          name,
          state: 'running',
          runner: runner.id,
          job: job.name,
          url: job.url ?? '',
        });
        if (!live) {
          console.log(`▶ ${job.name} on ${runner.name}${job.url ? `  ${job.url}` : ''}`);
        }
      }
    }

    if (live) {
      if (now - measuredAt >= 5000) {
        columns = width();
        measuredAt = now;
      }
      view = {
        platform,
        labels: options.labels,
        slots: options.slots,
        active: running.map((r) => ({
          runner: r.runner,
          job: r.job,
          url: r.url,
          startedAt: startedAt.get(r.name) ?? now,
        })),
        waiting: waiting.filter((job) => !claimed.has(job.handle ?? '')).length,
        counts,
        checkedAt,
        now,
        width: columns,
      };
      redraw();
      sleep(FRAME_MS / 1000);
    } else {
      sleep(1);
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
      });
    },
  },
});
