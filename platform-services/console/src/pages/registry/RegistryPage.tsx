import { Check, Copy, KeyRound, X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Navigate, NavLink, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Button, Card, Empty, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { PackagesTab } from './PackagesTab';
import { RegistryAuditTab } from './RegistryAuditTab';
import { TokensTab } from './TokensTab';

const TABS = [
  { id: 'packages', label: 'Packages' },
  { id: 'tokens', label: 'Publish tokens' },
  { id: 'audit', label: 'Audit' },
] as const;

export function RegistryPage() {
  const { tab = 'packages' } = useParams();

  if (!TABS.some((t) => t.id === tab)) {
    return <Navigate to="/registry" replace />;
  }

  return (
    <div>
      <RegistryHeader>
        <nav className="mt-4 -mb-px flex gap-1">
          {TABS.map((t) => (
            <NavLink
              key={t.id}
              to={t.id === 'packages' ? '/registry' : `/registry/-/${t.id}`}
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
      </RegistryHeader>
      <div className="mx-auto max-w-[1600px] p-6">
        <ErrorBoundary key={tab}>
          <Suspense fallback={<Spinner />}>
            {tab === 'packages' && <PackagesTab />}
            {tab === 'tokens' && <TokensTab />}
            {tab === 'audit' && <RegistryAuditTab />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export function RegistryHeader({
  crumb,
  title = 'Registry',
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
            <NavLink to="/registry" className="hover:text-fg">
              Registry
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

export const NoAccess = ({ scope }: { scope: string }) => (
  <Card>
    <Empty>
      The graph returned nothing here; your token may lack the <Tag>{scope}</Tag> scope.
    </Empty>
  </Card>
);

export function SecretBanner({
  name,
  secret,
  onClose,
}: {
  name: string;
  secret: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <Card className="border-warn/40">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <KeyRound className="size-4 text-warn" />
        <span className="text-sm">
          Secret for <strong>{name}</strong>. It is shown only now:
        </span>
        <code className="rounded bg-subtle px-2 py-1 font-mono text-xs select-all">{secret}</code>
        <Button
          variant="ghost"
          onClick={() => {
            void navigator.clipboard.writeText(secret);
            setCopied(true);
          }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button variant="ghost" className="ml-auto" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
    </Card>
  );
}
