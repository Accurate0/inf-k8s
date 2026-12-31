import { cn } from '@/lib/cn';
import { PAGE_STATUS_LABEL } from './page';

const DOT: Record<string, string> = {
  ACTIVE: 'bg-ok',
  OUTDATED: 'bg-warn',
  OBSOLETE: 'bg-idle/40',
};

const LOZENGE: Record<string, string> = {
  ACTIVE: 'bg-ok/15 text-ok',
  OUTDATED: 'bg-warn/15 text-warn',
  OBSOLETE: 'bg-subtle text-muted line-through',
};

export const PageStatusDot = ({ status, className }: { status: string; className?: string }) => (
  <span
    title={PAGE_STATUS_LABEL[status] ?? status}
    className={cn('inline-block size-1.5 shrink-0 rounded-full', DOT[status], className)}
  />
);

export const PageStatusLozenge = ({ status }: { status: string }) => (
  <span
    className={cn(
      'inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase',
      LOZENGE[status],
    )}
  >
    {PAGE_STATUS_LABEL[status] ?? status}
  </span>
);
