import { graphql, useLazyLoadQuery } from 'react-relay';
import { Link, useSearchParams } from 'react-router';
import { Card, Empty, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { WorkflowsTabQuery } from './__generated__/WorkflowsTabQuery.graphql';
import { IpLink, ModeTag, NoAccess } from './waf';

export function WorkflowsTab() {
  const [params] = useSearchParams();
  const selected = params.get('workflow');
  const data = useLazyLoadQuery<WorkflowsTabQuery>(
    graphql`
      query WorkflowsTabQuery($workflow: String) {
        wafWorkflows(workflow: $workflow) {
          cooldown
          workflows {
            id
            name
            enabled
            tier
            window
            duration
            gateway
            reason
            signals
            scorecard {
              decisions
              cidrs
              agreement
              unblocked
            }
          }
          decisions {
            at
            workflow
            cidr
            detections
            mode
            outcome
          }
        }
      }
    `,
    { workflow: selected },
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.wafWorkflows) {
    return <NoAccess />;
  }

  const { workflows, decisions, cooldown } = data.wafWorkflows;

  return (
    <div className="space-y-4">
      <p className="text-muted">
        Evaluated on every resync. A <Tag>dry-run</Tag> workflow records what it would block without
        blocking. Unblocking by hand keeps workflows off that CIDR for {cooldown}. The scorecard
        covers 30 days: <strong className="text-fg">agreement</strong> counts CIDRs an active
        workflow also decided on, <strong className="text-fg">unblocked</strong> counts blocks
        reversed by hand.
      </p>
      <Card title="Workflows">
        {workflows.length === 0 ? (
          <Empty>No workflows are configured.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th>Workflow</Th>
                <Th>State</Th>
                <Th>Tier</Th>
                <Th>Window</Th>
                <Th>Blocks for</Th>
                <Th>Signals</Th>
                <Th className="text-right">Decisions</Th>
                <Th className="text-right">CIDRs</Th>
                <Th className="text-right">Agreement</Th>
                <Th className="text-right">Unblocked</Th>
              </>
            }
          >
            {workflows.map((w) => (
              <tr key={w.id} className={cn(selected === w.name && 'bg-accent/5')}>
                <Td>
                  <Link
                    to={selected === w.name ? '?' : `?workflow=${encodeURIComponent(w.name)}`}
                    className="font-mono text-accent hover:underline"
                    title={w.reason}
                  >
                    {w.name}
                  </Link>
                  <div className="text-xs text-muted">{w.gateway}</div>
                </Td>
                <Td>
                  <ModeTag mode={w.enabled} />
                </Td>
                <Td>{w.tier}</Td>
                <Td>{w.window}</Td>
                <Td>{w.duration}</Td>
                <Td>
                  <div className="flex flex-wrap gap-1">
                    {w.signals.map((s) => (
                      <Tag key={s}>{s}</Tag>
                    ))}
                  </div>
                </Td>
                <Td className="text-right tabular-nums">{w.scorecard?.decisions ?? '—'}</Td>
                <Td className="text-right tabular-nums">{w.scorecard?.cidrs ?? '—'}</Td>
                <Td className="text-right tabular-nums">{w.scorecard?.agreement ?? '—'}</Td>
                <Td
                  className={cn(
                    'text-right tabular-nums',
                    (w.scorecard?.unblocked ?? 0) > 0 && 'text-warn',
                  )}
                >
                  {w.scorecard?.unblocked ?? '—'}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Card
        title={selected ? `Decisions by ${selected}` : 'Recent decisions'}
        actions={
          selected ? (
            <Link to="?" className="text-xs text-accent hover:underline">
              all workflows
            </Link>
          ) : null
        }
      >
        <Decisions decisions={decisions} />
      </Card>
    </div>
  );
}

export function Decisions({
  decisions,
}: {
  decisions: readonly {
    readonly at: string;
    readonly workflow: string;
    readonly cidr: string;
    readonly detections: number;
    readonly mode: string;
    readonly outcome: string;
  }[];
}) {
  if (decisions.length === 0) {
    return <Empty>No workflow decisions.</Empty>;
  }

  return (
    <Table
      head={
        <>
          <Th>When</Th>
          <Th>Workflow</Th>
          <Th>CIDR</Th>
          <Th className="text-right">Detections</Th>
          <Th>Mode</Th>
          <Th>Outcome</Th>
        </>
      }
    >
      {decisions.map((d) => (
        <tr key={`${d.at}-${d.workflow}-${d.cidr}`}>
          <Td className="whitespace-nowrap" title={absolute(d.at)}>
            {ago(d.at)}
          </Td>
          <Td className="font-mono text-xs">{d.workflow}</Td>
          <Td>
            <IpLink addr={d.cidr} />
          </Td>
          <Td className="text-right tabular-nums">{d.detections}</Td>
          <Td>
            <ModeTag mode={d.mode} />
          </Td>
          <Td>{d.outcome}</Td>
        </tr>
      ))}
    </Table>
  );
}
