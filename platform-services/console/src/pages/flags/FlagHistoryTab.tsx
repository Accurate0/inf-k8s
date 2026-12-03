import { useCallback, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link } from 'react-router';
import { Card, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { FlagHistoryTabQuery } from './__generated__/FlagHistoryTabQuery.graphql';
import { useFlagChanges } from './flag';
import { NoAccess } from './flags';

type Change = {
  readonly id: string;
  readonly version: number;
  readonly actor: string;
  readonly action: string;
  readonly targetKind: string;
  readonly targetKey: string;
  readonly detail: unknown;
  readonly createdAt: string;
};

export function FlagHistoryTab() {
  const [bump, setBump] = useState(0);
  const refresh = useCallback(() => setBump((n) => n + 1), []);
  useFlagChanges(refresh);

  const data = useLazyLoadQuery<FlagHistoryTabQuery>(
    graphql`
      query FlagHistoryTabQuery {
        featureFlagsHistory(limit: 200) {
          id
          version
          actor
          action
          targetKind
          targetKey
          detail
          createdAt
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.featureFlagsHistory) {
    return <NoAccess />;
  }

  return (
    <Card title="Changes, newest first">
      {data.featureFlagsHistory.length === 0 ? (
        <Empty>No changes recorded.</Empty>
      ) : (
        <ChangesTable changes={data.featureFlagsHistory} showTarget />
      )}
    </Card>
  );
}

const detailText = (detail: unknown) =>
  detail == null || (typeof detail === 'object' && Object.keys(detail).length === 0)
    ? '—'
    : JSON.stringify(detail);

export const ChangesTable = ({
  changes,
  showTarget,
}: {
  changes: readonly Change[];
  showTarget?: boolean;
}) => (
  <Table
    head={
      <>
        <Th>When</Th>
        <Th>Version</Th>
        <Th>Actor</Th>
        <Th>Action</Th>
        {showTarget ? <Th>Target</Th> : null}
        <Th>Detail</Th>
      </>
    }
  >
    {changes.map((change) => (
      <tr key={change.id}>
        <Td className="whitespace-nowrap" title={absolute(change.createdAt)}>
          {ago(change.createdAt)}
        </Td>
        <Td className="tabular-nums text-muted">{change.version}</Td>
        <Td>{change.actor}</Td>
        <Td>
          <Tag>{change.action.replace(/_/g, ' ')}</Tag>
        </Td>
        {showTarget ? (
          <Td>
            {change.targetKind === 'flag' ? (
              <Link
                to={`/flags/${encodeURIComponent(change.targetKey)}`}
                className="font-mono text-accent hover:underline"
              >
                {change.targetKey}
              </Link>
            ) : (
              <span className="font-mono">
                {change.targetKind} {change.targetKey}
              </span>
            )}
          </Td>
        ) : null}
        <Td
          className="max-w-xl truncate font-mono text-xs text-muted"
          title={detailText(change.detail)}
        >
          {detailText(change.detail)}
        </Td>
      </tr>
    ))}
  </Table>
);
