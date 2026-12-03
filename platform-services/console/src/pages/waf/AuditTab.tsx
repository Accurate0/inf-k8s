import { graphql, useLazyLoadQuery } from 'react-relay';
import { useSearchParams } from 'react-router';
import { Button, Card, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { AuditTabQuery } from './__generated__/AuditTabQuery.graphql';
import { IpLink, NoAccess } from './waf';

const LIMIT = 100;

export const AuditRows = ({
  entries,
}: {
  entries: readonly {
    readonly at: string;
    readonly actor: string;
    readonly action: string;
    readonly target: string;
    readonly detail: string | null | undefined;
  }[];
}) => (
  <Table
    head={
      <>
        <Th>When</Th>
        <Th>Actor</Th>
        <Th>Action</Th>
        <Th>Target</Th>
        <Th>Detail</Th>
      </>
    }
  >
    {entries.map((entry) => (
      <tr key={`${entry.at}-${entry.action}-${entry.target}`}>
        <Td className="whitespace-nowrap" title={absolute(entry.at)}>
          {ago(entry.at)}
        </Td>
        <Td>{entry.actor}</Td>
        <Td>
          <Tag>{entry.action}</Tag>
        </Td>
        <Td>
          {/^[0-9a-f.:/]+$/i.test(entry.target) ? <IpLink addr={entry.target} /> : entry.target}
        </Td>
        <Td className="text-muted">{entry.detail ?? '—'}</Td>
      </tr>
    ))}
  </Table>
);

export function AuditTab() {
  const [params, setParams] = useSearchParams();
  const offset = Number(params.get('offset') ?? 0);
  const data = useLazyLoadQuery<AuditTabQuery>(
    graphql`
      query AuditTabQuery($offset: Int!, $limit: Int!) {
        wafAudit(offset: $offset, limit: $limit) {
          total
          entries {
            at
            actor
            action
            target
            detail
          }
        }
      }
    `,
    { offset, limit: LIMIT },
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.wafAudit) {
    return <NoAccess />;
  }

  const { entries, total } = data.wafAudit;
  const page = (to: number) => setParams(to ? { offset: String(to) } : {});

  return (
    <Card
      title="Operator actions"
      actions={
        total ? (
          <>
            <span className="text-xs text-muted">
              {offset + 1}–{offset + entries.length} of {total}
            </span>
            <Button disabled={offset === 0} onClick={() => page(Math.max(0, offset - LIMIT))}>
              Newer
            </Button>
            <Button disabled={offset + LIMIT >= total} onClick={() => page(offset + LIMIT)}>
              Older
            </Button>
          </>
        ) : null
      }
    >
      {entries.length === 0 ? (
        <Empty>Nobody has acted by hand yet.</Empty>
      ) : (
        <AuditRows entries={entries} />
      )}
    </Card>
  );
}
