import { cli } from '@ortzi/kit';
import { logs, status, sync } from './commands';

const USAGE = `usage: ortzi schemas <command> [flags]

commands:
  sync     run the k8s-schemas publish workflow now and follow it
  status   show recent runs and the published version
  logs     print the latest run's job logs (or --run NUMBER)

flags:
  --detach             sync: start the run and return
  --force              sync: start even if a run is already active
  --timeout MINUTES    sync: give up following after this long (default 20)
  --run NUMBER         logs: the run to print
  --lines N            logs: lines per job (default 200)`;

export const run = cli({
  usage: USAGE,
  flags: {
    detach: { type: 'boolean' },
    force: { type: 'boolean' },
    timeout: { type: 'string' },
    run: { type: 'string' },
    lines: { type: 'string' },
  },
  setup: () => undefined,
  commands: {
    sync: (_, values) =>
      sync({
        detach: values.detach,
        force: values.force,
        timeoutMinutes: Number(values.timeout ?? '20'),
      }),
    status: () => status(),
    logs: (_, values) => logs(values.run, Number(values.lines ?? '200')),
  },
});
