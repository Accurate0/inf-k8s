import { type PointerEvent, useEffect, useId, useRef, useState } from 'react';

const HEIGHT = 160;
const PAD = { top: 10, right: 12, bottom: 22, left: 40 };

type Point = { readonly at: string; readonly value: number };

const day = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const moment = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

export function BudgetChart({
  points,
  label,
  format,
}: {
  points: readonly Point[];
  label: string;
  format: (n: number) => string;
}) {
  const gradient = useId();
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div className="rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-muted">
        Not enough history to chart yet.
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const top = Math.max(1, ...values);
  const bottom = Math.min(0, ...values);
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;

  const x = (i: number) => PAD.left + (i / (points.length - 1)) * plotWidth;
  const y = (v: number) => PAD.top + ((top - v) / (top - bottom)) * plotHeight;

  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${x(0).toFixed(1)},${y(bottom)} ${line} ${x(points.length - 1).toFixed(1)},${y(bottom)}`;

  const ticks = [1, 0.5, 0, ...(bottom < 0 ? [bottom] : [])];
  const dates = [0, Math.floor((points.length - 1) / 2), points.length - 1];

  const onMove = (event: PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  };

  const active = hover === null ? null : points[hover];
  const last = points.at(-1);

  return (
    <figure className="space-y-1">
      <figcaption className="text-xs text-muted">{label}</figcaption>

      <div ref={ref} className="relative">
        {width > 0 ? (
          <svg
            width={width}
            height={HEIGHT}
            className="block text-accent"
            role="img"
            aria-label={`${label}, now ${last ? format(last.value) : 'unknown'}`}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={PAD.left + plotWidth}
                  y1={y(tick)}
                  y2={y(tick)}
                  className={tick === 0 ? 'stroke-muted' : 'stroke-line'}
                  strokeDasharray={tick === 0 ? '4 3' : undefined}
                  strokeWidth={1}
                />
                <text
                  x={PAD.left - 6}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted font-mono text-[10px]"
                >
                  {format(tick)}
                </text>
              </g>
            ))}

            <text
              x={PAD.left + plotWidth}
              y={y(0) - 4}
              textAnchor="end"
              className="fill-muted text-[10px]"
            >
              budget spent
            </text>

            {dates.map((index, n) => (
              <text
                key={index}
                x={x(index)}
                y={HEIGHT - 6}
                textAnchor={n === 0 ? 'start' : n === dates.length - 1 ? 'end' : 'middle'}
                className="fill-muted text-[10px]"
              >
                {day.format(new Date(points[index]!.at))}
              </text>
            ))}

            <polygon points={area} fill={`url(#${gradient})`} />
            <polyline
              points={line}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {active && hover !== null ? (
              <g>
                <line
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={PAD.top}
                  y2={PAD.top + plotHeight}
                  className="stroke-muted"
                  strokeWidth={1}
                />
                <circle
                  cx={x(hover)}
                  cy={y(active.value)}
                  r={4}
                  fill="currentColor"
                  className="stroke-panel"
                  strokeWidth={2}
                />
              </g>
            ) : null}

            <rect
              x={PAD.left}
              y={0}
              width={plotWidth}
              height={HEIGHT}
              fill="transparent"
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        ) : (
          <div style={{ height: HEIGHT }} />
        )}

        {active && hover !== null ? (
          <div
            className="pointer-events-none absolute top-0 rounded-md border border-line bg-panel px-2 py-1 text-xs shadow-sm"
            style={{
              left: Math.min(Math.max(x(hover) + 8, 0), Math.max(0, width - 150)),
            }}
          >
            <div className="text-muted">{moment.format(new Date(active.at))}</div>
            <div className="font-mono">{format(active.value)} left</div>
          </div>
        ) : null}
      </div>

      <div className="sr-only">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Budget left</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.at}>
                <td>{moment.format(new Date(p.at))}</td>
                <td>{format(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
