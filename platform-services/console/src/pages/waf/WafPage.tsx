import { Search } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Spinner } from '@/components/ui';
import { cn } from '@/lib/cn';
import { AllowlistTab } from './AllowlistTab';
import { AuditTab } from './AuditTab';
import { BlocksTab } from './BlocksTab';
import { CandidatesTab } from './CandidatesTab';
import { WorkflowsTab } from './WorkflowsTab';

const TABS = [
  { id: 'candidates', label: 'Candidates' },
  { id: 'blocks', label: 'Blocks' },
  { id: 'workflows', label: 'Workflows' },
  { id: 'allowlist', label: 'Allowlist' },
  { id: 'audit', label: 'Audit' },
] as const;

export function WafPage() {
  const { tab = 'candidates' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/waf" replace />;
  }

  return (
    <div>
      <WafHeader>
        <nav className="mt-4 -mb-px flex gap-1">
          {TABS.map((t) => (
            <NavLink
              key={t.id}
              to={t.id === 'candidates' ? '/waf' : `/waf/${t.id}`}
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
      </WafHeader>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'candidates' && <CandidatesTab />}
            {tab === 'blocks' && <BlocksTab />}
            {tab === 'workflows' && <WorkflowsTab />}
            {tab === 'allowlist' && <AllowlistTab />}
            {tab === 'audit' && <AuditTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export function WafHeader({
  title = 'WAF',
  crumb,
  children,
}: {
  title?: React.ReactNode;
  crumb?: boolean;
  children?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const [addr, setAddr] = useState('');

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();

    const target = addr.trim();
    if (target) {
      setAddr('');
      void navigate(`/waf/ip/${encodeURIComponent(target)}`);
    }
  };

  return (
    <header className={cn('border-b border-line bg-panel', !children && 'pb-5')}>
      <div className="mx-auto max-w-[1600px] px-6 pt-5">
        {crumb ? (
          <nav className="mb-2 text-xs text-muted">
            <NavLink to="/waf" className="hover:text-fg">
              WAF
            </NavLink>{' '}
            / <span className="text-fg">IP report</span>
          </nav>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <form
            onSubmit={lookup}
            className="ml-auto flex h-8 w-72 items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm"
          >
            <Search className="size-4 text-muted" />
            <input
              value={addr}
              onChange={(e) => setAddr(e.target.value)}
              placeholder="Look up an IP or CIDR"
              className="flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans placeholder:text-muted"
            />
          </form>
        </div>
        {children}
      </div>
    </header>
  );
}
