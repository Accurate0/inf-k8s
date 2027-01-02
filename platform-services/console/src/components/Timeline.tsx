import type { ReactNode } from 'react';
import { absolute, ago } from '@/lib/format';
import type { Health } from '@/lib/status';
import { Dot } from './ui';

export interface TimelineEntry {
  at: string;
  health: Health;
  title: ReactNode;
  detail: ReactNode;
}

export const Timeline = ({
  entries,
  exact = false,
}: {
  entries: readonly TimelineEntry[];
  exact?: boolean;
}) => (
  <ol className="relative ml-2 border-l border-line">
    {entries.map((entry, i) => (
      <li key={i} className="mb-4 ml-5">
        <Dot
          health={entry.health}
          className="absolute -left-[5px] mt-1.5 animate-none ring-4 ring-bg"
        />
        <div className="text-sm">{entry.title}</div>
        <div className="text-xs text-muted">
          {exact ? <>{absolute(entry.at)} · </> : null}
          {entry.detail} · <span title={absolute(entry.at)}>{ago(entry.at)}</span>
        </div>
      </li>
    ))}
  </ol>
);
