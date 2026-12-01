import { CheckCircle2, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { dismiss, useToasts } from '@/lib/toast';

export function Toaster() {
  const toasts = useToasts();
  return (
    <div className="fixed right-4 bottom-4 z-50 flex w-96 flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-2 rounded-lg border bg-panel p-3 shadow-lg',
            t.kind === 'error' ? 'border-bad/40' : 'border-line',
          )}
        >
          {t.kind === 'error' ? (
            <XCircle className="mt-0.5 size-4 shrink-0 text-bad" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" />
          )}
          <p className="flex-1 text-sm break-words">{t.text}</p>
          <button className="text-muted hover:text-fg" onClick={() => dismiss(t.id)}>
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
