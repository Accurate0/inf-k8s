import { FlaskConical, Play, X } from 'lucide-react';
import { Fragment, Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Button, Card, Empty, External, Pill, Spinner, Tag } from '@/components/ui';
import { useAction } from '@/lib/action';
import { confirmDialog } from '@/lib/dialog';
import { absolute, ago } from '@/lib/format';
import type { Health } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type { PullRequestsTabDryRunQuery } from './__generated__/PullRequestsTabDryRunQuery.graphql';
import type { PullRequestsTabEvaluateMutation } from './__generated__/PullRequestsTabEvaluateMutation.graphql';
import type { PullRequestsTabQuery } from './__generated__/PullRequestsTabQuery.graphql';
import { MatchedRules, NoAccess } from './JanitorPage';

const evaluatePr = graphql`
  mutation PullRequestsTabEvaluateMutation($owner: String!, $repo: String!, $number: Int!) {
    janitorEvaluatePr(owner: $owner, repo: $repo, number: $number)
  }
`;

type Pr = { owner: string; repo: string; number: number };

export function PullRequestsTab() {
  const [open, setOpen] = useState<string | null>(null);
  const data = useLazyLoadQuery<PullRequestsTabQuery>(
    graphql`
      query PullRequestsTabQuery {
        janitorRepositories {
          fullName
          url
          pullRequests(state: OPEN, limit: 50) {
            id
            number
            title
            author
            url
            headRef
            labels
            statuses {
              context
              state
              description
              url
            }
            janitorEvaluations {
              timestamp
              matchedRules {
                name
                dryRun
                actions {
                  action
                  ran
                }
              }
            }
          }
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.janitorRepositories) {
    return <NoAccess />;
  }

  const repositories = data.janitorRepositories;
  const total = repositories.reduce((n, r) => n + (r.pullRequests?.length ?? 0), 0);

  return (
    <div className="space-y-4">
      <p className="text-muted">
        {total} open pull request{total === 1 ? '' : 's'} across the {repositories.length}{' '}
        repositories janitor watches. A dry run shows which rules match now and what they would do,
        without doing it.
      </p>
      <Card>
        {total === 0 ? (
          <Empty>No open pull requests.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Pull request</Th>
                <Th>Author</Th>
                <Th>Checks</Th>
                <Th>Last evaluated</Th>
                <Th />
              </>
            }
          >
            {repositories.map((repository) =>
              (repository.pullRequests ?? []).map((pr) => {
                const [owner, repo] = repository.fullName.split('/');
                const target = { owner, repo, number: pr.number };
                const last = pr.janitorEvaluations.at(-1);
                const expanded = open === pr.id;
                return (
                  <Fragment key={pr.id}>
                    <tr>
                      <Td>
                        <External href={pr.url} icon={false} className="font-medium text-fg">
                          {pr.title}
                        </External>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                          <span className="font-mono">
                            {repository.fullName}#{pr.number}
                          </span>
                          {pr.headRef ? <Tag>{pr.headRef}</Tag> : null}
                          {pr.labels.map((label) => (
                            <Tag key={label} className="bg-accent/10 text-fg">
                              {label}
                            </Tag>
                          ))}
                        </div>
                      </Td>
                      <Td className="text-sm">{pr.author ?? '—'}</Td>
                      <Td>
                        <Checks statuses={pr.statuses ?? []} />
                      </Td>
                      <Td>
                        {last ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-xs text-muted" title={absolute(last.timestamp)}>
                              {ago(last.timestamp)}
                            </span>
                            <MatchedRules rules={last.matchedRules} />
                          </div>
                        ) : (
                          <span className="text-xs text-muted">not on this replica</span>
                        )}
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <Button
                            variant={expanded ? 'default' : 'ghost'}
                            onClick={() => setOpen(expanded ? null : pr.id)}
                          >
                            {expanded ? (
                              <X className="size-3.5" />
                            ) : (
                              <FlaskConical className="size-3.5" />
                            )}
                            Dry run
                          </Button>
                          <EvaluateButton pr={target} />
                        </div>
                      </Td>
                    </tr>
                    {expanded ? (
                      <tr>
                        <Td colSpan={5} className="bg-subtle/40">
                          <Suspense fallback={<Spinner label="Dry running…" />}>
                            <DryRun pr={target} />
                          </Suspense>
                        </Td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              }),
            )}
          </Table>
        )}
      </Card>
    </div>
  );
}

export function EvaluateButton({ pr }: { pr: Pr }) {
  const evaluate = useAction<PullRequestsTabEvaluateMutation>(evaluatePr, 'janitor:action:run');
  const name = `${pr.owner}/${pr.repo}#${pr.number}`;

  return (
    <Button
      variant="primary"
      busy={evaluate.busy}
      disabled={!evaluate.allowed}
      title={evaluate.denied ?? 'Run the matching rules for real'}
      onClick={async () => {
        if (
          !(await confirmDialog(`Run janitor's rules for real on ${name}?`, { action: 'Evaluate' }))
        ) {
          return;
        }
        evaluate.run(pr, `Evaluating ${name}; watch Activity`);
      }}
    >
      <Play className="size-3.5" />
      Evaluate
    </Button>
  );
}

export function DryRun({ pr }: { pr: Pr }) {
  const data = useLazyLoadQuery<PullRequestsTabDryRunQuery>(
    graphql`
      query PullRequestsTabDryRunQuery($owner: String!, $repo: String!, $number: Int!) {
        janitorDryRun(owner: $owner, repo: $repo, number: $number) {
          name
          dryRun
          actions {
            action
            ran
          }
        }
      }
    `,
    pr,
    { fetchPolicy: 'network-only' },
  );

  return data.janitorDryRun ? (
    <div className="py-1">
      <p className="mb-1.5 text-xs text-muted">Would run now:</p>
      <MatchedRules rules={data.janitorDryRun} />
    </div>
  ) : (
    <Empty>The graph returned nothing for this pull request.</Empty>
  );
}

const STATUS_HEALTH: Record<string, Health> = {
  success: 'ready',
  pending: 'progressing',
  failure: 'degraded',
  error: 'degraded',
  warning: 'progressing',
};

export function Checks({
  statuses,
}: {
  statuses: readonly {
    readonly context: string;
    readonly state: string;
    readonly description: string | null | undefined;
    readonly url: string | null | undefined;
  }[];
}) {
  if (statuses.length === 0) {
    return <span className="text-xs text-muted">none</span>;
  }

  return (
    <div className="flex max-w-sm flex-wrap gap-1">
      {statuses.map((status) => {
        const pill = (
          <Pill health={STATUS_HEALTH[status.state] ?? 'unknown'}>{status.context}</Pill>
        );
        return status.url ? (
          <a
            key={status.context}
            href={status.url}
            target="_blank"
            rel="noreferrer"
            title={status.description ?? status.state}
          >
            {pill}
          </a>
        ) : (
          <span key={status.context} title={status.description ?? status.state}>
            {pill}
          </span>
        );
      })}
    </div>
  );
}
