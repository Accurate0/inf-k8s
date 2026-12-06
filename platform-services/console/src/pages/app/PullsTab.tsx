import { FlaskConical, X } from 'lucide-react';
import { Fragment, Suspense, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { Button, Card, Empty, External, Spinner, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import { MatchedRules } from '../janitor/JanitorPage';
import { Checks, DryRun, EvaluateButton } from '../janitor/PullRequestsTab';
import type { AppData } from '../AppPage';
import type { PullsTabQuery } from './__generated__/PullsTabQuery.graphql';

export function PullsTab({ app }: { app: AppData }) {
  const [open, setOpen] = useState<string | null>(null);
  const data = useLazyLoadQuery<PullsTabQuery>(
    graphql`
      query PullsTabQuery($name: String!) {
        fluxApp(name: $name) {
          pullRequests {
            id
            number
            title
            author
            url
            headRef
            labels
            repository {
              fullName
            }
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
    { name: app.name },
    { fetchPolicy: 'store-and-network' },
  );

  const pulls = data.fluxApp?.pullRequests ?? [];

  return (
    <Card>
      {pulls.length === 0 ? (
        <Empty>
          No open pull requests {app.source?.repository ? 'in its repository' : 'touch this app'}.
        </Empty>
      ) : (
        <Table
          head={
            <>
              <Th>Pull request</Th>
              <Th>Author</Th>
              <Th>Checks</Th>
              <Th>Janitor</Th>
              <Th />
            </>
          }
        >
          {pulls.map((pr) => {
            const [owner = '', repo = ''] = pr.repository.fullName.split('/');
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
                        {pr.repository.fullName}#{pr.number}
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
                      <span className="text-xs text-muted">not evaluated</span>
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
          })}
        </Table>
      )}
    </Card>
  );
}
