import { Suspense } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ActivityTab } from './ActivityTab';
import { PullRequestsTab } from './PullRequestsTab';
import { RulesTab } from './RulesTab';
import { ToolsTab } from './ToolsTab';

const TABS = [
  { id: 'activity', label: 'Activity' },
  { id: 'pulls', label: 'Pull requests' },
  { id: 'rules', label: 'Rules' },
  { id: 'tools', label: 'Tools' },
] as const;

export function JanitorPage() {
  const { tab = 'activity' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/janitor" replace />;
  }

  return (
    <div>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1600px] px-6 pt-5">
          <h1 className="text-xl font-semibold tracking-tight">Janitor</h1>
          <nav className="mt-4 -mb-px flex gap-1">
            {TABS.map((t) => (
              <NavLink
                key={t.id}
                to={t.id === 'activity' ? '/janitor' : `/janitor/${t.id}`}
                end
                className={cn(
                  'border-b-2 px-3 py-2 text-sm',
                  tab === t.id
                    ? 'border-accent font-medium text-fg'
                    : 'border-transparent text-muted hover:text-fg',
                )}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'activity' && <ActivityTab />}
            {tab === 'pulls' && <PullRequestsTab />}
            {tab === 'rules' && <RulesTab />}
            {tab === 'tools' && <ToolsTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export const NoAccess = () => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>janitor:rule:read</Tag> scope.
    </Empty>
  </Card>
);

export const MatchedRules = ({
  rules,
}: {
  rules: readonly {
    readonly name: string;
    readonly dryRun: boolean;
    readonly actions: readonly { readonly action: string; readonly ran: boolean }[];
  }[];
}) =>
  rules.length === 0 ? (
    <span className="text-xs text-muted">no rule matched</span>
  ) : (
    <ul className="space-y-1">
      {rules.map((rule) => (
        <li key={rule.name} className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-mono">{rule.name}</span>
          {rule.dryRun ? <Tag className="text-warn">dry run</Tag> : null}
          {rule.actions.map((a, i) => (
            <Tag key={i} className={a.ran ? 'text-ok' : undefined}>
              {a.ran ? '✓ ' : ''}
              {a.action}
            </Tag>
          ))}
        </li>
      ))}
    </ul>
  );
