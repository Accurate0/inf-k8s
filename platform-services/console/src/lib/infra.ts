import { useEffect, useState } from 'react';
import type { Health } from '@/lib/status';

// lists have no subscription, so they're polled like the apps page
export const POLL_MS = 30_000;

export function usePoll() {
  const [fetchKey, setFetchKey] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setFetchKey((key) => key + 1), POLL_MS);
    return () => clearInterval(timer);
  }, []);
  return fetchKey;
}

export const ratio = (used: number | null | undefined, total: number | null | undefined) =>
  used != null && total ? used / total : null;

export const percent = (value: number | null | undefined) =>
  value == null ? '—' : `${Math.round(value * 100)}%`;

export function duration(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) {
    return '—';
  }
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  if (days) {
    return `${days}d ${hours}h`;
  }
  const minutes = Math.floor((seconds % 3_600) / 60);
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

export const hoursSince = (at: string | null | undefined) =>
  at ? (Date.now() - new Date(at).getTime()) / 3_600_000 : null;

// nightly jobs: a day and a bit is late, two days is missed
export function backupHealth(at: string | null | undefined): Health {
  const hours = hoursSince(at);
  if (hours == null) {
    return 'unknown';
  }
  return hours > 50 ? 'degraded' : hours > 26 ? 'progressing' : 'ready';
}

export function nodeHealth(node: {
  ready: boolean;
  unschedulable: boolean;
  conditions: readonly { healthy: boolean }[];
}): Health {
  if (!node.ready) {
    return 'degraded';
  }
  if (node.conditions.some((condition) => !condition.healthy)) {
    return 'progressing';
  }
  return node.unschedulable ? 'suspended' : 'ready';
}

export const NODE_HEALTH_LABEL: Record<Health, string> = {
  ready: 'Ready',
  progressing: 'Pressure',
  degraded: 'Not ready',
  suspended: 'Cordoned',
  unknown: 'Unknown',
};
