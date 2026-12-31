import {
  BookOpen,
  Bot,
  Database,
  GitBranch,
  Globe,
  HardDrive,
  KeyRound,
  SquareKanban,
  LineChart,
  Network,
  Package,
  Rocket,
  Server,
  ServerCog,
  Shield,
  Siren,
  Sparkles,
  ToggleRight,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { ALERTMANAGER, FLUX_UI, FORGEJO, GRAFANA, K8S_REPOSITORY, KANIDM, REGISTRY } from './links';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  scope: string;
}

export const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Infrastructure',
    items: [
      { label: 'Nodes', to: '/infra/nodes', icon: Server, scope: 'kubernetes:node:read' },
      { label: 'Storage', to: '/infra/storage', icon: Database, scope: 'kubernetes:volume:read' },
      { label: 'Proxmox', to: '/infra/proxmox', icon: ServerCog, scope: 'proxmox:cluster:read' },
      { label: 'Unraid', to: '/infra/unraid', icon: HardDrive, scope: 'home:api:access' },
      { label: 'Edge', to: '/edge', icon: Globe, scope: 'gateway:route:read' },
    ],
  },
  {
    title: 'Services',
    items: [
      { label: 'Tasks', to: '/tasks', icon: SquareKanban, scope: 'tasks:task:read' },
      { label: 'Pages', to: '/pages', icon: BookOpen, scope: 'tasks:task:read' },
      { label: 'Releases', to: '/releases', icon: Rocket, scope: 'tasks:task:read' },
      { label: 'WAF', to: '/waf', icon: Shield, scope: 'waf:block:read' },
      { label: 'Feature flags', to: '/flags', icon: ToggleRight, scope: 'feature-flags:flag:read' },
      { label: 'AI Gateway', to: '/ai', icon: Sparkles, scope: 'ai-gateway:usage:read' },
      { label: 'Janitor', to: '/janitor', icon: Bot, scope: 'janitor:rule:read' },
      { label: 'Registry', to: '/registry', icon: Package, scope: 'registry:package:read' },
      { label: 'Graph', to: '/graph', icon: Network, scope: 'graph:schema:read' },
    ],
  },
];

export const EXTERNAL = [
  { label: 'Flux', href: FLUX_UI, icon: Workflow },
  { label: 'Forgejo', href: `${FORGEJO}/${K8S_REPOSITORY}`, icon: GitBranch },
  { label: 'Grafana', href: GRAFANA, icon: LineChart },
  { label: 'Alertmanager', href: ALERTMANAGER, icon: Siren },
  { label: 'Harbor', href: REGISTRY, icon: Package },
  { label: 'Kanidm', href: KANIDM, icon: KeyRound },
];

export const APP_TABS = [
  { id: 'tree', label: 'Tree' },
  { id: 'deployment', label: 'Deployment' },
  { id: 'workloads', label: 'Workloads' },
  { id: 'logs', label: 'Logs' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'slos', label: 'SLOs' },
  { id: 'storage', label: 'Storage' },
  { id: 'secrets', label: 'Secrets' },
  { id: 'pulls', label: 'Pull requests' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'releases', label: 'Releases' },
  { id: 'spec', label: 'app.yaml' },
  { id: 'history', label: 'History' },
] as const;
