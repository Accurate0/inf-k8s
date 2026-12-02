import {
  Activity,
  Box,
  Boxes,
  Cylinder,
  FileCode2,
  Globe,
  KeyRound,
  LayoutDashboard,
  Layers,
  Link2,
  type LucideIcon,
  Network,
  Package,
  Radio,
  Server,
  UserCog,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Dot } from '@/components/ui';
import { cn } from '@/lib/cn';
import { ago } from '@/lib/format';
import { appHealth, type Health, releaseHealth, workloadHealth } from '@/lib/status';
import type { AppData } from '../AppPage';
import { NodeDrawer, type Selected } from './NodeDrawer';

const W = 240;
const H = 46;
const GAP_X = 56;
const GAP_Y = 8;

const RESOURCE_ICON: Record<string, LucideIcon> = {
  route: Globe,
  oidc: KeyRound,
  database: Cylinder,
  bucket: Package,
  volume: Cylinder,
  subgraph: Network,
  supergraph: Network,
  secret: KeyRound,
  config: FileCode2,
  cache: Zap,
  app: Link2,
  platform: Radio,
  metrics: Activity,
  dashboard: LayoutDashboard,
  serviceAccount: UserCog,
};

interface Node {
  key: string;
  column: number;
  kind: string;
  label: string;
  detail?: string;
  health: Health;
  icon: LucideIcon;
  parent?: string;
  selected: Selected;
}

function build(app: AppData): Node[] {
  const nodes: Node[] = [
    {
      key: 'app',
      column: 0,
      kind: 'app',
      label: app.name,
      detail: app.source?.path ?? 'hand-written',
      health: appHealth(app),
      icon: Boxes,
      selected: { kind: 'app' },
    },
  ];

  for (const [i, resource] of (app.source?.resources ?? []).entries()) {
    nodes.push({
      key: `resource/${i}`,
      column: 1,
      kind: resource.type,
      label: resource.name,
      health: 'ready',
      icon: RESOURCE_ICON[resource.type] ?? FileCode2,
      parent: 'app',
      selected: { kind: 'resource', index: i },
    });
  }

  // the workload chart's release owns the app's workloads; without one they hang off the app
  const workloadRelease = app.helmReleases.find((r) => r.name.endsWith('-k8s-workload'));
  for (const release of app.helmReleases) {
    nodes.push({
      key: `release/${release.name}`,
      column: 1,
      kind: 'HelmRelease',
      label: release.name.replace(`${app.name}-`, ''),
      detail: release.chartVersion ? `chart ${release.chartVersion}` : undefined,
      health: releaseHealth(release),
      icon: Layers,
      parent: 'app',
      selected: { kind: 'release', name: release.name },
    });
  }

  for (const workload of app.workloads ?? []) {
    const key = `workload/${workload.namespace}/${workload.kind}/${workload.name}`;
    nodes.push({
      key,
      column: 2,
      kind: workload.kind,
      label: workload.name,
      detail: workload.desired ? `${workload.ready}/${workload.desired} ready` : workload.namespace,
      health: workloadHealth(workload),
      icon: Server,
      parent: workloadRelease ? `release/${workloadRelease.name}` : 'app',
      selected: { kind: 'workload', namespace: workload.namespace, name: workload.name },
    });
    for (const pod of workload.pods ?? []) {
      nodes.push({
        key: `pod/${workload.namespace}/${pod.name}`,
        column: 3,
        kind: 'Pod',
        label: pod.name,
        detail: `${pod.phase ?? ''} · ${ago(pod.startedAt)}${pod.restarts ? ` · ${pod.restarts} restarts` : ''}`,
        health: pod.ready ? 'ready' : pod.phase === 'Pending' ? 'progressing' : 'degraded',
        icon: Box,
        parent: key,
        selected: {
          kind: 'pod',
          namespace: workload.namespace,
          workload: workload.name,
          name: pod.name,
        },
      });
    }
  }
  return nodes;
}

const HEALTH_BORDER: Record<Health, string> = {
  ready: 'border-l-ok',
  progressing: 'border-l-warn',
  degraded: 'border-l-bad',
  suspended: 'border-l-idle',
  unknown: 'border-l-line',
};

export function TreeTab({ app }: { app: AppData }) {
  const [selected, setSelected] = useState<{ key: string; value: Selected } | null>(null);
  const nodes = useMemo(() => build(app), [app]);

  // each column is stacked and centred against the tallest one
  const columns = [0, 1, 2, 3].map((c) => nodes.filter((n) => n.column === c));
  const tallest = Math.max(...columns.map((col) => col.length));
  const height = tallest * (H + GAP_Y) - GAP_Y;
  const position = new Map<string, { x: number; y: number }>();
  columns.forEach((col, c) => {
    const offset = (height - (col.length * (H + GAP_Y) - GAP_Y)) / 2;
    col.forEach((node, i) =>
      position.set(node.key, { x: c * (W + GAP_X), y: offset + i * (H + GAP_Y) }),
    );
  });
  const used = columns.filter((col) => col.length).length;
  const width = used * W + (used - 1) * GAP_X;

  return (
    <div className="flex gap-4">
      <div className="min-w-0 flex-1 overflow-auto rounded-lg border border-line bg-panel p-6">
        <div className="relative" style={{ width, height }}>
          <svg className="absolute inset-0 overflow-visible" width={width} height={height}>
            {nodes.map((node) => {
              const from = node.parent ? position.get(node.parent) : undefined;
              const to = position.get(node.key);
              if (!from || !to) {
                return null;
              }
              const x1 = from.x + W;
              const y1 = from.y + H / 2;
              const x2 = to.x;
              const y2 = to.y + H / 2;
              const mid = (x1 + x2) / 2;
              return (
                <path
                  key={node.key}
                  d={`M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`}
                  className="fill-none stroke-line"
                  strokeWidth={1.5}
                />
              );
            })}
          </svg>
          {nodes.map((node) => {
            const { x, y } = position.get(node.key)!;
            const Icon = node.icon;
            return (
              <button
                key={node.key}
                onClick={() => setSelected({ key: node.key, value: node.selected })}
                title={`${node.label}\n${node.kind}${node.detail ? ` · ${node.detail}` : ''}`}
                style={{ left: x, top: y, width: W, height: H }}
                className={cn(
                  'absolute flex items-center gap-2.5 rounded-md border border-l-4 border-line bg-panel px-2.5 text-left shadow-xs transition-shadow hover:shadow-md',
                  HEALTH_BORDER[node.health],
                  selected?.key === node.key && 'ring-2 ring-accent',
                )}
              >
                <Icon className="size-4 shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-medium">{node.label}</span>
                  </span>
                  <span className="block truncate text-[11px] text-muted">
                    <span className="font-medium">{node.kind}</span>
                    {node.detail ? ` · ${node.detail}` : ''}
                  </span>
                </span>
                <Dot health={node.health} />
              </button>
            );
          })}
        </div>
      </div>
      {selected ? (
        <NodeDrawer app={app} selected={selected.value} onClose={() => setSelected(null)} />
      ) : null}
    </div>
  );
}
