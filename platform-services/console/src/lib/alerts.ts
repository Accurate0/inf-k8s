import type { FluxAppAlertState } from '@/components/__generated__/Alerts_alerts.graphql';
import type { Health } from './status';

export const ALERT_STATE: Record<FluxAppAlertState, { health: Health; label: string }> = {
  FIRING: { health: 'degraded', label: 'Firing' },
  PENDING: { health: 'progressing', label: 'Pending' },
  INACTIVE: { health: 'ready', label: 'OK' },
  '%future added value': { health: 'unknown', label: 'Unknown' },
};
