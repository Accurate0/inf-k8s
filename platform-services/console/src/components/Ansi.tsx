import { Fragment, type ReactNode } from 'react';

const COLOURS: Record<number, string> = {
  30: 'text-muted',
  31: 'text-bad',
  32: 'text-ok',
  33: 'text-warn',
  34: 'text-accent',
  35: 'text-fuchsia-500 dark:text-fuchsia-400',
  36: 'text-cyan-600 dark:text-cyan-400',
  37: 'text-fg',
};

interface Style {
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  colour?: string;
}

function apply(style: Style, codes: number[]): Style {
  let next = { ...style };
  for (let i = 0; i < codes.length; i++) {
    const code = codes[i]!;
    if (code === 0) {
      next = {};
    } else if (code === 1) {
      next.bold = true;
    } else if (code === 2) {
      next.dim = true;
    } else if (code === 3) {
      next.italic = true;
    } else if (code === 4) {
      next.underline = true;
    } else if (code === 22) {
      next.bold = false;
      next.dim = false;
    } else if (code === 23) {
      next.italic = false;
    } else if (code === 24) {
      next.underline = false;
    } else if (code === 39) {
      next.colour = undefined;
    } else if (COLOURS[code]) {
      next.colour = COLOURS[code];
    } else if (code >= 90 && code <= 97) {
      next.colour = COLOURS[code - 60];
    } else if (code === 38 || code === 48) {
      // 256-colour and rgb forms carry their own arguments; skip them
      i += codes[i + 1] === 5 ? 2 : 4;
    }
  }
  return next;
}

const className = (style: Style) =>
  [
    style.colour,
    style.bold && 'font-semibold',
    style.dim && 'opacity-60',
    style.italic && 'italic',
    style.underline && 'underline',
  ]
    .filter(Boolean)
    .join(' ');

// SGR sequences become styled spans; any other escape sequence is dropped
// eslint-disable-next-line no-control-regex
const ESCAPE = /\u001b\[([0-9;]*)([A-Za-z])/g;

export function Ansi({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let style: Style = {};
  let last = 0;
  let key = 0;

  const push = (chunk: string) => {
    if (!chunk) {
      return;
    }
    const cls = className(style);
    parts.push(
      cls ? (
        <span key={key++} className={cls}>
          {chunk}
        </span>
      ) : (
        <Fragment key={key++}>{chunk}</Fragment>
      ),
    );
  };

  for (const match of text.matchAll(ESCAPE)) {
    push(text.slice(last, match.index));
    last = match.index + match[0].length;
    if (match[2] === 'm') {
      style = apply(
        style,
        (match[1] || '0').split(';').map((n) => Number(n) || 0),
      );
    }
  }
  push(text.slice(last));

  return <>{parts}</>;
}
