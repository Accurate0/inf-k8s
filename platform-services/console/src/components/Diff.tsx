import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { diffLines, hunks } from '@/lib/diff';

const ROW = {
  same: '',
  add: 'bg-ok/10',
  del: 'bg-bad/10',
};

const SIGN = { same: ' ', add: '+', del: '−' };

export function Diff({
  before,
  after,
  title,
  className,
}: {
  before: string;
  after: string;
  title?: React.ReactNode;
  className?: string;
}) {
  const diff = useMemo(() => hunks(diffLines(before, after)), [before, after]);
  const lines = diff.flatMap((h) => ('lines' in h ? h.lines : []));
  const added = lines.filter((l) => l.kind === 'add').length;
  const removed = lines.filter((l) => l.kind === 'del').length;

  return (
    <div className={cn('overflow-hidden rounded-lg border border-line bg-panel', className)}>
      <div className="flex items-center gap-3 border-b border-line px-3 py-2 text-xs">
        {title ? <span className="font-medium">{title}</span> : null}
        <span className="text-ok">+{added}</span>
        <span className="text-bad">−{removed}</span>
      </div>
      {added || removed ? (
        <pre className="overflow-x-auto py-1 font-mono text-xs leading-relaxed">
          {diff.map((hunk, h) =>
            'skipped' in hunk ? (
              <div key={h} className="bg-subtle/60 px-3 py-0.5 text-muted select-none">
                ⋯ {hunk.skipped} unchanged line{hunk.skipped === 1 ? '' : 's'}
              </div>
            ) : (
              hunk.lines.map((line, i) => (
                <div key={`${h}/${i}`} className={cn('flex', ROW[line.kind])}>
                  <span className="w-10 shrink-0 pr-2 text-right text-muted/60 select-none">
                    {line.kind === 'add' ? '' : line.old}
                  </span>
                  <span className="w-10 shrink-0 pr-2 text-right text-muted/60 select-none">
                    {line.kind === 'del' ? '' : line.new}
                  </span>
                  <span
                    className={cn(
                      'w-4 shrink-0 select-none',
                      line.kind === 'add' && 'text-ok',
                      line.kind === 'del' && 'text-bad',
                    )}
                  >
                    {SIGN[line.kind]}
                  </span>
                  <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {line.text}
                  </span>
                </div>
              ))
            ),
          )}
        </pre>
      ) : (
        <p className="px-3 py-3 text-xs text-muted">No differences.</p>
      )}
    </div>
  );
}
