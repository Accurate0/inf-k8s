import { GitMerge, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { graphql, useLazyLoadQuery, useSubscription } from 'react-relay';
import { Link } from 'react-router';
import type { GraphQLSubscriptionConfig } from 'relay-runtime';
import { Action } from '@/components/Action';
import { Card, Empty, External, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { FORGEJO } from '@/lib/links';
import { Table, Td, Th } from '../infra/parts';
import type { ActivityTabCronMutation } from './__generated__/ActivityTabCronMutation.graphql';
import type { ActivityTabMergeMutation } from './__generated__/ActivityTabMergeMutation.graphql';
import type { ActivityTabQuery } from './__generated__/ActivityTabQuery.graphql';
import type { ActivityTabSubscription } from './__generated__/ActivityTabSubscription.graphql';
import { MatchedRules, NoAccess } from './JanitorPage';

const runCron = graphql`
  mutation ActivityTabCronMutation {
    janitorRunCron
  }
`;

const mergeQueued = graphql`
  mutation ActivityTabMergeMutation {
    janitorMergeQueued
  }
`;

const FEED = 100;

type Evaluation = {
  readonly timestamp: string;
  readonly eventKind: string;
  readonly eventKey: string;
  readonly elapsedMs: number;
  readonly matchedRules: readonly {
    readonly name: string;
    readonly dryRun: boolean;
    readonly actions: readonly { readonly action: string; readonly ran: boolean }[];
  }[];
  readonly repository: { readonly fullName: string } | null | undefined;
  readonly pullRequest:
    | { readonly number: number; readonly repository: { readonly fullName: string } }
    | null
    | undefined;
  readonly fluxApp: { readonly name: string } | null | undefined;
};

export function ActivityTab() {
  const [live, setLive] = useState<Evaluation[]>([]);
  const [matchedOnly, setMatchedOnly] = useState(false);
  const data = useLazyLoadQuery<ActivityTabQuery>(
    graphql`
      query ActivityTabQuery {
        janitorHealth {
          service
          healthy
          error
        }
        janitorEvaluations {
          ...janitor_evaluation @relay(mask: false)
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  const config = useMemo<GraphQLSubscriptionConfig<ActivityTabSubscription>>(
    () => ({
      subscription: graphql`
        subscription ActivityTabSubscription {
          janitorEvaluations {
            ...janitor_evaluation @relay(mask: false)
          }
        }
      `,
      variables: {},
      onNext: (event) => {
        if (event) {
          setLive((current) => [event.janitorEvaluations, ...current].slice(0, FEED));
        }
      },
    }),
    [],
  );
  useSubscription(config);

  if (!data.janitorEvaluations) {
    return <NoAccess />;
  }

  const all = [...live, ...[...data.janitorEvaluations].reverse()].slice(0, FEED);
  const evaluations = matchedOnly ? all.filter((e) => e.matchedRules.length) : all;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {(data.janitorHealth ?? []).map((h) => (
          <Pill key={h.service} health={h.healthy ? 'ready' : 'degraded'}>
            <span title={h.error ?? undefined}>{h.service}</span>
          </Pill>
        ))}
        <div className="ml-auto flex gap-2">
          <Action<ActivityTabCronMutation>
            mutation={runCron}
            variables={{}}
            scope="janitor:action:run"
            done="Re-evaluating every open PR in the background"
          >
            <Play className="size-4" />
            Re-evaluate open PRs
          </Action>
          <Action<ActivityTabMergeMutation>
            mutation={mergeQueued}
            variables={{}}
            scope="janitor:action:run"
            done="Merging queued PRs in the background"
            confirm="Merge every PR labelled janitor/queued now?"
          >
            <GitMerge className="size-4" />
            Merge queued
          </Action>
        </div>
      </div>
      <Card
        title="Evaluations · live"
        actions={
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={matchedOnly}
              onChange={(e) => setMatchedOnly(e.target.checked)}
            />
            matched only
          </label>
        }
      >
        {evaluations.length === 0 ? (
          <Empty>No evaluations recorded on this replica yet.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>When</Th>
                <Th>Event</Th>
                <Th>Subject</Th>
                <Th>Rules and actions</Th>
                <Th className="text-right">Took</Th>
              </>
            }
          >
            {evaluations.map((e, i) => (
              <tr key={`${e.timestamp}-${e.eventKey}-${i}`}>
                <Td className="whitespace-nowrap" title={absolute(e.timestamp)}>
                  {ago(e.timestamp)}
                </Td>
                <Td>
                  <Tag>{e.eventKind}</Tag>
                </Td>
                <Td>
                  <Subject evaluation={e} />
                </Td>
                <Td>
                  <MatchedRules rules={e.matchedRules} />
                </Td>
                <Td className="text-right text-xs text-muted tabular-nums">{e.elapsedMs} ms</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}

function Subject({ evaluation: e }: { evaluation: Evaluation }) {
  if (e.pullRequest) {
    const { fullName } = e.pullRequest.repository;
    return (
      <External
        href={`${FORGEJO}/${fullName}/pulls/${e.pullRequest.number}`}
        className="font-mono text-xs"
      >
        {fullName}#{e.pullRequest.number}
      </External>
    );
  }

  if (e.fluxApp) {
    return (
      <Link
        to={`/apps/${e.fluxApp.name}`}
        className="font-mono text-xs text-accent hover:underline"
      >
        {e.fluxApp.name}
      </Link>
    );
  }

  if (e.repository) {
    return (
      <External href={`${FORGEJO}/${e.repository.fullName}`} className="font-mono text-xs">
        {e.repository.fullName}
      </External>
    );
  }

  return <span className="font-mono text-xs text-muted">{e.eventKey}</span>;
}
