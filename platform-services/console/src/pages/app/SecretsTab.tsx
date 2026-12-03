import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { AppData } from '../AppPage';
import type { SecretsTabQuery } from './__generated__/SecretsTabQuery.graphql';

export function SecretsTab({ app }: { app: AppData }) {
  const data = useLazyLoadQuery<SecretsTabQuery>(
    graphql`
      query SecretsTabQuery($name: String!) {
        fluxApp(name: $name) {
          secrets {
            name
            namespace
            secretName
            store
            storeKind
            ready
            reason
            message
            refreshedAt
            refreshInterval
          }
        }
      }
    `,
    { name: app.name },
    { fetchPolicy: 'store-and-network' },
  );

  const secrets = data.fluxApp?.secrets ?? [];

  return (
    <Card>
      {secrets.length === 0 ? (
        <Empty>This app syncs no external secrets.</Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Secret</Th>
              <Th>Store</Th>
              <Th>State</Th>
              <Th>Last refresh</Th>
              <Th>Every</Th>
            </>
          }
        >
          {secrets.map((s) => (
            <tr key={`${s.namespace}/${s.name}`}>
              <Td>
                <div className="font-mono text-sm">{s.secretName}</div>
                <div className="text-xs text-muted">
                  {s.name !== s.secretName ? `${s.name} · ` : ''}in {s.namespace}
                </div>
              </Td>
              <Td>
                {s.store ? (
                  <span className="font-mono text-xs">{s.store}</span>
                ) : (
                  <span className="text-xs text-muted">generated</span>
                )}
                {s.storeKind && s.storeKind !== 'SecretStore' ? (
                  <Tag className="ml-1">{s.storeKind}</Tag>
                ) : null}
              </Td>
              <Td>
                <Pill health={s.ready ? 'ready' : 'degraded'}>
                  {s.reason ?? (s.ready ? 'synced' : 'not synced')}
                </Pill>
                {!s.ready && s.message ? (
                  <div className="mt-1 max-w-md text-xs text-bad">{s.message}</div>
                ) : null}
              </Td>
              <Td className="whitespace-nowrap" title={absolute(s.refreshedAt)}>
                {ago(s.refreshedAt)}
              </Td>
              <Td className="font-mono text-xs text-muted">{s.refreshInterval ?? '—'}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
