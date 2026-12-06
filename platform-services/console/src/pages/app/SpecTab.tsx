import { Fragment, Suspense, useMemo } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Empty, External, Spinner, Tag } from '@/components/ui';
import { cn } from '@/lib/cn';
import { type DiffLine, diffLines, hunks } from '@/lib/diff';
import { shortSha } from '@/lib/format';
import { forgejoCompare, forgejoDir } from '@/lib/links';
import type { AppData, AppDeliveryKey } from '../AppPage';
import { useDelivery } from './delivery';
import type { SpecTabMainQuery } from './__generated__/SpecTabMainQuery.graphql';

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

export function SpecTab({ app, delivery }: { app: AppData; delivery: AppDeliveryKey }) {
  const source = app.source;
  const changedOnMain = useDelivery(delivery).source?.changedOnMain;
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
        {changedOnMain ? (
          <>
            <Tag className="text-warn">changed on main since it was applied</Tag>
            {source.revision ? (
              <External href={forgejoCompare(source.revision)} className="text-xs">
                Compare in Forgejo
              </External>
            ) : null}
          </>
        ) : changedOnMain === false ? (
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
      {changedOnMain ? (
        <ErrorBoundary fallback={() => null}>
          <Suspense fallback={<Spinner label="Loading main's app.yaml…" />}>
            <MainDiff app={app.name} applied={source.yaml} />
          </Suspense>
        </ErrorBoundary>
      ) : null}
      {changedOnMain ? <h3 className="pt-2 text-xs font-medium text-muted">Applied</h3> : null}
      <pre className="overflow-y-auto rounded-lg border border-line bg-panel py-3 font-mono text-xs leading-relaxed">
        {lines.map((line, i) => (
          <div key={i} className="flex hover:bg-subtle/60">
            <span className="w-12 shrink-0 pr-4 text-right text-muted/60 select-none">{i + 1}</span>
            <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
              {highlight(line)}
            </span>
          </div>
        ))}
      </pre>
    </div>
  );
}

const ROW: Record<DiffLine['kind'], string> = {
  same: '',
  add: 'bg-ok/12',
  del: 'bg-bad/12',
};

const SIGN: Record<DiffLine['kind'], string> = { same: ' ', add: '+', del: '-' };

// fetched apart from the page so the tab still renders if the field isn't served yet
function MainDiff({ app, applied }: { app: string; applied: string }) {
  const data = useLazyLoadQuery<SpecTabMainQuery>(
    graphql`
      query SpecTabMainQuery($name: String!) {
        fluxApp(name: $name) {
          source {
            yamlOnMain
          }
        }
      }
    `,
    { name: app },
    { fetchPolicy: 'store-and-network' },
  );
  const main = data.fluxApp?.source?.yamlOnMain;
  const diff = useMemo(() => (main ? hunks(diffLines(applied, main)) : []), [applied, main]);
  if (!main) {
    return null;
  }

  const added = diff
    .flatMap((h) => ('lines' in h ? h.lines : []))
    .filter((l) => l.kind === 'add').length;
  const removed = diff
    .flatMap((h) => ('lines' in h ? h.lines : []))
    .filter((l) => l.kind === 'del').length;

  return (
    <div className="overflow-hidden rounded-lg border border-warn/40 bg-panel">
      <div className="flex items-center gap-3 border-b border-line px-3 py-2 text-xs">
        <span className="font-medium">Applied → main</span>
        <span className="text-ok">+{added}</span>
        <span className="text-bad">−{removed}</span>
      </div>
      <pre className="overflow-y-auto py-1 font-mono text-xs leading-relaxed">
        {diff.map((hunk, h) =>
          'skipped' in hunk ? (
            <div key={h} className="bg-subtle/60 px-3 py-0.5 text-muted select-none">
              ⋯ {hunk.skipped} unchanged line{hunk.skipped === 1 ? '' : 's'}
            </div>
          ) : (
            hunk.lines.map((line, i) => (
              <div key={`${h}/${i}`} className={cn('flex', ROW[line.kind])}>
                <span className="w-10 shrink-0 pr-2 text-right text-muted/60 select-none">
                  {line.kind === 'add' ? '' : line.old}
                </span>
                <span className="w-10 shrink-0 pr-2 text-right text-muted/60 select-none">
                  {line.kind === 'del' ? '' : line.new}
                </span>
                <span
                  className={cn(
                    'w-4 shrink-0 select-none',
                    line.kind === 'add' && 'text-ok',
                    line.kind === 'del' && 'text-bad',
                  )}
                >
                  {SIGN[line.kind]}
                </span>
                <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {highlight(line.text)}
                </span>
              </div>
            ))
          ),
        )}
      </pre>
    </div>
  );
}
