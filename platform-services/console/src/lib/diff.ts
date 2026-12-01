export type DiffLine =
  | { kind: 'same'; text: string; old: number; new: number }
  | { kind: 'del'; text: string; old: number }
  | { kind: 'add'; text: string; new: number };

export type Hunk = { lines: DiffLine[] } | { skipped: number };

// longest common subsequence over lines; app.yaml files are small enough for the n·m table
export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.replace(/\n$/, '').split('\n');
  const b = after.replace(/\n$/, '').split('\n');
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i]![j] =
        a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ kind: 'same', text: a[i]!, old: i + 1, new: j + 1 });
      i++;
      j++;
    } else if (i < a.length && (j === b.length || lcs[i + 1]![j]! >= lcs[i]![j + 1]!)) {
      lines.push({ kind: 'del', text: a[i]!, old: i + 1 });
      i++;
    } else {
      lines.push({ kind: 'add', text: b[j]!, new: j + 1 });
      j++;
    }
  }
  return lines;
}

// keeps `context` unchanged lines around each change and folds the rest
export function hunks(lines: DiffLine[], context = 3): Hunk[] {
  const keep = lines.map(() => false);
  lines.forEach((line, index) => {
    if (line.kind !== 'same') {
      for (
        let k = Math.max(0, index - context);
        k <= Math.min(lines.length - 1, index + context);
        k++
      ) {
        keep[k] = true;
      }
    }
  });

  const result: Hunk[] = [];
  let current: DiffLine[] = [];
  let skipped = 0;
  lines.forEach((line, index) => {
    if (keep[index]) {
      if (skipped) {
        result.push({ skipped });
        skipped = 0;
      }
      current.push(line);
    } else {
      if (current.length) {
        result.push({ lines: current });
        current = [];
      }
      skipped++;
    }
  });
  if (current.length) {
    result.push({ lines: current });
  }
  if (skipped) {
    result.push({ skipped });
  }
  return result;
}
