import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty } from '@/components/ui';
import { useCan } from '@/lib/me';
import { absolute, ago, shortSha } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import { releasePath } from '../releases/release';
import { READ } from '../tasks/task';
import type { AppData } from '../AppPage';
import type { ReleasesTabQuery } from './__generated__/ReleasesTabQuery.graphql';

export function ReleasesTab({ app }: { app: AppData }) {
  const allowed = useCan(READ);

  if (!allowed) {
    return (
      <Card>
        <Empty>Reading releases needs the {READ} scope.</Empty>
      </Card>
    );
  }

  return <Releases name={app.name} />;
}

function Releases({ name }: { name: string }) {
  const data = useLazyLoadQuery<ReleasesTabQuery>(
    graphql`
      query ReleasesTabQuery($name: String!) {
        fluxApp(name: $name) {
          releases(first: 50) {
            id
            name
            taskCount
            commitCount
            truncated
            createdAt
            revision {
              sha
            }
            previousRevision {
              sha
            }
            tasks {
              ref
            }
          }
        }
      }
    `,
    { name },
    { fetchPolicy: 'store-and-network' },
  );

  const releases = data.fluxApp?.releases ?? [];

  return (
    <Card
      title="Releases"
      actions={
        <Link
          to={`/releases?app=${encodeURIComponent(name)}`}
          className="text-xs text-accent hover:underline"
        >
          All releases
        </Link>
      }
    >
      {releases.length === 0 ? (
        <Empty>No deploy with commits to this application is recorded yet.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Release</Th>
              <Th>Revision</Th>
              <Th>Shipped</Th>
              <Th className="text-right">Commits</Th>
              <Th>Created</Th>
            </>
          }
        >
          {releases.map((release) => (
            <tr key={release.id}>
              <Td>
                <Link to={releasePath(release.id, name)} className="font-medium hover:underline">
                  {release.name}
                </Link>
              </Td>
              <Td className="font-mono text-xs whitespace-nowrap text-muted">
                {shortSha(release.previousRevision.sha)} → {shortSha(release.revision.sha)}
              </Td>
              <Td className="text-xs text-muted">
                {release.taskCount ? (
                  <span className="font-mono">
                    {release.tasks.map((task) => task.ref).join(', ')}
                  </span>
                ) : (
                  'no tasks'
                )}
              </Td>
              <Td className="text-right tabular-nums">
                {release.commitCount}
                {release.truncated ? '+' : ''}
              </Td>
              <Td className="text-xs whitespace-nowrap text-muted">
                <span title={absolute(release.createdAt)}>{ago(release.createdAt)}</span>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
