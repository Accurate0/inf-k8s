import { RefreshCw, Search } from 'lucide-react';
import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Button, Card, Empty, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { ModelsTabQuery } from './__generated__/ModelsTabQuery.graphql';
import type { ModelsTabSyncMutation } from './__generated__/ModelsTabSyncMutation.graphql';
import { NoAccess } from './AiPage';

const syncPrices = graphql`
  mutation ModelsTabSyncMutation {
    aiGatewaySyncPrices
  }
`;

const per = (n: number | null | undefined) => (n == null ? '—' : `$${n.toFixed(2)}`);

export function ModelsTab() {
  const [bump, setBump] = useState(0);
  const [filter, setFilter] = useState('');
  const sync = useAction<ModelsTabSyncMutation>(syncPrices, 'ai-gateway:price:write');
  const data = useLazyLoadQuery<ModelsTabQuery>(
    graphql`
      query ModelsTabQuery {
        aiGatewayModels {
          id
          name
          provider
          price {
            inputUsdPerMtok
            outputUsdPerMtok
            cachedUsdPerMtok
            updatedAt
          }
        }
      }
    `,
    {},
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  if (!data.aiGatewayModels) {
    return <NoAccess scope="ai-gateway:model:read" />;
  }

  const models = data.aiGatewayModels
    .filter((m) => `${m.provider}/${m.name}`.includes(filter.trim()))
    .sort((a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <label className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm">
          <Search className="size-4 text-muted" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter models"
            className="flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-muted"
          />
        </label>
        <span className="text-xs text-muted">Prices are USD per million tokens, synced daily.</span>
        <Button
          className="ml-auto"
          busy={sync.busy}
          disabled={!sync.allowed}
          title={sync.denied}
          onClick={() => sync.run({}, 'Synced prices', () => setBump((n) => n + 1))}
        >
          <RefreshCw className="size-4" />
          Sync prices now
        </Button>
      </div>
      <Card>
        {models.length === 0 ? (
          <Empty>No models.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Model</Th>
                <Th>Provider</Th>
                <Th className="text-right">Input</Th>
                <Th className="text-right">Output</Th>
                <Th className="text-right">Cached input</Th>
                <Th>Price updated</Th>
              </>
            }
          >
            {models.map((m) => (
              <tr key={m.id}>
                <Td className="font-mono text-xs">{m.name}</Td>
                <Td>
                  <Tag>{m.provider}</Tag>
                </Td>
                <Td className="text-right font-mono text-xs tabular-nums">
                  {per(m.price?.inputUsdPerMtok)}
                </Td>
                <Td className="text-right font-mono text-xs tabular-nums">
                  {per(m.price?.outputUsdPerMtok)}
                </Td>
                <Td className="text-right font-mono text-xs tabular-nums">
                  {per(m.price?.cachedUsdPerMtok)}
                </Td>
                <Td className="whitespace-nowrap" title={absolute(m.price?.updatedAt)}>
                  {m.price ? ago(m.price.updatedAt) : <span className="text-warn">no price</span>}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
