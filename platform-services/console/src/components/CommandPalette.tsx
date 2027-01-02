import {
  AppWindow,
  FileText,
  CornerDownLeft,
  ExternalLink,
  LayoutGrid,
  Package,
  Search,
  Server,
  History,
  Siren,
  ToggleRight,
  type LucideIcon,
} from 'lucide-react';
import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/cn';
import { useMe } from '@/lib/me';
import { APP_TABS, EXTERNAL, SECTIONS } from '@/lib/navigation';
import { appHealth, type Health } from '@/lib/status';
import { Dot } from './ui';
import type { CommandPaletteQuery } from './__generated__/CommandPaletteQuery.graphql';

interface Item {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: LucideIcon;
  health?: Health;
  to?: string;
  href?: string;
  keywords?: string;
}

const LIMIT = 60;

const editable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }

      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !editable(e.target) &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return open ? <Palette onClose={() => setOpen(false)} /> : null;
}

function Palette({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const me = useMe();

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const staticItems = useMemo<Item[]>(
    () => [
      { id: 'page:/', label: 'Applications', group: 'Pages', icon: LayoutGrid, to: '/' },
      ...(me.scopes.has('flux:app:read')
        ? [
            { id: 'page:/alerts', label: 'Alerts', group: 'Pages', icon: Siren, to: '/alerts' },
            {
              id: 'page:/changes',
              label: 'What changed',
              group: 'Pages',
              icon: History,
              to: '/changes',
            },
          ]
        : []),
      ...SECTIONS.flatMap(({ title, items }) =>
        items
          .filter(({ scope }) => me.scopes.has(scope))
          .map(({ label, to, icon }) => ({
            id: `page:${to}`,
            label,
            hint: title,
            group: 'Pages',
            icon,
            to,
          })),
      ),
      ...EXTERNAL.map(({ label, href, icon }) => ({
        id: `ext:${label}`,
        label,
        hint: new URL(href).host,
        group: 'Elsewhere',
        icon,
        href,
      })),
    ],
    [me.scopes],
  );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) {
          ref.current.close();
        }
      }}
      className="mx-auto mt-[12vh] w-full max-w-xl overflow-hidden rounded-xl border border-line bg-panel p-0 text-fg shadow-2xl backdrop:bg-black/50"
    >
      <label className="flex h-12 items-center gap-3 border-b border-line px-4">
        <Search className="size-4 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps, pages, nodes, flags, packages…"
          autoFocus
          className="flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
        <kbd className="rounded border border-line px-1.5 text-xs text-muted">esc</kbd>
      </label>

      <Suspense
        fallback={
          <Results query={deferred} items={staticItems} close={() => ref.current?.close()} />
        }
      >
        <Remote query={deferred} staticItems={staticItems} close={() => ref.current?.close()} />
      </Suspense>
    </dialog>
  );
}

function Remote({
  query,
  staticItems,
  close,
}: {
  query: string;
  staticItems: Item[];
  close: () => void;
}) {
  const { scopes } = useMe();

  const data = useLazyLoadQuery<CommandPaletteQuery>(
    graphql`
      query CommandPaletteQuery(
        $apps: Boolean!
        $nodes: Boolean!
        $flags: Boolean!
        $packages: Boolean!
        $pages: Boolean!
      ) {
        tasksSpaces @include(if: $pages) {
          key
          pages {
            id
            path
            title
            status
          }
        }
        fluxApps @include(if: $apps) {
          id
          name
          ready
          reconciling
          suspended
          source {
            path
          }
        }
        kubernetesNodes @include(if: $nodes) {
          name
          roles
        }
        featureFlags(includeArchived: false) @include(if: $flags) {
          id
          key
        }
        registryPackages @include(if: $packages) {
          id
          name
          description
        }
      }
    `,
    {
      apps: scopes.has('flux:app:read'),
      nodes: scopes.has('kubernetes:node:read'),
      flags: scopes.has('feature-flags:flag:read'),
      packages: scopes.has('registry:package:read'),
      pages: scopes.has('tasks:task:read'),
    },
    { fetchPolicy: 'store-and-network' },
  );

  const items = useMemo<Item[]>(() => {
    const apps = (data.fluxApps ?? []).map((app) => ({
      id: `app:${app.id}`,
      label: app.name,
      hint: app.source?.path ?? 'hand-written',
      group: 'Applications',
      icon: AppWindow,
      health: appHealth(app),
      to: `/apps/${app.name}`,
    }));

    const appTabs = (data.fluxApps ?? []).flatMap((app) =>
      APP_TABS.filter((t) => t.id !== 'spec' || app.source).map((t) => ({
        id: `app:${app.id}:${t.id}`,
        label: `${app.name} › ${t.label}`,
        group: 'Application tabs',
        icon: AppWindow,
        to: `/apps/${app.name}/${t.id}`,
        keywords: t.id,
      })),
    );

    const nodes = (data.kubernetesNodes ?? []).map((node) => ({
      id: `node:${node.name}`,
      label: node.name,
      hint: node.roles.join(', '),
      group: 'Nodes',
      icon: Server,
      to: `/infra/nodes/${node.name}`,
    }));

    const flags = (data.featureFlags ?? []).map((flag) => ({
      id: `flag:${flag.id}`,
      label: flag.key,
      group: 'Feature flags',
      icon: ToggleRight,
      to: `/flags/${flag.key}`,
    }));

    const packages = (data.registryPackages ?? []).map((pkg) => ({
      id: `pkg:${pkg.id}`,
      label: pkg.name,
      hint: pkg.description ?? undefined,
      group: 'Packages',
      icon: Package,
      to: `/registry/${pkg.name}`,
    }));

    const pages = (data.tasksSpaces ?? []).flatMap((space) =>
      space.pages
        .filter((page) => page.status !== 'OBSOLETE')
        .map((page) => ({
          id: `doc:${page.id}`,
          label: page.title,
          hint: page.path,
          group: 'Docs',
          icon: FileText,
          to: `/pages/${page.path}`,
          keywords: page.path,
        })),
    );

    return [...apps, ...staticItems, ...nodes, ...flags, ...packages, ...pages, ...appTabs];
  }, [data, staticItems]);

  return <Results query={query} items={items} close={close} />;
}

