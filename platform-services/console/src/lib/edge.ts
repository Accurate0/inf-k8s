import { daysUntil } from '@/lib/format';
import type { Health } from '@/lib/status';

// let's encrypt certs renew at 30 days left, so under 14 means renewal is failing
export function certificateHealth(cert: { ready: boolean; notAfter?: string | null }): Health {
  const days = daysUntil(cert.notAfter);
  if (!cert.ready || (days != null && days < 7)) {
    return 'degraded';
  }
  return days != null && days < 14 ? 'progressing' : 'ready';
}

export function expiresIn(notAfter: string | null | undefined): string {
  const days = daysUntil(notAfter);
  if (days == null) {
    return '—';
  }
  if (days < 0) {
    return 'expired';
  }
  return days < 1 ? `${Math.round(days * 24)}h` : `${Math.floor(days)}d`;
}

// haproxy frontend, backend and server states
export function proxyHealth(status: string | null | undefined): Health {
  if (status === 'UP') {
    return 'ready';
  }
  if (status === 'DOWN' || status === 'STOP') {
    return 'degraded';
  }
  return status ? 'suspended' : 'unknown';
}
