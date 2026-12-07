// The live view `ortzi ci run` redraws in place: pure string building, so it runs under node tests.
import { Ansis } from 'ansis';
import spinners from 'cli-spinners';
import prettyMs from 'pretty-ms';

// the sandbox has no tty detection, so colour is decided by the caller
export const color = (enabled: boolean) => new Ansis(enabled ? 3 : 0);
type Paint = ReturnType<typeof color>;

const SPINNER = spinners.dots;
export const FRAME_MS = SPINNER.interval;

export interface Active {
  runner: string;
  job: string;
  url: string;
  startedAt: number;
}

export interface View {
  platform: string;
  labels: string[];
  slots: number;
  active: Active[];
  waiting: number;
  counts: { ran: number; taken: number; failed: number };
  /** seconds between queue checks */
  interval: number;
  now: number;
  width: number;
}

/** `anurag/k8s #3500` from a job's url, or '' when it doesn't look like one. */
export function runOf(url: string): string {
  const match = /^https?:\/\/[^/]+\/([^/]+\/[^/]+)\/actions\/runs\/(\d+)/.exec(url);
  return match ? `${match[1]} #${match[2]}` : '';
}

const clip = (text: string, width: number) =>
  width <= 0 ? '' : text.length <= width ? text.padEnd(width) : `${text.slice(0, width - 1)}…`;

const duration = (ms: number) =>
  prettyMs(Math.max(ms, 0), { secondsDecimalDigits: 0, unitCount: 2 });

const spinner = (now: number) =>
  SPINNER.frames[Math.floor(now / FRAME_MS) % SPINNER.frames.length]!;

/** The lines of the live view. */
export function render(view: View, c: Paint): string[] {
  const { active, counts, now } = view;
  const width = Math.max(view.width, 60);
  const bar = Array.from({ length: view.slots }, (_, i) =>
    i < active.length ? c.hex('#a78bfa')('■') : c.gray('□'),
  ).join('');

  const lines = [
    `${c.bold.hex('#a78bfa')('◆ ortzi ci')}  ${c.gray(`${view.platform} · ${view.labels.join(', ')}`)}`,
    [
      `${bar} ${c.bold(`${active.length}/${view.slots}`)}`,
      c.green(`✓ ${counts.ran}`),
      c.gray(`· ${counts.taken} elsewhere`),
      counts.failed ? c.red(`✗ ${counts.failed}`) : c.gray('✗ 0'),
      view.waiting ? c.yellow(`${view.waiting} queued`) : c.gray('queue empty'),
    ].join(c.gray('  │  ')),
    '',
  ];

  if (!active.length) {
    lines.push(
      `${c.hex('#a78bfa')(spinner(now))} ${c.gray(`waiting for jobs · checking every ${view.interval}s · ctrl-c to stop`)}`,
    );
    return lines;
  }

  // spinner, job, run, elapsed: the job name takes whatever the rest leaves
  const runWidth = Math.min(Math.max(...active.map((a) => runOf(a.url).length), 0), 28);
  // spinner(1) + 3 gaps(6) + elapsed(8) + one spare column so the terminal never wraps
  const room = width - runWidth - 16;
  const nameWidth = Math.min(Math.max(...active.map((a) => a.job.length)), room);
  for (const job of [...active].sort((a, b) => a.startedAt - b.startedAt)) {
    lines.push(
      [
        c.hex('#a78bfa')(spinner(now + job.startedAt)),
        c.bold(clip(job.job, nameWidth)),
        c.gray(clip(runOf(job.url), runWidth)),
        c.cyan(duration(now - job.startedAt).padStart(8)),
      ].join('  '),
    );
  }
  return lines;
}

/** A finished job, printed above the live view and kept in scrollback. */
export function finished(
  result: 'ran' | 'taken' | 'failed',
  job: string,
  url: string,
  ms: number,
  c: Paint,
): string {
  const run = runOf(url);
  const where = run ? `  ${c.gray(run)}` : '';
  const link = url ? `  ${c.gray.dim(url)}` : '';
  if (result === 'ran') {
    return `${c.green('✓')} ${job}${where}  ${c.cyan(duration(ms))}${link}`;
  }
  if (result === 'taken') {
    return `${c.gray(`· ${job} went to another runner`)}`;
  }
  return `${c.red('✗')} ${c.red(job)}${where}  ${c.red('runner failed')}${link}`;
}

const ESC = '\x1b[';

/** Escapes that move up over the previous view and clear it, so the next one replaces it. */
export const clearLines = (count: number) => (count ? `${ESC}${count}F${ESC}0J` : `${ESC}0J`);
