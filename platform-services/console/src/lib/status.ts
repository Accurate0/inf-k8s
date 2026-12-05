export type Health = 'ready' | 'progressing' | 'degraded' | 'suspended' | 'unknown';

export const STAGES = [
  'BUILDING',
  'SCAN_PENDING',
  'SELECTED',
  'COMMITTED',
  'ROLLING_OUT',
  'LIVE',
] as const;

export const STAGE_LABEL: Record<string, string> = {
  BUILDING: 'Building',
  BUILD_FAILED: 'Build failed',
  SCAN_PENDING: 'Scan pending',
  SELECTED: 'Selected',
  COMMITTED: 'Committed',
  ROLLING_OUT: 'Rolling out',
  DEGRADED: 'Degraded',
  LIVE: 'Live',
};

export const stageHealth = (stage: string | null | undefined): Health =>
  stage === 'LIVE'
    ? 'ready'
    : stage === 'BUILD_FAILED' || stage === 'DEGRADED'
      ? 'degraded'
      : stage
        ? 'progressing'
        : 'unknown';

export const podHealth = (pod: { ready: boolean; phase?: string | null }): Health =>
  pod.ready || pod.phase === 'Succeeded'
    ? 'ready'
    : pod.phase === 'Pending'
      ? 'progressing'
      : 'degraded';

export function appHealth(app: {
  ready: boolean;
  reconciling: boolean;
  suspended: boolean;
  images?: readonly { stage?: string | null }[];
}): Health {
  if (app.suspended) {
    return 'suspended';
  }
  if (!app.ready) {
    return app.reconciling ? 'progressing' : 'degraded';
  }
  if (app.images?.some((image) => image.stage && image.stage !== 'LIVE')) {
    return 'progressing';
  }
  return 'ready';
}

export const HEALTH_LABEL: Record<Health, string> = {
  ready: 'Ready',
  progressing: 'Progressing',
  degraded: 'Not ready',
  suspended: 'Suspended',
  unknown: 'Unknown',
};

// kubelet reports these while a container is still coming up, not because it failed
const STARTING = new Set(['ContainerCreating', 'PodInitializing']);

export const waitingHealth = (reason: string): Health =>
  STARTING.has(reason) ? 'progressing' : 'degraded';

export const WAITING_TEXT: Record<Health, string> = {
  ready: 'text-ok',
  progressing: 'text-warn',
  degraded: 'text-bad',
  suspended: 'text-muted',
  unknown: 'text-muted',
};

export const workloadHealth = (w: {
  ready: number;
  desired: number;
  waitingReason?: string | null;
}): Health =>
  w.waitingReason ? waitingHealth(w.waitingReason) : w.ready < w.desired ? 'progressing' : 'ready';

export const runHealth = (status: string): Health =>
  status === 'success'
    ? 'ready'
    : ['failure', 'cancelled', 'skipped'].includes(status)
      ? status === 'failure'
        ? 'degraded'
        : 'suspended'
      : 'progressing';

export function group(path: string | null | undefined): string {
  if (!path) {
    return 'system';
  }
  return path.split('/')[0] ?? 'other';
}

export const releaseHealth = (release: { ready: boolean; reconciling: boolean }): Health =>
  release.ready ? 'ready' : release.reconciling ? 'progressing' : 'degraded';
