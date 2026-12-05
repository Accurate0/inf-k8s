const units: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'narrow' });

export function ago(at: string | null | undefined): string {
  if (!at) {
    return '—';
  }
  const seconds = (new Date(at).getTime() - Date.now()) / 1000;
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size || unit === 'second') {
      return relative.format(Math.round(seconds / size), unit);
    }
  }
  return '—';
}

export const absolute = (at: string | null | undefined) =>
  at ? new Date(at).toLocaleString() : '';

export const shortSha = (sha: string | null | undefined) => (sha ? sha.slice(0, 7) : '—');

export function bytes(value: number | null | undefined): string {
  if (value == null) {
    return '—';
  }
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
  let n = value;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n >= 100 || i === 0 ? n.toFixed(0) : n.toFixed(1)} ${units[i]}`;
}

export function cores(value: number | null | undefined): string {
  if (value == null) {
    return '—';
  }
  const milli = value * 1000;
  if (milli === 0) {
    return '0 mCPU';
  }
  if (milli < 1) {
    return '<1 mCPU';
  }
  return value < 1
    ? `${milli < 10 ? milli.toFixed(1) : Math.round(milli)} mCPU`
    : `${value.toFixed(2)} cores`;
}

export const shortImage = (image: string) => image.split('/').slice(-1)[0] ?? image;

// tag@sha256:… is long; keep the tag and the digest's first characters
export function shortRef(image: string): string {
  const [ref, digest] = image.split('@');
  const name = (ref ?? image).split('/').pop() ?? image;
  return digest ? `${name}@${digest.replace('sha256:', '').slice(0, 12)}` : name;
}

export function perSecond(value: number | null | undefined): string {
  if (value == null) {
    return '—';
  }
  if (value === 0) {
    return '0/s';
  }
  if (value < 0.01) {
    return `${(value * 3600).toFixed(value * 3600 < 10 ? 1 : 0)}/h`;
  }
  return `${value < 10 ? value.toFixed(2) : value.toFixed(0)}/s`;
}

export function millis(value: number | null | undefined): string {
  if (value == null) {
    return '—';
  }
  return value < 1000 ? `${Math.round(value)} ms` : `${(value / 1000).toFixed(1)} s`;
}

export const daysUntil = (at: string | null | undefined) =>
  at ? (new Date(at).getTime() - Date.now()) / 86_400_000 : null;
