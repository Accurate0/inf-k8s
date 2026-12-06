import {
  Bot,
  Boxes,
  Database,
  ExternalLink,
  Globe,
  GitBranch,
  HardDrive,
  KeyRound,
  LayoutGrid,
  LineChart,
  LogOut,
  Network,
  Package,
  Server,
  ServerCog,
  Siren,
  Shield,
  Sparkles,
  ToggleRight,
  Workflow,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { signOut } from '@/auth';
import { cn } from '@/lib/cn';
import {
  ALERTMANAGER,
  FLUX_UI,
  FORGEJO,
  GRAFANA,
  K8S_REPOSITORY,
  KANIDM,
  REGISTRY,
} from '@/lib/links';
import { useMe } from '@/lib/me';

const INFRA = [
  { label: 'Nodes', to: '/infra/nodes', icon: Server, scope: 'kubernetes:node:read' },
  { label: 'Storage', to: '/infra/storage', icon: Database, scope: 'kubernetes:volume:read' },
  { label: 'Proxmox', to: '/infra/proxmox', icon: ServerCog, scope: 'proxmox:cluster:read' },
  { label: 'Unraid', to: '/infra/unraid', icon: HardDrive, scope: 'home:api:access' },
  { label: 'Edge', to: '/edge', icon: Globe, scope: 'gateway:route:read' },
];

const SECTIONS = [
  { title: 'Infrastructure', items: INFRA },
  {
    title: 'Services',
    items: [
      { label: 'WAF', to: '/waf', icon: Shield, scope: 'waf:block:read' },
      { label: 'Feature flags', to: '/flags', icon: ToggleRight, scope: 'feature-flags:flag:read' },
      { label: 'AI Gateway', to: '/ai', icon: Sparkles, scope: 'ai-gateway:usage:read' },
      { label: 'Janitor', to: '/janitor', icon: Bot, scope: 'janitor:rule:read' },
      { label: 'Registry', to: '/registry', icon: Package, scope: 'registry:package:read' },
      { label: 'Graph', to: '/graph', icon: Network, scope: 'graph:schema:read' },
    ],
  },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-muted hover:bg-subtle hover:text-fg',
    isActive && 'bg-subtle font-medium text-fg',
  );

const EXTERNAL = [
  { label: 'Flux', href: FLUX_UI, icon: Workflow },
  { label: 'Forgejo', href: `${FORGEJO}/${K8S_REPOSITORY}`, icon: GitBranch },
  { label: 'Grafana', href: GRAFANA, icon: LineChart },
  { label: 'Alertmanager', href: ALERTMANAGER, icon: Siren },
  { label: 'Harbor', href: REGISTRY, icon: Package },
  { label: 'Kanidm', href: KANIDM, icon: KeyRound },
];

export function Layout({ children }: { children: ReactNode }) {
  const me = useMe();
  const sections = SECTIONS.map(({ title, items }) => ({
    title,
    items: items.filter(({ scope }) => me.scopes.has(scope)),
  })).filter(({ items }) => items.length);
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-line bg-panel">
        <div className="flex h-14 items-center gap-2 border-b border-line px-4">
          <Boxes className="size-5 text-accent" />
          <span className="font-semibold tracking-tight">ortzi console</span>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          <NavLink to="/" end className={linkClass}>
            <LayoutGrid className="size-4" />
            Applications
          </NavLink>
          {me.scopes.has('flux:app:read') ? (
            <NavLink to="/alerts" className={linkClass}>
              <Siren className="size-4" />
              Alerts
            </NavLink>
          ) : null}
          {sections.map(({ title, items }) => (
            <div key={title}>
              <p className="px-2.5 pt-5 pb-1 text-xs font-medium tracking-wide text-muted uppercase">
                {title}
              </p>
              {items.map(({ label, to, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass}>
                  <Icon className="size-4" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
          <p className="px-2.5 pt-5 pb-1 text-xs font-medium tracking-wide text-muted uppercase">
            Elsewhere
          </p>
          {EXTERNAL.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 rounded-md px-2.5 py-1.5 text-muted hover:bg-subtle hover:text-fg"
            >
              <Icon className="size-4" />
              <span className="flex-1">{label}</span>
              <ExternalLink className="size-3 opacity-0 group-hover:opacity-60" />
            </a>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-line p-3">
          <span className="truncate text-xs text-muted">{me.username ?? 'signed in'}</span>
          <button
            title="Sign out"
            onClick={() => void signOut()}
            className="rounded p-1 text-muted hover:bg-subtle hover:text-fg"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
