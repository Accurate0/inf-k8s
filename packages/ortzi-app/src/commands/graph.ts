import { UsageError } from '@ortzi/kit';
import { buildGraph, toDot, toMermaid } from '../core/app-graph.ts';
import { discover } from '../repo/discover.ts';

export function graph(name: string | undefined, format: string | undefined): number {
  if (format && format !== 'mermaid' && format !== 'dot') {
    throw new UsageError('--format must be mermaid or dot');
  }

  const apps = discover().map(({ app }) => app);
  if (name && !apps.some((app) => app.name === name)) {
    throw new Error(`no app named ${name}`);
  }

  const built = buildGraph(apps, name);
  console.log(format === 'dot' ? toDot(built) : toMermaid(built));

  return 0;
}
