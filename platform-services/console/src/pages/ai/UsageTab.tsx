import { useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery, useSubscription } from 'react-relay';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { UsageTabQuery } from './__generated__/UsageTabQuery.graphql';
import type { UsageTabSubscription } from './__generated__/UsageTabSubscription.graphql';
import { NoAccess } from './AiPage';

const WINDOWS = ['24h', '7d', '30d'] as const;
const FEED = 50;

const usd = (n: number) => (n === 0 ? '$0' : n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`);

const tokens = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}k`
      : `${n}`;

type Event = {
  readonly id: string;
  readonly keyName: string;
  readonly requestedModel: string;
  readonly resolvedModel: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly latencyMs: number;
  readonly status: number;
  readonly costUsd: number;
  readonly cacheHit: boolean;
  readonly createdAt: string;
};

export function UsageTab() {
  const [since, setSince] = useState<(typeof WINDOWS)[number]>('7d');
  const [live, setLive] = useState<Event[]>([]);
  const data = useLazyLoadQuery<UsageTabQuery>(
    graphql`
      query UsageTabQuery($since: String!) {
        aiGatewayUsage(since: $since) {
          keyName
          model
          requests
          cacheHits
          inputTokens
          outputTokens
          costUsd
        }
        aiGatewayUsageEvents(limit: 50) {
          id
          keyName
          requestedModel
          resolvedModel
          inputTokens
          outputTokens
          latencyMs
          status
          costUsd
          cacheHit
          createdAt
        }
      }
    `,
    { since },
    { fetchPolicy: 'store-and-network' },
  );

  const config = useMemo<GraphQLSubscriptionConfig<UsageTabSubscription>>(
    () => ({
      subscription: graphql`
        subscription UsageTabSubscription {
          aiGatewayUsage {
            id
            keyName
            requestedModel
            resolvedModel
            inputTokens
            outputTokens
            latencyMs
            status
            costUsd
            cacheHit
            createdAt
          }
        }
      `,
      variables: {},
      onNext: (event) => {
        if (event) {
          setLive((current) => [event.aiGatewayUsage, ...current].slice(0, FEED));
        }
      },
    }),
    [],
  );
  useSubscription(config);

  if (!data.aiGatewayUsage) {
    return <NoAccess scope="ai-gateway:usage:read" />;
  }

  const rows = [...data.aiGatewayUsage].sort((a, b) => b.costUsd - a.costUsd);
  const totals = rows.reduce(
    (sum, r) => ({
      requests: sum.requests + r.requests,
      cacheHits: sum.cacheHits + r.cacheHits,
      tokens: sum.tokens + r.inputTokens + r.outputTokens,
      cost: sum.cost + r.costUsd,
    }),
    { requests: 0, cacheHits: 0, tokens: 0, cost: 0 },
  );
  const maxCost = Math.max(...rows.map((r) => r.costUsd), 0);

  const seen = new Set(live.map((e) => e.id));
  const feed = [...live, ...(data.aiGatewayUsageEvents ?? []).filter((e) => !seen.has(e.id))].slice(
    0,
    FEED,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border border-line bg-panel p-0.5">
          {WINDOWS.map((w) => (
            <button
              key={w}
              onClick={() => setSince(w)}
              className={cn(
                'rounded px-2.5 py-1 text-xs',
                since === w ? 'bg-subtle font-medium text-fg' : 'text-muted hover:text-fg',
              )}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Spend" value={usd(totals.cost)} />
        <Stat label="Requests" value={totals.requests.toLocaleString()} />
        <Stat label="Tokens" value={tokens(totals.tokens)} />
        <Stat
          label="Cache hit rate"
          value={
            totals.requests ? `${Math.round((totals.cacheHits / totals.requests) * 100)}%` : '—'
          }
        />
      </div>
      <Card title={`By key and model, last ${since}`}>
        {rows.length === 0 ? (
          <Empty>No requests in this window.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Key</Th>
                <Th>Model</Th>
                <Th className="text-right">Requests</Th>
                <Th className="text-right">Cache hits</Th>
                <Th className="text-right">Input</Th>
                <Th className="text-right">Output</Th>
                <Th>Spend</Th>
              </>
            }
          >
            {rows.map((r) => (
              <tr key={`${r.keyName}/${r.model}`}>
                <Td>{r.keyName}</Td>
                <Td className="font-mono text-xs">{r.model}</Td>
                <Td className="text-right tabular-nums">{r.requests.toLocaleString()}</Td>
                <Td className="text-right tabular-nums">{r.cacheHits.toLocaleString()}</Td>
                <Td className="text-right tabular-nums">{tokens(r.inputTokens)}</Td>
                <Td className="text-right tabular-nums">{tokens(r.outputTokens)}</Td>
                <Td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${maxCost ? (r.costUsd / maxCost) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums">{usd(r.costUsd)}</span>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card title="Recent requests · live">
        {feed.length === 0 ? (
          <Empty>No requests yet.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>When</Th>
                <Th>Key</Th>
                <Th>Model</Th>
                <Th>Status</Th>
                <Th className="text-right">Tokens in / out</Th>
                <Th className="text-right">Latency</Th>
                <Th className="text-right">Cost</Th>
              </>
            }
          >
            {feed.map((e) => (
              <tr key={e.id}>
                <Td className="whitespace-nowrap" title={absolute(e.createdAt)}>
                  {ago(e.createdAt)}
                </Td>
                <Td>{e.keyName}</Td>
                <Td className="font-mono text-xs">
                  {e.resolvedModel}
                  {e.requestedModel !== e.resolvedModel ? (
                    <span className="text-muted"> ← {e.requestedModel}</span>
                  ) : null}
                </Td>
                <Td>
                  <Pill health={e.status < 400 ? 'ready' : 'degraded'}>{e.status}</Pill>
                  {e.cacheHit ? <Tag className="ml-1">cached</Tag> : null}
                </Td>
                <Td className="text-right tabular-nums">
                  {tokens(e.inputTokens)} / {tokens(e.outputTokens)}
                </Td>
                <Td className="text-right tabular-nums">{e.latencyMs.toLocaleString()} ms</Td>
                <Td className="text-right font-mono text-xs tabular-nums">{usd(e.costUsd)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <Card>
    <div className="p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  </Card>
);
