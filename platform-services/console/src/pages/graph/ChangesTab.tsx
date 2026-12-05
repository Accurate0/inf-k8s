import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, External } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago, shortSha } from '@/lib/format';
import type { ChangesTabQuery } from './__generated__/ChangesTabQuery.graphql';
import { NoGraph } from './GraphPage';

const SHOWN = 30;

function Coordinates({
  label,
  coordinates,
  className,
  sign,
}: {
  label: string;
  coordinates: readonly string[];
  className: string;
  sign: string;
}) {
  if (!coordinates.length) {
    return null;
  }
  return (
    <div>
      <p className="mb-1 text-xs text-muted">
        {label} ({coordinates.length})
      </p>
      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs">
        {coordinates.slice(0, SHOWN).map((coordinate) => {
          const [type, field] = coordinate.split('.');
          const content = (
            <span className={className}>
              {sign} {coordinate}
            </span>
          );
          return (
            <li key={coordinate}>
              {sign === '-' ? (
                content
              ) : (
                <Link
                  to={`/graph/schema?type=${type}${field ? `&field=${field}` : ''}`}
                  className="hover:underline"
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
        {coordinates.length > SHOWN ? (
          <li className="text-muted">and {coordinates.length - SHOWN} more</li>
        ) : null}
      </ul>
    </div>
  );
}

export function ChangesTab() {
  const { graphSupergraph: graph } = useLazyLoadQuery<ChangesTabQuery>(
    graphql`
      query ChangesTabQuery {
        graphSupergraph {
          changes(limit: 15) {
            added
            removed
            changed
            commit {
              sha
              title
              author
              committedAt
              url
            }
          }
        }
      }
    `,
    {},
    { fetchPolicy: 'store-or-network' },
  );

  if (!graph) {
    return <NoGraph />;
  }

  const changes = graph.changes.filter(
    (change) => change.added.length || change.removed.length || change.changed.length,
  );

  return (
    <Card title="Schema changes on main">
      {changes.length === 0 ? (
        <Empty>No commit in the last 15 changed a type or field.</Empty>
      ) : (
        <ol className="divide-y divide-line">
          {changes.map((change) => (
            <li key={change.commit.sha} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <External href={change.commit.url} className="font-mono text-xs" icon={false}>
                  {shortSha(change.commit.sha)}
                </External>
                <span className="font-medium">{change.commit.title}</span>
                <span className="text-xs text-muted" title={absolute(change.commit.committedAt)}>
                  {change.commit.author} · {ago(change.commit.committedAt)}
                </span>
                {change.removed.length ? (
                  <span className={cn('text-xs font-medium text-bad')}>removes fields</span>
                ) : null}
              </div>
              <Coordinates label="Added" coordinates={change.added} className="text-ok" sign="+" />
              <Coordinates
                label="Changed"
                coordinates={change.changed}
                className="text-warn"
                sign="~"
              />
              <Coordinates
                label="Removed"
                coordinates={change.removed}
                className="text-bad"
                sign="-"
              />
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
