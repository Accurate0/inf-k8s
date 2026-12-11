import { ExternalLink as ExternalIcon, Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { type Health, HEALTH_LABEL } from '@/lib/status';

const HEALTH_DOT: Record<Health, string> = {
  ready: 'bg-ok',
  progressing: 'bg-warn animate-pulse',
  degraded: 'bg-bad',
  suspended: 'bg-idle',
  unknown: 'bg-idle/50',
};

const HEALTH_PILL: Record<Health, string> = {
  ready: 'bg-ok/12 text-ok ring-ok/25',
  progressing: 'bg-warn/12 text-warn ring-warn/25',
  degraded: 'bg-bad/12 text-bad ring-bad/25',
  suspended: 'bg-idle/12 text-idle ring-idle/25',
  unknown: 'bg-idle/10 text-muted ring-line',
};

export const Dot = ({ health, className }: { health: Health; className?: string }) => (
  <span
    className={cn('inline-block size-2 shrink-0 rounded-full', HEALTH_DOT[health], className)}
  />
);

export const Pill = ({
  health,
  children,
  className,
}: {
  health: Health;
  children?: ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
      HEALTH_PILL[health],
      className,
    )}
  >
    <Dot health={health} />
    {children ?? HEALTH_LABEL[health]}
  </span>
);

export const Tag = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span
    className={cn(
      'inline-flex items-center rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-muted',
      className,
    )}
  >
    {children}
  </span>
);

export function Button({
  variant = 'default',
  busy,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  busy?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'default' && 'border border-line bg-panel hover:bg-subtle',
        variant === 'primary' && 'bg-accent text-white hover:bg-accent/90',
        variant === 'danger' && 'border border-bad/40 bg-panel text-bad hover:bg-bad/10',
        variant === 'ghost' && 'text-muted hover:bg-subtle hover:text-fg',
        className,
      )}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
      {children}
    </button>
  );
}

export const Card = ({
  title,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section className={cn('rounded-lg border border-line bg-panel', className)}>
    {title || actions ? (
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <div className="flex items-center gap-2">{actions}</div>
      </header>
    ) : null}
    {children}
  </section>
);

export const External = ({
  href,
  children,
  className,
  icon = true,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  icon?: boolean;
}) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className={cn('inline-flex items-center gap-1 text-accent hover:underline', className)}
  >
    {children}
    {icon ? <ExternalIcon className="size-3 opacity-70" /> : null}
  </a>
);

export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="px-4 py-10 text-center text-muted">{children}</div>
);

export const Spinner = ({ label }: { label?: string }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-muted">
    <Loader2 className="size-4 animate-spin" />
    {label ?? 'Loading…'}
  </div>
);

export const Stat = ({
  label,
  children,
  bad,
}: {
  label: string;
  children: ReactNode;
  bad?: boolean;
}) => (
  <div>
    <dt className="text-xs text-muted">{label}</dt>
    <dd className={cn('mt-0.5 font-mono text-sm', bad && 'text-bad')}>{children}</dd>
  </div>
);

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="mt-0.5 truncate">{children}</dd>
  </div>
);

export function Meter({
  value,
  request,
  limit,
  format,
  label,
}: {
  value: number | null | undefined;
  request: number | null | undefined;
  limit: number | null | undefined;
  format: (n: number | null | undefined) => string;
  label?: string;
}) {
  const max = limit ?? request ?? null;
  const pct = value != null && max ? Math.min(100, (value / max) * 100) : null;
  return (
    <div className="min-w-32">
      <div className="flex flex-wrap justify-between gap-x-2 text-xs">
        <span className="font-mono whitespace-nowrap">
          {label ? <span className="mr-1.5 font-sans text-muted">{label}</span> : null}
          {format(value)}
        </span>
        <span className="whitespace-nowrap text-muted">
          {request == null && limit == null ? 'no request or limit' : ''}
          {request != null ? `req ${format(request)}` : ''}
          {limit != null ? `${request != null ? ' · ' : ''}lim ${format(limit)}` : ''}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
        {pct != null ? (
          <div
            className={cn(
              'h-full rounded-full',
              pct > 90 ? 'bg-bad' : pct > 70 ? 'bg-warn' : 'bg-accent',
            )}
            style={{ width: `${pct}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}
