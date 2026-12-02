import { graphql, useLazyLoadQuery } from 'react-relay';
import { Dot, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import type { Health } from '@/lib/status';
import type { AppData } from '../AppPage';
import type { HistoryTabQuery } from './__generated__/HistoryTabQuery.graphql';

const KIND: Record<string, string> = { flux_sync: 'Flux sync' };

const kindLabel = (kind: string) =>
  KIND[kind] ?? kind.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

// janitor keys flux events as `<name> (<result>)`
function parseKey(key: string): { subject: string; result?: string } {
  const match = /^(.*) \(([^)]+)\)$/.exec(key);
  return match ? { subject: match[1] ?? key, result: match[2] } : { subject: key };
}

const resultHealth = (result?: string): Health =>
  !result
    ? 'unknown'
    : /succeed|ready|complete/i.test(result)
      ? 'ready'
      : /fail|error|stalled/i.test(result)
        ? 'degraded'
        : 'progressing';

// the janitor sees every flux sync event of the app; that's the closest thing to a sync history
export function HistoryTab({ app }: { app: AppData }) {
  const data = useLazyLoadQuery<HistoryTabQuery>(
    graphql`
      query HistoryTabQuery($name: String!) {
        fluxApp(name: $name) {
          janitorEvaluations {
            timestamp
            eventKind
            eventKey
            elapsedMs
            matchedRules {
              name
              dryRun
            }
          }
        }
      }
    `,
    { name: app.name },
    { fetchPolicy: 'store-and-network' },
  );
  const events = [...(data.fluxApp?.janitorEvaluations ?? [])].reverse();
  if (!events.length) {
    return <Empty>No sync events recorded yet.</Empty>;
  }
  return (
    <ol className="relative ml-2 border-l border-line">
      {events.map((event, i) => {
        const { subject, result } = parseKey(event.eventKey);

        return (
          <li key={i} className="mb-4 ml-5">
            <Dot
              health={resultHealth(result)}
              className="absolute -left-[5px] mt-1.5 animate-none ring-4 ring-bg"
            />
            <p className="text-sm">
              <span className="font-medium">{kindLabel(event.eventKind)}</span>
              {result ? <span className="text-muted"> · {result}</span> : null}
            </p>
            <p className="text-xs text-muted">
              <span className="font-mono">{subject}</span> ·{' '}
              <span title={absolute(event.timestamp)}>{ago(event.timestamp)}</span>
            </p>
            {event.matchedRules.length ? (
              <div className="mt-1 flex flex-wrap gap-1">
                {event.matchedRules.map((rule) => (
                  <Tag key={rule.name}>
                    {rule.name}
                    {rule.dryRun ? ' (dry run)' : ''}
                  </Tag>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
