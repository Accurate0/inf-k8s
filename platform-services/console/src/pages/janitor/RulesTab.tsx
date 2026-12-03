import { graphql, useLazyLoadQuery } from 'react-relay';
import { Card, Empty, Pill, Tag } from '@/components/ui';
import { forgejoDir } from '@/lib/links';
import type { Health } from '@/lib/status';
import { Table, Td, Th } from '../infra/parts';
import type { RulesTabQuery } from './__generated__/RulesTabQuery.graphql';
import { NoAccess } from './JanitorPage';

const ENABLED: Record<string, { health: Health; label: string }> = {
  true: { health: 'ready', label: 'enabled' },
  false: { health: 'suspended', label: 'disabled' },
  dry_run: { health: 'progressing', label: 'dry run' },
};

export function RulesTab() {
  const data = useLazyLoadQuery<RulesTabQuery>(
    graphql`
      query RulesTabQuery {
        janitorRules {
          id
          name
          enabled
          priority
          dependsOn
        }
      }
    `,
    {},
    { fetchPolicy: 'store-and-network' },
  );

  if (!data.janitorRules) {
    return <NoAccess />;
  }

  const rules = [...data.janitorRules].sort((a, b) => a.priority - b.priority);

  return (
    <div className="space-y-4">
      <p className="text-muted">
        Rules live in{' '}
        <a
          href={forgejoDir('platform-services/janitor-bot/rules')}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-accent hover:underline"
        >
          platform-services/janitor-bot/rules
        </a>
        , evaluated in priority order.
      </p>
      <Card>
        {rules.length === 0 ? (
          <Empty>No rules loaded.</Empty>
        ) : (
          <Table
            head={
              <>
                <Th className="text-right">Priority</Th>
                <Th>Rule</Th>
                <Th>State</Th>
                <Th>Depends on</Th>
              </>
            }
          >
            {rules.map((rule) => {
              const state = ENABLED[rule.enabled] ?? {
                health: 'unknown' as Health,
                label: rule.enabled,
              };
              return (
                <tr key={rule.id}>
                  <Td className="text-right tabular-nums text-muted">{rule.priority}</Td>
                  <Td className="font-mono text-sm">{rule.name}</Td>
                  <Td>
                    <Pill health={state.health}>{state.label}</Pill>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {rule.dependsOn.length ? (
                        rule.dependsOn.map((d) => <Tag key={d}>{d}</Tag>)
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
    </div>
  );
}