function rank(item: Item, tokens: string[], phrase: string) {
  const label = item.label.toLowerCase();
  const haystack = `${label} ${item.hint ?? ''} ${item.keywords ?? ''}`.toLowerCase();

  if (!tokens.every((t) => haystack.includes(t))) {
    return -1;
  }
  if (label === phrase) {
    return 4;
  }
  if (label.startsWith(phrase)) {
    return 3;
  }
  if (label.includes(phrase)) {
    return 2;
  }
  return tokens.every((t) => label.includes(t)) ? 1 : 0;
}

function Results({ query, items, close }: { query: string; items: Item[]; close: () => void }) {
  const navigate = useNavigate();
  const [selection, setSelection] = useState({ query, index: 0 });
  const active = selection.query === query ? selection.index : 0;
  const setActive = (next: (i: number) => number) => setSelection({ query, index: next(active) });
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const phrase = query.trim().toLowerCase();
    const tokens = phrase.split(/\s+/).filter(Boolean);

    // per-tab entries only help once the query narrows to an app and a tab
    const pool = items.filter((item) => item.group !== 'Application tabs' || tokens.length > 1);

    if (!tokens.length) {
      return pool.filter((item) => item.group !== 'Feature flags' && item.group !== 'Packages');
    }

    const ranked = pool
      .map((item, index) => ({ item, index, score: rank(item, tokens, phrase) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, LIMIT)
      .map(({ item }) => item);

    const order = [...new Set(ranked.map((item) => item.group))];
    return ranked.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  }, [items, query]);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (item: Item | undefined, newTab = false) => {
    if (!item) {
      return;
    }

    close();

    if (item.href || newTab) {
      window.open(item.href ?? item.to, '_blank', 'noreferrer');
    } else if (item.to) {
      void navigate(item.to);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, results.length - 1));
      } else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        go(results[active], e.metaKey || e.ctrlKey);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!results.length) {
    return <p className="px-4 py-8 text-center text-muted">Nothing matches “{query}”.</p>;
  }

  return (
    <ul ref={listRef} className="max-h-[60vh] overflow-y-auto p-2">
      {results.map((item, index) => {
        const Icon = item.icon;
        const header = index === 0 || results[index - 1].group !== item.group;
        return (
          <li key={item.id}>
            {header ? (
              <p className="px-2.5 pt-2 pb-1 text-xs font-medium tracking-wide text-muted uppercase">
                {item.group}
              </p>
            ) : null}
            <button
              data-index={index}
              onMouseMove={() => setActive(() => index)}
              onClick={(e) => go(item, e.metaKey || e.ctrlKey)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left',
                index === active ? 'bg-subtle text-fg' : 'text-muted',
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className={cn('truncate', index === active && 'font-medium')}>
                {item.label}
              </span>
              {item.health ? <Dot health={item.health} /> : null}
              {item.hint ? (
                <span className="ml-auto truncate pl-4 text-xs text-muted">{item.hint}</span>
              ) : null}
              {item.href ? <ExternalLink className="size-3 shrink-0 text-muted" /> : null}
              {index === active && !item.href ? (
                <CornerDownLeft
                  className={cn('size-3 shrink-0 text-muted', !item.hint && 'ml-auto')}
                />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
