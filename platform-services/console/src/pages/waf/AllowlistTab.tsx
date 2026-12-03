import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { AllowlistTabQuery } from './__generated__/AllowlistTabQuery.graphql';
import { AllowForm, IpLink, NoAccess, RemoveAllowButton } from './waf';

export function AllowlistTab() {
  const [bump, setBump] = useState(0);
  const refresh = () => setBump((n) => n + 1);
  const data = useLazyLoadQuery<AllowlistTabQuery>(
    graphql`
      query AllowlistTabQuery {
        wafAllowlist {
          manual {
            id
            cidr
            note
            createdBy
            at
          }
          protected {
            source
            count
          }
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.wafAllowlist) {
    return <NoAccess />;
  }

  const { manual, protected: sources } = data.wafAllowlist;

  return (
    <div className="space-y-4">
      <p className="text-muted">
        Checked both ways: a block inside one of these ranges is refused, and so is a supernet that
        would swallow one.
      </p>
      <Card title="Added by hand" actions={<AllowForm onDone={refresh} />}>
        {manual.length === 0 ? (
          <Empty>No ranges have been added by hand.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>CIDR</Th>
                <Th>Note</Th>
                <Th>Added by</Th>
                <Th>When</Th>
                <Th />
              </>
            }
          >
            {manual.map((entry) => (
              <tr key={entry.id}>
                <Td>
                  <IpLink addr={entry.cidr} />
                </Td>
                <Td>{entry.note || <span className="text-muted">—</span>}</Td>
                <Td>{entry.createdBy}</Td>
                <Td className="whitespace-nowrap" title={absolute(entry.at)}>
                  {ago(entry.at)}
                </Td>
                <Td className="text-right">
                  <RemoveAllowButton cidr={entry.cidr} onDone={refresh} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card title="Protected by config">
        <Table
          head={
            <>
              <Th>Source</Th>
              <Th className="text-right">Ranges</Th>
            </>
          }
        >
          {sources.map((source) => (
            <tr key={source.source}>
              <Td>
                <Tag>{source.source}</Tag>
              </Td>
              <Td className="text-right tabular-nums">{source.count}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
