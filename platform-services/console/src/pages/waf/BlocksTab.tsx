import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery, useSubscription } from 'react-relay';
import { useSearchParams } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Card, Empty, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { BlocksTabQuery } from './__generated__/BlocksTabQuery.graphql';
import type { BlocksTabSubscription } from './__generated__/BlocksTabSubscription.graphql';
import { BlockState, IpLink, NoAccess, PinButton, UnblockButton } from './waf';

const PAGE = 50;

export function BlocksTab() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [draft, setDraft] = useState(query);
  const [shown, setShown] = useState(PAGE);
  const [bump, setBump] = useState(0);
  const refresh = () => setBump((n) => n + 1);

  const data = useLazyLoadQuery<BlocksTabQuery>(
    graphql`
      query BlocksTabQuery($query: String) {
        wafBlocks(query: $query) {
          blocks {
            id
            name
            cidr
            gateway
            reason
            createdBy
            automatic
            createdAt
            expiresAt
            enforced
            strikes
          }
          conflicts {
            source
            message
          }
        }
      }
    `,
    { query: query || null },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  const config = useMemo<GraphQLSubscriptionConfig<BlocksTabSubscription>>(
    () => ({
      subscription: graphql`
        subscription BlocksTabSubscription {
          wafBlocks {
            change
            block {
              id
              enforced
              strikes
              expiresAt
            }
          }
        }
      `,
      variables: {},
      onNext: (event) => {
        if (event?.wafBlocks.change !== 'UPDATED') {
          refresh();
        }
      },
    }),
    [],
  );
  useSubscription(config);

  if (!data.wafBlocks) {
    return <NoAccess />;
  }

  const { blocks, conflicts } = data.wafBlocks;

  const filter = (e: React.FormEvent) => {
    e.preventDefault();
    setShown(PAGE);
    setParams(draft ? { q: draft } : {});
  };

  return (
    <div className="space-y-4">
      {conflicts.length ? (
        <Card title="Policy conflicts" className="border-bad/40">
          <ul className="space-y-1 p-4 text-sm">
            {conflicts.map((c) => (
              <li key={`${c.source}-${c.message}`}>
                <Tag>{c.source}</Tag> <span className="text-bad">{c.message}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <div className="flex items-center gap-3">
        <form
          onSubmit={filter}
          className="flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm"
        >
          <Search className="size-4 text-muted" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Filter by CIDR"
            className="flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-muted"
          />
        </form>
        <span className="text-xs text-muted">
          {blocks.length} block{blocks.length === 1 ? '' : 's'} · live
        </span>
      </div>
      <Card>
        {blocks.length === 0 ? (
          <Empty>
            {query ? (
              <>
                No block matches <span className="font-mono">{query}</span>.
              </>
            ) : (
              'Nothing is blocked.'
            )}
          </Empty>
        ) : (
          <Table
            head={
              <>
                <Th>CIDR</Th>
                <Th>Gateway</Th>
                <Th>Reason</Th>
                <Th>Created</Th>
                <Th>Expires</Th>
                <Th>State</Th>
                <Th />
              </>
            }
          >
            {blocks.slice(0, shown).map((block) => (
              <tr key={block.id}>
                <Td>
                  <IpLink addr={block.cidr} />
                </Td>
                <Td>
                  <Tag>{block.gateway}</Tag>
                </Td>
                <Td>
                  <div>{block.reason || <span className="text-muted">—</span>}</div>
                  <div className="text-xs text-muted">
                    {block.automatic ? <Tag className="mr-1">auto</Tag> : null}
                    {block.createdBy || 'git'}
                  </div>
                </Td>
                <Td className="whitespace-nowrap" title={absolute(block.createdAt)}>
                  {ago(block.createdAt)}
                </Td>
                <Td className="whitespace-nowrap" title={absolute(block.expiresAt)}>
                  {block.expiresAt ? (
                    ago(block.expiresAt)
                  ) : (
                    <span className="text-muted">never</span>
                  )}
                </Td>
                <Td>
                  <BlockState enforced={block.enforced} strikes={block.strikes} />
                </Td>
                <Td className="text-right whitespace-nowrap">
                  <div className="inline-flex gap-1">
                    {block.automatic && block.expiresAt ? <PinButton name={block.name} /> : null}
                    <UnblockButton name={block.name} onDone={refresh} />
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        {blocks.length > shown ? (
          <div className="border-t border-line p-3 text-center">
            <button
              onClick={() => setShown((n) => n + PAGE)}
              className="text-sm text-accent hover:underline"
            >
              Show {Math.min(PAGE, blocks.length - shown)} more
            </button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
