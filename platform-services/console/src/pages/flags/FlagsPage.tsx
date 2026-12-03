import { Suspense } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Spinner } from '@/components/ui';
import { cn } from '@/lib/cn';
import { EvaluateTab } from './EvaluateTab';
import { FlagsTab } from './FlagsTab';
import { FlagHistoryTab } from './FlagHistoryTab';
import { SegmentsTab } from './SegmentsTab';

const TABS = [
  { id: 'flags', label: 'Flags' },
  { id: 'segments', label: 'Segments' },
  { id: 'evaluate', label: 'Evaluate' },
  { id: 'history', label: 'History' },
] as const;

export function FlagsPage() {
  const { tab = 'flags' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/flags" replace />;
  }

  return (
    <div>
      <FlagsHeader>
        <nav className="mt-4 -mb-px flex gap-1">
          {TABS.map((t) => (
            <NavLink
              key={t.id}
              to={t.id === 'flags' ? '/flags' : `/flags/-/${t.id}`}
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
      </FlagsHeader>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'flags' && <FlagsTab />}
            {tab === 'segments' && <SegmentsTab />}
            {tab === 'evaluate' && <EvaluateTab />}
            {tab === 'history' && <FlagHistoryTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export function FlagsHeader({
  crumb,
  title = 'Feature flags',
  actions,
  children,
}: {
  crumb?: string;
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className={cn('border-b border-line bg-panel', !children && 'pb-5')}>
      <div className="mx-auto max-w-[1600px] px-6 pt-5">
        {crumb ? (
          <nav className="mb-2 text-xs text-muted">
            <NavLink to="/flags" className="hover:text-fg">
              Feature flags
            </NavLink>{' '}
            / <span className="text-fg">{crumb}</span>
          </nav>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </div>
        {children}
      </div>
    </header>
  );
}
