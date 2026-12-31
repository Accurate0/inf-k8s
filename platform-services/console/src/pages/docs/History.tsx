import { History as HistoryIcon, RotateCcw } from 'lucide-react';
import { Suspense } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { useSearchParams } from 'react-router';
import { Diff } from '@/components/Diff';
import { Button, Card, Empty, Spinner } from '@/components/ui';
import { useAction } from '@/lib/action';
import { cn } from '@/lib/cn';
import { absolute, ago } from '@/lib/format';
import { WRITE } from '../tasks/task';
import type { HistoryDiffQuery } from './__generated__/HistoryDiffQuery.graphql';
import type { HistoryQuery } from './__generated__/HistoryQuery.graphql';
import type { HistoryRestoreMutation } from './__generated__/HistoryRestoreMutation.graphql';

const restore = graphql`
  mutation HistoryRestoreMutation($page: String!, $version: Int!, $baseVersion: Int!) {
    tasksRestorePageVersion(page: $page, version: $version, baseVersion: $baseVersion) {
      id
      title
      body
      version
      updatedBy
      updatedAt
      versions(first: 100) {
        id
        version
        title
        author
        message
        size
        createdAt
      }
    }
  }
`;

export function History({ path, fetchKey }: { path: string; fetchKey: number }) {
  const [params, setParams] = useSearchParams();
  const data = useLazyLoadQuery<HistoryQuery>(
    graphql`
      query HistoryQuery($page: String!) {
        tasksPage(page: $page) {
          id
          title
          version
          versions(first: 100) {
            id
            version
            title
            author
            message
            size
            createdAt
          }
        }
      }
    `,
    { page: path },
    { fetchPolicy: 'store-and-network', fetchKey },
  );
  const undo = useAction<HistoryRestoreMutation>(restore, WRITE);

  const page = data.tasksPage;
  if (!page) {
    return (
      <Card>
        <Empty>No page at {path}.</Empty>
      </Card>
    );
  }

  const to = Number(params.get('to') ?? page.version);
  const from = Number(params.get('from') ?? Math.max(1, to - 1));
  const pick = (key: 'from' | 'to', version: number) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set(key, String(version));
        return next;
      },
      { replace: true },
    );

  return (
    <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
      <Card
        title={
          <span className="flex items-center gap-1.5">
            <HistoryIcon className="size-4" />
            {page.versions.length} version{page.versions.length === 1 ? '' : 's'}
          </span>
        }
        className="h-fit"
      >
        <ul className="divide-y divide-line">
          {page.versions.map((version) => (
            <li key={version.id} className="space-y-1 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold">v{version.version}</span>
                <span className="truncate">{version.author}</span>
                <span className="ml-auto text-xs text-muted" title={absolute(version.createdAt)}>
                  {ago(version.createdAt)}
                </span>
              </div>
              {version.message ? <p className="text-xs text-muted">{version.message}</p> : null}
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => pick('from', version.version)}
                  className={cn(
                    'rounded border border-line px-1.5 py-0.5 hover:bg-subtle',
                    from === version.version && 'border-bad/50 bg-bad/10 text-bad',
                  )}
                >
                  from
                </button>
                <button
                  onClick={() => pick('to', version.version)}
                  className={cn(
                    'rounded border border-line px-1.5 py-0.5 hover:bg-subtle',
                    to === version.version && 'border-ok/50 bg-ok/10 text-ok',
                  )}
                >
                  to
                </button>
                {version.version !== page.version ? (
                  <Button
                    variant="ghost"
                    className="ml-auto h-6 px-1.5 text-xs"
                    disabled={!undo.allowed}
                    title={undo.denied}
                    busy={undo.busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Restore version ${version.version}? It is saved as a new version.`,
                        )
                      ) {
                        undo.run(
                          { page: page.id, version: version.version, baseVersion: page.version },
                          `restored version ${version.version}`,
                        );
                      }
                    }}
                  >
                    <RotateCcw className="size-3" />
                    Restore
                  </Button>
                ) : (
                  <span className="ml-auto text-muted">current</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Suspense fallback={<Spinner label="loading versions" />}>
        <VersionDiff id={page.id} from={from} to={to} />
      </Suspense>
    </div>
  );
}

function VersionDiff({ id, from, to }: { id: string; from: number; to: number }) {
  const data = useLazyLoadQuery<HistoryDiffQuery>(
    graphql`
      query HistoryDiffQuery($page: String!, $from: Int!, $to: Int!) {
        tasksPage(page: $page) {
          before: pageVersion(version: $from) {
            title
            body
          }
          after: pageVersion(version: $to) {
            title
            body
          }
        }
      }
    `,
    { page: id, from, to },
  );

  const before = data.tasksPage?.before;
  const after = data.tasksPage?.after;
  if (!before || !after) {
    return (
      <Card>
        <Empty>That version does not exist.</Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {before.title !== after.title ? (
        <p className="text-sm">
          Title: <span className="text-bad line-through">{before.title}</span> →{' '}
          <span className="text-ok">{after.title}</span>
        </p>
      ) : null}
      <Diff before={before.body} after={after.body} title={`v${from} → v${to}`} />
    </div>
  );
}
