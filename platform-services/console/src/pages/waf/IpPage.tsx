import { useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useParams } from 'react-router';
import { Card, Empty, Field, Pill, Tag } from '@/components/ui';
import { absolute, ago } from '@/lib/format';
import { Table, Td, Th } from '../infra/parts';
import type { IpPageQuery } from './__generated__/IpPageQuery.graphql';
import { AuditRows } from './AuditTab';
import { WafHeader } from './WafPage';
import {
  AllowForm,
  NoAccess,
  BlockForm,
  BlockState,
  PinButton,
  Severity,
  UnblockButton,
} from './waf';
import { Decisions } from './WorkflowsTab';

export function IpPage() {
  const { addr = '' } = useParams();
  const [bump, setBump] = useState(0);
  const refresh = () => setBump((n) => n + 1);
  const data = useLazyLoadQuery<IpPageQuery>(
    graphql`
      query IpPageQuery($addr: String!) {
        wafIp(addr: $addr) {
          clientIp
          cidr
          window
          strikes
          protectedBy
          enrichment {
            hostname
            asn
            org
            prefix
            country
          }
          block {
            id
            name
            cidr
            gateway
            reason
            createdBy
            automatic
            expiresAt
            enforced
            strikes
          }
          rules {
            ruleId
            ruleMsg
            severity
            count
            ignored
          }
          uris {
            uri
            count
          }
          decisions {
            at
            workflow
            cidr
            detections
            mode
            outcome
          }
          audit {
            at
            actor
            action
            target
            detail
          }
          lines
        }
      }
    `,
    { addr },
    { fetchKey: bump, fetchPolicy: 'store-and-network' },
  );

  const ip = data.wafIp;

  if (!ip) {
    return <NoAccess />;
  }

  const facts = ip.enrichment;

  return (
    <div>
      <WafHeader title={<span className="font-mono">{ip.clientIp}</span>} crumb />
      <div className="mx-auto max-w-[1600px] space-y-4 p-6">
        <Card>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 p-4 md:grid-cols-5">
            <Field label="Status">
              {ip.block ? (
                <Pill health="degraded">blocked</Pill>
              ) : ip.protectedBy ? (
                <Pill health="ready">protected</Pill>
              ) : (
                <Pill health="unknown">not blocked</Pill>
              )}
            </Field>
            <Field label="Strikes">{ip.strikes}</Field>
            <Field label="Hostname">
              {facts?.hostname ?? <span className="text-muted">none</span>}
            </Field>
            <Field label="Network">
              {facts?.asn ? (
                <>
                  <span className="font-mono">{facts.asn}</span> {facts.org}
                </>
              ) : (
                <span className="text-muted">{facts ? 'unavailable' : 'enrichment disabled'}</span>
              )}
            </Field>
            <Field label="Prefix">
              {facts?.prefix ? (
                <>
                  <span className="font-mono">{facts.prefix}</span> {facts.country}
                </>
              ) : (
                <span className="text-muted">—</span>
              )}
            </Field>
          </dl>
          <div className="space-y-3 border-t border-line p-4">
            {ip.protectedBy ? (
              <p className="text-sm text-muted">
                Never blocked: covered by <Tag>{ip.protectedBy}</Tag>.
              </p>
            ) : null}
            {ip.block ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span>
                  Blocked as <span className="font-mono">{ip.block.cidr}</span> on{' '}
                  <Tag>{ip.block.gateway}</Tag> by {ip.block.createdBy || 'git'}
                  {ip.block.reason ? ` — ${ip.block.reason}` : ''}.
                  {ip.block.expiresAt ? (
                    <span title={absolute(ip.block.expiresAt)}>
                      {' '}
                      Expires {ago(ip.block.expiresAt)}.
                    </span>
                  ) : null}
                </span>
                <BlockState enforced={ip.block.enforced} strikes={ip.block.strikes} />
                <div className="ml-auto flex gap-1">
                  {ip.block.automatic && ip.block.expiresAt ? (
                    <PinButton name={ip.block.name} onDone={refresh} />
                  ) : null}
                  <UnblockButton name={ip.block.name} onDone={refresh} />
                </div>
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              {ip.block || ip.protectedBy ? null : (
                <BlockForm cidr={ip.clientIp} label="Block this client" onDone={refresh} />
              )}
              {ip.protectedBy ? null : <AllowForm cidr={ip.cidr} onDone={refresh} />}
            </div>
          </div>
        </Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title={`Rules matched · last ${ip.window}`}>
            {ip.rules.length === 0 ? (
              <Empty>No rule matches in this window.</Empty>
            ) : (
              <Table
                head={
                  <>
                    <Th>Rule</Th>
                    <Th>Message</Th>
                    <Th>Severity</Th>
                    <Th className="text-right">Count</Th>
                  </>
                }
              >
                {ip.rules.map((rule) => (
                  <tr key={rule.ruleId}>
                    <Td className="whitespace-nowrap">
                      <span className="font-mono">{rule.ruleId}</span>
                      {rule.ignored ? <Tag className="ml-1">ignored</Tag> : null}
                    </Td>
                    <Td>{rule.ruleMsg}</Td>
                    <Td>
                      <Severity severity={rule.severity} />
                    </Td>
                    <Td className="text-right tabular-nums">{rule.count}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
          <Card title="Paths probed">
            {ip.uris.length === 0 ? (
              <Empty>No URIs recorded in this window.</Empty>
            ) : (
              <Table
                head={
                  <>
                    <Th>URI</Th>
                    <Th className="text-right">Count</Th>
                  </>
                }
              >
                {ip.uris.map((hit) => (
                  <tr key={hit.uri}>
                    <Td className="font-mono text-xs break-all">{hit.uri}</Td>
                    <Td className="text-right tabular-nums">{hit.count}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>
        <Card title="Workflow decisions">
          <Decisions decisions={ip.decisions} />
        </Card>
        <Card title="Operator actions">
          {ip.audit.length === 0 ? (
            <Empty>Nobody has acted on this client by hand.</Empty>
          ) : (
            <AuditRows entries={ip.audit} />
          )}
        </Card>
        <Card title="Recent detections">
          {ip.lines.length === 0 ? (
            <Empty>No log lines in this window.</Empty>
          ) : (
            <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed">
              {ip.lines.join('\n')}
            </pre>
          )}
        </Card>
      </div>
    </div>
  );
}
