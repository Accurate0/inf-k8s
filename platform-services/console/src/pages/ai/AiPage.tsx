import { Suspense } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { KeysTab } from './KeysTab';
import { ModelsTab } from './ModelsTab';
import { UsageTab } from './UsageTab';

const TABS = [
  { id: 'usage', label: 'Usage' },
  { id: 'keys', label: 'Keys' },
  { id: 'models', label: 'Models' },
] as const;

export function AiPage() {
  const { tab = 'usage' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/ai" replace />;
  }

  return (
    <div>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1600px] px-6 pt-5">
          <h1 className="text-xl font-semibold tracking-tight">AI Gateway</h1>
          <nav className="mt-4 -mb-px flex gap-1">
            {TABS.map((t) => (
              <NavLink
                key={t.id}
                to={t.id === 'usage' ? '/ai' : `/ai/${t.id}`}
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
            {tab === 'usage' && <UsageTab />}
            {tab === 'keys' && <KeysTab />}
            {tab === 'models' && <ModelsTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export const NoAccess = ({ scope }: { scope: string }) => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>{scope}</Tag> scope.
    </Empty>
  </Card>
);
