import {
  WORKFLOW,
  followRun,
  getRun,
  isActive,
  listRuns,
  publishedVersion,
  startRun,
} from './runs';

export interface SyncOptions {
  detach: boolean;
  force: boolean;
  timeoutMinutes: number;
}

export function sync(options: SyncOptions): number {
  const active = listRuns(20).filter(isActive);
  if (active.length > 0 && !options.force) {
    console.error(
      `${active.map((r) => `#${r.number}`).join(', ')} is already running; pass --force to start another`,
    );
    return 1;
  }

  const before = publishedVersion();
  const run = startRun();
  console.log(`started #${run.number} ${run.url}`);
  if (options.detach) {
    return 0;
  }

  const done = followRun(run, Date.now() + options.timeoutMinutes * 60_000);
  if (isActive(done)) {
    console.error(
      `#${done.number} is still ${done.status} after ${options.timeoutMinutes}m; check with \`ortzi schemas status\``,
    );
    return 1;
  }
  if (done.status !== 'success') {
    printLogs(done.id, 60);
    console.error(`#${done.number} ${done.status}; see ${done.url}`);
    return 1;
  }

  const after = publishedVersion();
  console.log(
    after === before
      ? `published version unchanged (${after})`
      : `published version ${before} -> ${after}`,
  );
  return 0;
}

export function status(): number {
  console.log(`workflow   ${WORKFLOW}`);
  console.log(`published  ${publishedVersion()}`);

  const recent = listRuns(6);
  if (recent.length > 0) {
    console.log('');
    for (const run of recent) {
      console.log(
        [
          `#${run.number}`.padEnd(8),
          run.status.padEnd(10),
          run.startedAt ?? '-',
          run.stoppedAt ? `-> ${run.stoppedAt}` : '',
        ].join(' '),
      );
    }
  }
  return 0;
}

export function logs(number: string | undefined, lines: number): number {
  const runs = listRuns(20);
  const run = number ? runs.find((r) => String(r.number) === number.replace(/^#/, '')) : runs[0];
  if (!run) {
    console.error(number ? `run #${number} not found in the last 20` : `no ${WORKFLOW} runs found`);
    return 1;
  }
  return printLogs(run.id, lines) ? 0 : 1;
}

function printLogs(id: string, lines: number): boolean {
  const run = getRun(id, lines);
  if (!run) {
    return false;
  }

  console.log(`#${run.number} ${run.status} ${run.url}`);
  for (const job of run.jobs ?? []) {
    console.log(`\n== ${job.name} (${job.status})`);
    console.log(job.logTail?.trimEnd() ?? '(no log)');
  }
  return true;
}
