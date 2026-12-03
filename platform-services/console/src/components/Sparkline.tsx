import { useId } from 'react';
import { absolute } from '@/lib/format';

const WIDTH = 320;
const HEIGHT = 40;

export function Sparkline({
  points,
  label,
  format,
}: {
  points: readonly { readonly at: string; readonly value: number }[];
  label: string;
  format: (n: number) => string;
}) {
  const gradient = useId();

  if (points.length < 2) {
    return null;
  }

  const values = points.map((p) => p.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || max || 1;
  const x = (i: number) => (i / (points.length - 1)) * WIDTH;
  const y = (v: number) => HEIGHT - 2 - ((v - min) / span) * (HEIGHT - 4);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const last = points.at(-1);

  return (
    <figure className="space-y-0.5">
      <figcaption className="flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span className="font-mono">
          {format(min)} – {format(max)}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-10 w-full text-accent"
        role="img"
        aria-label={`${label}, now ${last ? format(last.value) : 'unknown'}`}
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${HEIGHT} ${line} ${WIDTH},${HEIGHT}`} fill={`url(#${gradient})`} />
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        <title>
          {points[0] ? absolute(points[0].at) : ''} – {last ? absolute(last.at) : ''}
        </title>
      </svg>
    </figure>
  );
}
