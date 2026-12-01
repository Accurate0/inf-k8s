import { graphql, useLazyLoadQuery } from 'react-relay';
import { Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import type { AppData } from '../AppPage';
import type { HistoryTabQuery } from './__generated__/HistoryTabQuery.graphql';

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
      {events.map((event, i) => (
        <li key={i} className="mb-4 ml-5">
          <span className="absolute -left-1.5 mt-1.5 size-3 rounded-full border-2 border-panel bg-accent" />
          <p className="text-xs text-muted" title={absolute(event.timestamp)}>
            {ago(event.timestamp)} · {event.eventKind}
          </p>
          <p className="mt-0.5 font-mono text-xs break-all">{event.eventKey}</p>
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
      ))}
    </ol>
  );
}
