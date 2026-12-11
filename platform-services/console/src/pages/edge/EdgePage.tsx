import { Suspense } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useCan } from '@/lib/me';
import { CertificatesTab } from './CertificatesTab';
import { HostsTab } from './HostsTab';
import { ProxyTab } from './ProxyTab';

const TABS = [
  { id: 'hosts', label: 'Hosts', scope: 'gateway:route:read' },
  { id: 'certificates', label: 'Certificates', scope: 'gateway:certificate:read' },
  { id: 'proxy', label: 'Proxy', scope: 'gateway:route:read' },
] as const;

export function EdgePage() {
  const { tab = 'hosts' } = useParams();
  const can = {
    'gateway:route:read': useCan('gateway:route:read'),
    'gateway:certificate:read': useCan('gateway:certificate:read'),
  };
  const tabs = TABS.filter((t) => can[t.scope]);

  if (!tabs.length) {
    return (
      <div className="mx-auto max-w-[1600px] p-6">
        <Card>
          <Empty>
            Your token lacks the <Tag>gateway:route:read</Tag> and{' '}
            <Tag>gateway:certificate:read</Tag> scopes.
          </Empty>
        </Card>
      </div>
    );
  }
  if (!tabs.some((t) => t.id === tab)) {
    return <Navigate to={tabs[0]!.id === 'hosts' ? '/edge' : `/edge/${tabs[0]!.id}`} replace />;
  }

  return (
    <div>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto max-w-[1600px] px-6 pt-5">
          <h1 className="text-xl font-semibold tracking-tight">Edge</h1>
          <p className="mt-0.5 text-sm text-muted">
            Every hostname the gateways serve: its routes, auth, certificate, DNS and traffic, and
            the HAProxy edge in front of them.
          </p>
          <nav className="mt-4 -mb-px flex gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.id}
                to={t.id === 'hosts' ? '/edge' : `/edge/${t.id}`}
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
            {tab === 'hosts' && <HostsTab />}
            {tab === 'certificates' && <CertificatesTab />}
            {tab === 'proxy' && <ProxyTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
