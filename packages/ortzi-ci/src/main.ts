import { capture, env, fs, pullConfig, run as exec } from '@ortzi/host';
import { cli, graphql, UsageError } from '@ortzi/kit';
import {
  CONFIG,
  JOB_IMAGE,
  type Container,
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

const USAGE = `usage: ortzi ci run [flags]

Serves queued Forgejo jobs from this machine's docker, for as long as jobs are waiting.
Each job gets its own ephemeral runner, registered for that job's handle and removed
after it, so nothing stays registered. Exits once the queue is empty and every job
started here has finished.

flags:
  --slots N          jobs to run at once (default 8)
  --labels A,B       runs-on labels to serve (default ubuntu-latest,default,docker,multiarch)
  --watch            keep waiting for jobs instead of exiting when the queue is empty
  --interval SECS    how often to check the queue (default 2)`;

const DIR = '~/.config/ortzi/ci';
const PULL_CONFIG_TTL_MS = 30 * 60_000;

interface Options {
  slots: number;
  labels: string[];
  watch: boolean;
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
  const counts = { ran: 0, taken: 0, failed: 0 };
  let idle = false;

  const reap = (all: Container[]): Container[] => {
    const live: Container[] = [];
    for (const c of all) {
      if (c.state === 'running' || c.state === 'created' || c.state === 'restarting') {
        live.push(c);
        continue;
      }
      const code = Number(
        capture('docker', ['inspect', '--format', '{{.State.ExitCode}}', c.name]).trim(),
      );
      const logs = exec('docker', ['logs', '--tail', '30', c.name], {
        stdout: 'piped',
        stderr: 'piped',
        check: false,
      });
      const result = outcome(code, `${logs.stdout}\n${logs.stderr}`);
      counts[result] += 1;
      const where = c.url ? `  ${c.url}` : '';
      if (result === 'ran') {
        console.log(`✓ ${c.job} finished${where}`);
      } else if (result === 'taken') {
        console.log(`· ${c.job} was picked up by another runner`);
      } else {
        console.log(`✗ ${c.job}: runner exited ${code}${where}`);
        console.log(
          (logs.stdout + logs.stderr)
            .trimEnd()
            .split('\n')
            .slice(-5)
            .map((l) => `    ${l}`)
            .join('\n'),
        );
      }
      unregister(c.runner);
      exec('docker', ['rm', '--force', c.name], { stdout: 'null', check: false });
      if (fs.exists(`${DIR}/${c.runner}`)) {
        fs.remove(`${DIR}/${c.runner}`);
      }
      for (const [handle, runner] of claimed) {
        if (runner === c.runner) {
          claimed.delete(handle);
        }
      }
    }
    return live;
  };

  // runners left from an interrupted run: let running ones finish, clean up the rest
  const leftover = reap(containers());
  if (leftover.length) {
    console.log(
      `${leftover.length} runner(s) from an earlier run still working; counting them against --slots`,
    );
  }

  console.log(
    `serving ${options.labels.join(', ')} on ${platform} with up to ${options.slots} job(s) at once${options.watch ? ', until stopped' : ''}`,
  );

  for (;;) {
    const live = reap(containers());
    const waiting = queued(options.labels);
    const start = toStart(waiting, new Set(claimed.keys()), options.slots - live.length);

    if (!live.length && !start.length) {
      if (!options.watch) {
        break;
      }
      if (!idle) {
        console.log('queue empty, waiting for jobs');
        idle = true;
      }
    }

    for (const job of start) {
      idle = false;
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
        console.error(`✗ ${job.name}: docker run failed: ${started.stderr.trim()}`);
        unregister(runner.id);
        fs.remove(`${DIR}/${runner.id}`);
        counts.failed += 1;
        continue;
      }
      claimed.set(job.handle!, runner.id);
      console.log(`▶ ${job.name} on ${runner.name}${job.url ? `  ${job.url}` : ''}`);
    }

    sleep(options.interval);
  }

  console.log(
    `done: ${counts.ran} job(s) run here, ${counts.taken} picked up elsewhere, ${counts.failed} runner failure(s)`,
  );
  return counts.failed ? 1 : 0;
}

export const run = cli({
  usage: USAGE,
  flags: {
    slots: { type: 'string' },
    labels: { type: 'string' },
    watch: { type: 'boolean' },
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
        watch: values.watch ?? false,
        interval: positive(values.interval, 2, '--interval'),
      });
    },
  },
});
