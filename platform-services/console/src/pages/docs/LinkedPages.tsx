import { BookOpen, Search, X } from 'lucide-react';
import { Suspense, useDeferredValue, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { NavLink } from 'react-router';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { inputClass } from '../flags/flags';
import type { LinkedPagesSearchQuery } from './__generated__/LinkedPagesSearchQuery.graphql';
import { useLinkPage } from './links';
import { pagePath } from './page';
import { PageStatusDot } from './status';

export interface LinkedPage {
  readonly id: string;
  readonly path: string;
  readonly title: string;
  readonly status: string;
}

export function LinkedPages({
  taskRef,
  space,
  pages,
  onChange,
}: {
  taskRef: string;
  space: string;
  pages: readonly LinkedPage[];
  onChange: () => void;
}) {
  const actions = useLinkPage();

  return (
    <Card title="Pages">
      <div className="space-y-3 p-4">
        {pages.length ? (
          <ul className="space-y-1.5">
            {pages.map((page) => (
              <li key={page.id} className="flex items-center gap-2 text-sm">
                <BookOpen className="size-3.5 shrink-0 text-muted" />
                <NavLink
                  to={pagePath(page.path)}
                  className={cn(
                    'min-w-0 flex-1 truncate hover:underline',
                    page.status === 'OBSOLETE' && 'line-through opacity-70',
                  )}
                >
                  {page.title}
                </NavLink>
                <PageStatusDot status={page.status} />
                {actions.unlink.allowed ? (
                  <button
                    type="button"
                    onClick={() =>
                      actions.unlink.run({ ref: taskRef, page: page.id }, 'page unlinked', onChange)
                    }
                    className="text-muted hover:text-bad"
                    aria-label="unlink page"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No pages.</p>
        )}
        {actions.link.allowed ? (
          <PagePicker
            space={space}
            exclude={pages.map((page) => page.id)}
            onPick={(id) => actions.link.run({ ref: taskRef, page: id }, 'page linked', onChange)}
          />
        ) : null}
      </div>
    </Card>
  );
}

export function PagePicker({
  space,
  exclude,
  placeholder = 'Link a page',
  onPick,
}: {
  space: string | null;
  exclude: readonly string[];
  placeholder?: string;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const deferred = useDeferredValue(query.trim());

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted" />
      <input
        value={query}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className={cn(inputClass, 'h-8 w-full pl-7 text-sm')}
      />
      {open && deferred ? (
        <Suspense fallback={null}>
          <PageMatches
            query={deferred}
            space={space}
            exclude={exclude}
            onPick={(id) => {
              setQuery('');
              onPick(id);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

function PageMatches({
  query,
  space,
  exclude,
  onPick,
}: {
  query: string;
  space: string | null;
  exclude: readonly string[];
  onPick: (id: string) => void;
}) {
  const data = useLazyLoadQuery<LinkedPagesSearchQuery>(
    graphql`
      query LinkedPagesSearchQuery($query: String!, $space: String) {
        tasksPageSearch(query: $query, filter: { space: $space }, first: 8) {
          edges {
            node {
              id
              path
              title
              status
            }
          }
        }
      }
    `,
    { query, space },
  );
  const pages = (data.tasksPageSearch?.edges ?? [])
    .map((edge) => edge.node)
    .filter((page) => !exclude.includes(page.id));

  if (!pages.length) {
    return null;
  }

  return (
    <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-line bg-panel py-1 text-sm shadow-lg">
      {pages.map((page) => (
        <li key={page.id}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(page.id);
            }}
            className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left hover:bg-subtle"
          >
            <PageStatusDot status={page.status} />
            <span className="truncate">{page.title}</span>
            <span className="ml-auto shrink-0 font-mono text-xs text-muted">{page.path}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
