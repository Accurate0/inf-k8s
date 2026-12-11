import { cn } from '@/lib/cn';
import { percent } from '@/lib/infra';

export function Bar({
  value,
  label,
  className,
}: {
  value: number | null | undefined;
  label?: string;
  className?: string;
}) {
  const pct = value == null ? null : Math.min(100, Math.max(0, value * 100));
  return (
    <div className={cn('min-w-28', className)}>
      <div className="flex flex-wrap justify-between gap-x-2 text-xs">
        <span className="font-mono whitespace-nowrap">{label ?? percent(value)}</span>
        {label ? <span className="whitespace-nowrap text-muted">{percent(value)}</span> : null}
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle">
        {pct != null ? (
          <div
            className={cn(
              'h-full rounded-full',
              pct > 90 ? 'bg-bad' : pct > 75 ? 'bg-warn' : 'bg-accent',
            )}
            style={{ width: `${pct}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}

export const Th = ({
  children,
  className,
  title,
}: {
  children?: React.ReactNode;
  className?: string;
  title?: string;
}) => (
  <th title={title} className={cn('px-4 py-2 font-medium whitespace-nowrap', className)}>
    {children}
  </th>
);

export const Td = ({
  children,
  className,
  title,
  colSpan,
}: {
  children?: React.ReactNode;
  className?: string;
  title?: string;
  colSpan?: number;
}) => (
  <td title={title} colSpan={colSpan} className={cn('px-4 py-2 align-middle', className)}>
    {children}
  </td>
);

export function Table({ head, children }: { head: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-line bg-subtle text-left text-xs text-muted">
          <tr>{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export const PageHeader = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <header className="mb-5">
    <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
    {children ? <p className="mt-0.5 text-muted">{children}</p> : null}
  </header>
);
