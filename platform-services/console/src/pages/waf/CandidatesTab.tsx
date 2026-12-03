import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Tag } from '@/components/ui';
import { usePoll } from '@/lib/infra';
import { Table, Td, Th } from '../infra/parts';
import type { CandidatesTabQuery } from './__generated__/CandidatesTabQuery.graphql';
import { BlockForm, IpLink, NoAccess } from './waf';

export function CandidatesTab() {
  const poll = usePoll();
  const [bump, setBump] = useState(0);
  const data = useLazyLoadQuery<CandidatesTabQuery>(
    graphql`
      query CandidatesTabQuery {
        wafCandidates {
          window
          actionable {
            clientIp
            detections
          }
          protected {
            clientIp
            detections
            protectedBy
          }
          blocked {
            clientIp
            detections
          }
        }
      }
    `,
    {},
    { fetchKey: `${poll}-${bump}`, fetchPolicy: 'store-and-network' },
  );

  if (!data.wafCandidates) {
    return <NoAccess />;
  }

  const { window, actionable, protected: shielded, blocked } = data.wafCandidates;
  const refresh = () => setBump((n) => n + 1);

  return (
    <div className="space-y-4">
      <p className="text-muted">Clients ranked by Coraza detections over the last {window}.</p>
      {!actionable.length && !shielded.length && !blocked.length ? (
        <Card>
          <Empty>No detections in this window.</Empty>
        </Card>
      ) : null}
      {actionable.length ? (
        <Card title={`Actionable (${actionable.length})`}>
          <Table
            head={
              <>
                <Th>Client IP</Th>
                <Th className="text-right">Detections</Th>
                <Th>Block</Th>
              </>
            }
          >
            {actionable.map((row) => (
              <tr key={row.clientIp}>
                <Td>
                  <IpLink addr={row.clientIp} />
                </Td>
                <Td className="text-right tabular-nums">{row.detections}</Td>
                <Td>
                  <BlockForm cidr={row.clientIp} onDone={refresh} />
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
      {shielded.length ? (
        <Card title={`Protected (${shielded.length})`}>
          <p className="px-4 pt-3 text-xs text-muted">
            In an allowlisted range, so blocking is refused.
          </p>
          <Table
            head={
              <>
                <Th>Client IP</Th>
                <Th className="text-right">Detections</Th>
                <Th>Protected by</Th>
              </>
            }
          >
            {shielded.map((row) => (
              <tr key={row.clientIp}>
                <Td>
                  <IpLink addr={row.clientIp} />
                </Td>
                <Td className="text-right tabular-nums">{row.detections}</Td>
                <Td>{row.protectedBy ? <Tag>{row.protectedBy}</Tag> : '—'}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
      {blocked.length ? (
        <Card title={`Already blocked (${blocked.length})`}>
          <Table
            head={
              <>
                <Th>Client IP</Th>
                <Th className="text-right">Detections</Th>
              </>
            }
          >
            {blocked.map((row) => (
              <tr key={row.clientIp}>
                <Td>
                  <IpLink addr={row.clientIp} />
                </Td>
                <Td className="text-right tabular-nums">{row.detections}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
    </div>
  );
}
