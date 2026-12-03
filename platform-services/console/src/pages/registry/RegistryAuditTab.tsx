import { useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery, useSubscription } from 'react-relay';
import { Link } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Card, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { RegistryAuditTabQuery } from './__generated__/RegistryAuditTabQuery.graphql';
import type { RegistryAuditTabSubscription } from './__generated__/RegistryAuditTabSubscription.graphql';
import { NoAccess } from './RegistryPage';

type Entry = {
  readonly id: string;
  readonly at: string;
  readonly actor: string;
  readonly actorKind: string;
  readonly action: string;
  readonly packageName: string | null | undefined;
  readonly version: string | null | undefined;
  readonly detail: unknown;
};

// every CI job mints and revokes a short-lived harbor robot; that's noise next to publishes
const CHURN = new Set(['harbor.token', 'harbor.revoke']);

const detailText = (detail: unknown) =>
  detail == null || (typeof detail === 'object' && Object.keys(detail).length === 0)
    ? '—'
    : JSON.stringify(detail);

export function RegistryAuditTab() {
  const [live, setLive] = useState<Entry[]>([]);
  const [churn, setChurn] = useState(false);
  const data = useLazyLoadQuery<RegistryAuditTabQuery>(
    graphql`
      query RegistryAuditTabQuery {
        registryAudit(limit: 200) {
          id
          at
          actor
          actorKind
          action
          packageName
          version
          detail
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  const config = useMemo<GraphQLSubscriptionConfig<RegistryAuditTabSubscription>>(
    () => ({
      subscription: graphql`
        subscription RegistryAuditTabSubscription {
          registryAudit {
            id
            at
            actor
            actorKind
            action
            packageName
            version
            detail
          }
        }
      `,
      variables: {},
      onNext: (event) => {
        if (event) {
          setLive((current) => [event.registryAudit, ...current]);
        }
      },
    }),
    [],
  );
  useSubscription(config);

  if (!data.registryAudit) {
    return <NoAccess scope="registry:audit:read" />;
  }

  const seen = new Set(live.map((e) => e.id));
  const entries = [...live, ...data.registryAudit.filter((e) => !seen.has(e.id))].filter(
    (e) => churn || !CHURN.has(e.action),
  );

  return (
    <Card
      title="Audit · live"
      actions={
        <label className="flex items-center gap-1.5 text-xs text-muted">
          <input type="checkbox" checked={churn} onChange={(e) => setChurn(e.target.checked)} />
          CI harbor credentials
        </label>
      }
    >
      {entries.length === 0 ? (
        <Empty>Nothing recorded yet.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>When</Th>
              <Th>Actor</Th>
              <Th>Action</Th>
              <Th>Package</Th>
              <Th>Detail</Th>
            </>
          }
        >
          {entries.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap" title={absolute(e.at)}>
                {ago(e.at)}
              </Td>
              <Td className="text-sm">
                {e.actor} <Tag>{e.actorKind}</Tag>
              </Td>
              <Td>
                <Tag>{e.action.replace(/_/g, ' ')}</Tag>
              </Td>
              <Td>
                {e.packageName ? (
                  <Link
                    to={`/registry/${encodeURIComponent(e.packageName)}`}
                    className="font-mono text-accent hover:underline"
                  >
                    {e.packageName}
                    {e.version ? `@${e.version}` : ''}
                  </Link>
                ) : (
                  '—'
                )}
              </Td>
              <Td
                className="max-w-xl truncate font-mono text-xs text-muted"
                title={detailText(e.detail)}
              >
                {detailText(e.detail)}
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
