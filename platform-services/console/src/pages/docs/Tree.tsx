import { ChevronRight, FileText, Plus, Search } from 'lucide-react';
import { useMemo, useState, type DragEvent } from 'react';
import { NavLink } from 'react-router';
import { cn } from '@/lib/cn';
import { pagePath } from './page';
import { PageStatusDot } from './status';

export interface TreePage {
  readonly id: string;
  readonly slug: string;
  readonly path: string;
  readonly title: string;
  readonly status: string;
  readonly parentId: string | null | undefined;
  readonly position: string;
}

export type Drop =
  { kind: 'before' | 'after'; target: TreePage } | { kind: 'inside'; target: TreePage };

const OPEN_KEY = 'pages-tree-open';

function readOpen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

export function Tree({
  pages,
  current,
  canWrite,
  onMove,
  onAddChild,
}: {
  pages: readonly TreePage[];
  current: string | undefined;
  canWrite: boolean;
  onMove: (page: TreePage, drop: Drop) => void;
  onAddChild: (parent: TreePage | null) => void;
}) {
  const [open, setOpen] = useState(readOpen);
  const [filter, setFilter] = useState('');
  const [dragging, setDragging] = useState<TreePage | null>(null);
  const [hover, setHover] = useState<{ id: string; kind: Drop['kind'] } | null>(null);

  const children = useMemo(() => {
    const map = new Map<string | null, TreePage[]>();
    for (const page of pages) {
      const key = page.parentId ?? null;
      map.set(key, [...(map.get(key) ?? []), page]);
    }
    for (const list of map.values()) {
      list.sort((a, b) =>
        a.position < b.position ? -1 : a.position > b.position ? 1 : a.title.localeCompare(b.title),
      );
    }
    return map;
  }, [pages]);

  const byId = useMemo(() => new Map(pages.map((page) => [page.id, page])), [pages]);

  const expanded = useMemo(() => {
    const next = new Set(open);
    let at = pages.find((page) => page.slug === current);
    while (at?.parentId) {
      next.add(at.parentId);
      at = byId.get(at.parentId);
    }
    return next;
  }, [open, pages, current, byId]);

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    localStorage.setItem(OPEN_KEY, JSON.stringify([...next]));
    setOpen(next);
  };

  const matches = useMemo(() => {
    const text = filter.trim().toLowerCase();
    if (!text) {
      return null;
    }

    const shown = new Set<string>();
    for (const page of pages) {
      if (page.title.toLowerCase().includes(text) || page.slug.includes(text)) {
        let at: TreePage | undefined = page;
        while (at) {
          shown.add(at.id);
          at = at.parentId ? byId.get(at.parentId) : undefined;
        }
      }
    }
    return shown;
  }, [filter, pages, byId]);

  const isInside = (page: TreePage, ancestor: TreePage) => {
    let at: TreePage | undefined = page;
    while (at) {
      if (at.id === ancestor.id) {
        return true;
      }
      at = at.parentId ? byId.get(at.parentId) : undefined;
    }
    return false;
  };

  const zone = (event: DragEvent<HTMLElement>): Drop['kind'] => {
    const box = event.currentTarget.getBoundingClientRect();
    const y = (event.clientY - box.top) / box.height;
    return y < 0.3 ? 'before' : y > 0.7 ? 'after' : 'inside';
  };

  const render = (parent: string | null, depth: number) =>
    (children.get(parent) ?? [])
      .filter((page) => !matches || matches.has(page.id))
      .map((page) => {
        const kids = children.get(page.id) ?? [];
        const isOpen = Boolean(matches) || expanded.has(page.id);
        const marker = hover?.id === page.id ? hover.kind : null;

        return (
          <li key={page.id}>
            <div
              draggable={canWrite}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                setDragging(page);
              }}
              onDragEnd={() => {
                setDragging(null);
                setHover(null);
              }}
              onDragOver={(event) => {
                if (!dragging || isInside(page, dragging)) {
                  return;
                }
                event.preventDefault();
                const kind = zone(event);
                if (hover?.id !== page.id || hover.kind !== kind) {
                  setHover({ id: page.id, kind });
                }
              }}
              onDragLeave={() => setHover((h) => (h?.id === page.id ? null : h))}
              onDrop={(event) => {
                event.preventDefault();
                const kind = zone(event);
                setHover(null);
                if (dragging && !isInside(page, dragging)) {
                  onMove(dragging, { kind, target: page });
                }
                setDragging(null);
              }}
              className={cn(
                'group relative flex items-center gap-1 rounded-md pr-1 text-sm',
                marker === 'inside' && 'bg-accent/10 ring-1 ring-accent/40',
                dragging?.id === page.id && 'opacity-50',
              )}
              style={{ paddingLeft: depth * 14 + 4 }}
            >
              {marker === 'before' || marker === 'after' ? (
                <span
                  className={cn(
                    'pointer-events-none absolute right-1 left-1 h-0.5 rounded bg-accent',
                    marker === 'before' ? 'top-0' : 'bottom-0',
                  )}
                />
              ) : null}
              <button
                onClick={() => toggle(page.id)}
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded text-muted hover:bg-subtle',
                  !kids.length && 'invisible',
                )}
              >
                <ChevronRight
                  className={cn('size-3.5 transition-transform', isOpen && 'rotate-90')}
                />
              </button>
              <NavLink
                to={pagePath(page.path)}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-0 flex-1 items-center gap-1.5 rounded px-1.5 py-1 text-muted hover:bg-subtle hover:text-fg',
                    (isActive || page.slug === current) && 'bg-subtle font-medium text-fg',
                    page.status === 'OBSOLETE' && 'line-through opacity-70',
                  )
                }
              >
                <FileText className="size-3.5 shrink-0 opacity-60" />
                <span className="truncate">{page.title}</span>
                {page.status !== 'ACTIVE' ? <PageStatusDot status={page.status} /> : null}
              </NavLink>
              {canWrite ? (
                <button
                  title="Add a child page"
                  onClick={() => onAddChild(page)}
                  className="grid size-5 shrink-0 place-items-center rounded text-muted opacity-0 group-hover:opacity-100 hover:bg-subtle hover:text-fg"
                >
                  <Plus className="size-3.5" />
                </button>
              ) : null}
            </div>
            {kids.length && isOpen ? <ul>{render(page.id, depth + 1)}</ul> : null}
          </li>
        );
      });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-1.5 px-3 pb-2">
        <label className="flex h-8 flex-1 items-center gap-1.5 rounded-md border border-line bg-bg px-2 text-sm">
          <Search className="size-3.5 text-muted" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter pages"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted"
          />
        </label>
        {canWrite ? (
          <button
            title="New page at the top"
            onClick={() => onAddChild(null)}
            className="grid size-8 place-items-center rounded-md border border-line text-muted hover:bg-subtle hover:text-fg"
          >
            <Plus className="size-4" />
          </button>
        ) : null}
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">{render(null, 0)}</ul>
    </div>
  );
}
