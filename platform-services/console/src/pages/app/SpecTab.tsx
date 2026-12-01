import { Fragment } from 'react';
import { Empty, External, Tag } from '@/components/ui';
import { shortSha } from '@/lib/format';
import { forgejoDir } from '@/lib/links';
import type { AppData } from '../AppPage';

// enough highlighting for app.yaml: comments, keys, strings, numbers and booleans
function highlight(line: string) {
  const comment = line.match(/^(\s*)(#.*)$/);
  if (comment) {
    return (
      <>
        {comment[1]}
        <span className="text-muted italic">{comment[2]}</span>
      </>
    );
  }
  const parts = line.split(
    /("[^"]*"|'[^']*'|\b\d+[a-zA-Z]*\b|\btrue\b|\bfalse\b|[\w.-]+(?=:\s|:$)|\s#.*$)/,
  );
  return parts.map((part, i) => {
    if (!part) {
      return null;
    }
    const cls = /^\s#/.test(part)
      ? 'text-muted italic'
      : /^["']/.test(part)
        ? 'text-ok'
        : /^(true|false|\d)/.test(part)
          ? 'text-warn'
          : parts[i + 1]?.startsWith(':')
            ? 'text-accent'
            : '';
    return cls ? (
      <span key={i} className={cls}>
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    );
  });
}

export function SpecTab({ app }: { app: AppData }) {
  const source = app.source;
  if (!source) {
    return (
      <Empty>
        {app.name} isn't rendered from an app.yaml; it's hand-written under kubernetes/.
      </Empty>
    );
  }
  const lines = source.yaml.replace(/\n$/, '').split('\n');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <External href={source.url} className="font-mono">
          {source.path}
        </External>
        {source.revision ? <Tag>at {shortSha(source.revision)}</Tag> : <Tag>default branch</Tag>}
        {source.changedOnMain ? (
          <Tag className="text-warn">changed on main since it was applied</Tag>
        ) : source.changedOnMain === false ? (
          <Tag className="text-ok">matches main</Tag>
        ) : null}
        <External
          href={forgejoDir(source.path.replace(/\/app\.yaml$/, ''))}
          className="ml-auto text-xs"
        >
          App directory
        </External>
        {source.repository ? (
          <External href={source.repository} className="text-xs">
            Source repository
          </External>
        ) : null}
      </div>
      <pre className="overflow-auto rounded-lg border border-line bg-panel py-3 font-mono text-xs leading-relaxed">
        {lines.map((line, i) => (
          <div key={i} className="flex hover:bg-subtle/60">
            <span className="w-12 shrink-0 pr-4 text-right text-muted/60 select-none">{i + 1}</span>
            <span className="whitespace-pre">{highlight(line)}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}
