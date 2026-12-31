import { Boxes, Search } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { cn } from '@/lib/cn';
import { inputClass } from '../flags/flags';
import type { AppPickerQuery } from './__generated__/AppPickerQuery.graphql';

const LIMIT = 10;

export function AppPicker({
  exclude,
  placeholder,
  onPick,
}: {
  exclude: readonly string[];
  placeholder: string;
  onPick: (name: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [matches, setMatches] = useState<readonly string[]>([]);

  const pick = (name: string) => {
    setQuery('');
    setActive(0);
    onPick(name);
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted" />
      <input
        value={query}
        role="combobox"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActive((n) => Math.min(n + 1, matches.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((n) => Math.max(n - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const name = matches[active];
            if (name) {
              pick(name);
            }
          }
        }}
        placeholder={placeholder}
        className={cn(inputClass, 'h-7 w-full pl-7 text-xs')}
      />
      {open ? (
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-line bg-panel shadow-lg">
          <Suspense fallback={<p className="px-3 py-2 text-sm text-muted">Loading apps…</p>}>
            <Results
              query={query.trim().toLowerCase()}
              exclude={exclude}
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
  query,
  exclude,
  active,
  onMatches,
  onPick,
}: {
  query: string;
  exclude: readonly string[];
  active: number;
  onMatches: (names: readonly string[]) => void;
  onPick: (name: string) => void;
}) {
  const data = useLazyLoadQuery<AppPickerQuery>(
    graphql`
      query AppPickerQuery {
        tasksApplications {
          name
        }
      }
    `,
    {},
    { fetchPolicy: 'store-or-network' },
  );

  const rank = (name: string) => (name === query ? 0 : name.startsWith(query) ? 1 : 2);
  const found = (data.tasksApplications ?? [])
    .map((app) => app.name)
    .filter((name) => !exclude.includes(name) && name.includes(query))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .slice(0, LIMIT);

  const key = found.join(' ');
  useEffect(() => {
    onMatches(key ? key.split(' ') : []);
  }, [key, onMatches]);

  if (!found.length) {
    return <p className="px-3 py-2 text-sm text-muted">No matching apps.</p>;
  }

  return (
    <ul role="listbox" className="max-h-72 overflow-y-auto py-1">
      {found.map((name, index) => (
        <li key={name} role="option" aria-selected={index === active}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(name);
            }}
            className={cn(
              'flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-subtle',
              index === active && 'bg-subtle',
            )}
          >
            <Boxes className="size-3.5 shrink-0 text-accent" />
            <span className="min-w-0 flex-1 truncate">{name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
