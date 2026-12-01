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

// flux's Ready messages while it's still applying; failures read differently
// TODO: use FluxApp.reconciling once bridge serves it
const IN_PROGRESS = [
  /^reconciliation in progress/i,
  /^running '\w+' action/i,
  /^fulfilling prerequisites/i,
  /^dependency .* is not ready/i,
  /^detecting drift/i,
  /^not reconciled yet/i,
  /^building artifact/i,
];

export const inProgress = (message: string | null | undefined) =>
  IN_PROGRESS.some((pattern) => pattern.test(message ?? ''));

export function appHealth(app: {
  ready: boolean;
  suspended: boolean;
  message?: string | null;
  images?: readonly { stage?: string | null }[];
}): Health {
  if (app.suspended) {
    return 'suspended';
  }
  if (!app.ready) {
    return inProgress(app.message) ? 'progressing' : 'degraded';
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

export const workloadHealth = (w: {
  ready: number;
  desired: number;
  waitingReason?: string | null;
}): Health => (w.waitingReason ? 'degraded' : w.ready < w.desired ? 'progressing' : 'ready');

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
