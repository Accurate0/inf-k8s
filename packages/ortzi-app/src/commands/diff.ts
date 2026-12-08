import { fs, run as exec } from '@ortzi/host';
import { loadWorkspace, staleFiles } from './render';

export function diff(only?: string): number {
  const stale = staleFiles(loadWorkspace(), only);
  for (const { path, wanted } of stale) {
    const old = fs.exists(path) ? path : '/dev/null';
    exec('diff', ['-u', '-L', `a/${path}`, '-L', `b/${path}`, old, '-'], {
      stdin: wanted,
      check: false,
    });
  }

  return stale.length > 0 ? 1 : 0;
}
