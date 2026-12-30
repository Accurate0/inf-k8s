import { Search } from 'lucide-react';
import { Suspense, useDeferredValue, useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { cn } from '@/lib/cn';
import { inputClass } from '../flags/flags';
import type { TaskPickerQuery, TasksType } from './__generated__/TaskPickerQuery.graphql';
import { StatusDot, TypeIcon } from './parts';
import { isClosed } from './task';

const LIMIT = 8;

export function TaskPicker({
  board,
  exclude,
  placeholder,
  autoFocus,
  prefer,
  onPick,
  onCancel,
}: {
  board: string;
  exclude: readonly string[];
  placeholder: string;
  autoFocus?: boolean;
  prefer?: TasksType;
  onPick: (ref: string) => void;
  onCancel?: () => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(Boolean(autoFocus));
  const [active, setActive] = useState(0);
  const [matches, setMatches] = useState<readonly string[]>([]);
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 200);
    return () => clearTimeout(timer);
  }, [query]);

  const pick = (ref: string) => {
    setQuery('');
    setActive(0);
    setOpen(false);
    onPick(ref);
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted" />
      <input
        autoFocus={autoFocus}
        value={query}
        role="combobox"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          onCancel?.();
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            onCancel?.();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((n) => Math.min(n + 1, matches.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((n) => Math.max(n - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const ref = matches[active];
            if (ref) {
              pick(ref);
            }
          }
        }}
        placeholder={placeholder}
        className={cn(inputClass, 'w-full pl-7')}
      />
      {open ? (
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-line bg-panel shadow-lg">
          <Suspense fallback={<p className="px-3 py-2 text-sm text-muted">Loading tasks…</p>}>
            <Results
              board={board}
              query={deferred}
              exclude={exclude}
              prefer={prefer}
              active={active}
              onMatches={setMatches}
              onPick={pick}
            />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}

function Results({
  board,
  query,
  exclude,
  prefer,
  active,
  onMatches,
  onPick,
}: {
  board: string;
  query: string;
  exclude: readonly string[];
  prefer?: TasksType;
  active: number;
  onMatches: (refs: readonly string[]) => void;
  onPick: (ref: string) => void;
}) {
  const data = useLazyLoadQuery<TaskPickerQuery>(
    graphql`
      query TaskPickerQuery(
        $board: String!
        $search: String
        $prefer: [TasksType!]
        $hasPrefer: Boolean!
      ) {
        preferred: tasksTasks(filter: { board: $board, search: $search, type: $prefer }, first: 20)
          @include(if: $hasPrefer) {
          edges {
            node {
              id
              ref
              type
              title
              status
            }
          }
        }
        tasksTasks(filter: { board: $board, search: $search }, first: 20) {
          edges {
            node {
              id
              ref
              type
              title
              status
            }
          }
        }
      }
    `,
    {
      board,
      search: query || null,
      prefer: prefer ? [prefer] : null,
      hasPrefer: Boolean(prefer),
    },
    { fetchPolicy: 'store-or-network' },
  );

  const needle = query.toLowerCase();
  const skip = new Set(exclude.map((ref) => ref.toLowerCase()));
  const rank = (task: { type: string; status: string; ref: string }) =>
    (task.ref === needle ? 0 : 4) +
    (prefer && task.type === prefer ? 0 : 2) +
    (isClosed(task.status) ? 1 : 0);
  const found = [...(data.preferred?.edges ?? []), ...(data.tasksTasks?.edges ?? [])]
    .map((edge) => edge.node)
    .filter((task, index, all) => all.findIndex((t) => t.id === task.id) === index)
    .filter((task) => !skip.has(task.ref))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, LIMIT);

  const key = found.map((task) => task.ref).join(' ');
  useEffect(() => {
    onMatches(key ? key.split(' ') : []);
  }, [key, onMatches]);

  if (!found.length) {
    return <p className="px-3 py-2 text-sm text-muted">No matching tasks.</p>;
  }

  return (
    <ul role="listbox" className="max-h-72 overflow-y-auto py-1">
      {found.map((task, index) => (
        <li key={task.id} role="option" aria-selected={index === active}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(task.ref);
            }}
            className={cn(
              'flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-subtle',
              index === active && 'bg-subtle',
            )}
          >
            <TypeIcon type={task.type} />
            <span className="shrink-0 font-mono text-xs text-muted">{task.ref}</span>
            <span
              className={cn(
                'min-w-0 flex-1 truncate',
                isClosed(task.status) && 'text-muted line-through',
              )}
            >
              {task.title}
            </span>
            <StatusDot status={task.status} />
          </button>
        </li>
      ))}
    </ul>
  );
}
