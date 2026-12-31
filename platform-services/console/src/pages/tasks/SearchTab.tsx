import { BookOpen, Search } from 'lucide-react';
import { Suspense, useDeferredValue, useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { NavLink, useSearchParams } from 'react-router';
import { Card, Empty, Spinner } from '@/components/ui';
import { ago } from '@/lib/format';
import { inputClass } from '../flags/flags';
import type { SearchTabQuery, TasksStatus } from './__generated__/SearchTabQuery.graphql';
import { PageStatusLozenge } from '../docs/status';
import { StatusLozenge, TaskLink, TypeIcon } from './parts';
import { TYPE_META, TYPES, type TaskType } from './task';

const OPEN: TasksStatus[] = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW'];

const FIELD_LABEL: Record<string, string> = {
  REF: 'ref',
  TITLE: 'title',
  BODY: 'description',
  COMMENT: 'comment',
};

export function SearchTab({ board }: { board: string }) {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [everywhere, setEverywhere] = useState(false);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<TaskType | ''>('');

  useEffect(() => {
    const timer = setTimeout(
      () =>
        setParams(
          (current) => {
            const next = new URLSearchParams(current);
            if (text.trim()) {
              next.set('q', text.trim());
            } else {
              next.delete('q');
            }
            return next;
          },
          { replace: true },
        ),
      300,
    );
    return () => clearTimeout(timer);
  }, [text, setParams]);

  const query = params.get('q') ?? '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-9 w-[32rem] max-w-full items-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm">
          <Search className="size-4 text-muted" />
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='Search tasks, comments and pages: "phrase", -exclude, or'
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as TaskType | '')}
          className={inputClass}
        >
          <option value="">Any type</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_META[t]!.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm text-muted">
          <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />
          Open and current only
        </label>
        <label className="flex items-center gap-1.5 text-sm text-muted">
          <input
            type="checkbox"
            checked={everywhere}
            onChange={(e) => setEverywhere(e.target.checked)}
          />
          All boards
        </label>
      </div>

      {query ? (
        <Suspense fallback={<Spinner label="searching" />}>
          <Results
            query={query}
            board={everywhere ? null : board}
            type={type}
            statuses={open ? OPEN : null}
          />
        </Suspense>
      ) : (
        <Card>
          <Empty>
            Search every task on the board, done ones and comments included, and the board's pages.
          </Empty>
        </Card>
      )}
    </div>
  );
}

function Results({
  query,
  board,
  type,
  statuses,
}: {
  query: string;
  board: string | null;
  type: TaskType | '';
  statuses: TasksStatus[] | null;
}) {
  const variables = useDeferredValue({
    query,
    filter: { board, type: type ? [type] : null, status: statuses },
  });
  const data = useLazyLoadQuery<SearchTabQuery>(
    graphql`
      query SearchTabQuery($query: String!, $filter: TasksFilter!) {
        tasksSearch(query: $query, filter: $filter, first: 50) {
          totalCount
          edges {
            score
            matches {
              field
              snippet
              highlights {
                start
                length
              }
              comment {
                id
                author
                agent
                createdAt
              }
            }
            node {
              __typename
              ... on TasksTask {
                id
                ref
                type
                title
                status
                updatedAt
              }
              ... on TasksPage {
                id
                path
                title
                pageStatus: status
                updatedAt
              }
            }
          }
        }
      }
    `,
    variables,
    { fetchPolicy: 'store-and-network' },
  );

  const edges = data.tasksSearch?.edges ?? [];
  if (!edges.length) {
    return (
      <Card>
        <Empty>Nothing matches {JSON.stringify(query)}.</Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">
        {data.tasksSearch!.totalCount} result{data.tasksSearch!.totalCount === 1 ? '' : 's'}
        {data.tasksSearch!.totalCount > edges.length ? `, showing the best ${edges.length}` : ''}
      </p>
      <ul className="divide-y divide-line rounded-md border border-line bg-panel">
        {edges.map(({ node, matches }) => {
          if (node.__typename === '%other') {
            return null;
          }

          const snippets = matches
            .filter((match) => match.field === 'BODY' || match.field === 'COMMENT')
            .map((match) => (
              <p key={match.field} className="text-xs text-muted">
                <span className="mr-1.5 font-medium text-fg/70">
                  {match.comment
                    ? `comment by ${match.comment.agent ? `${match.comment.author}/${match.comment.agent}` : match.comment.author}`
                    : node.__typename === 'TasksPage'
                      ? 'page'
                      : FIELD_LABEL[match.field]}
                </span>
                <Highlighted match={match} text={match.snippet} />
              </p>
            ));
          const title = matches.find((m) => m.field === 'TITLE');

          if (node.__typename === 'TasksPage') {
            return (
              <li key={node.id}>
                <NavLink
                  to={`/pages/${node.path}`}
                  className="block space-y-1.5 px-4 py-3 hover:bg-subtle/60"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <BookOpen className="size-4 text-muted" />
                    <span className="font-mono text-xs text-muted">{node.path}</span>
                    <span className="truncate font-medium">
                      <Highlighted match={title} text={node.title} />
                    </span>
                    <PageStatusLozenge status={node.pageStatus} />
                    <span className="ml-auto shrink-0 text-xs text-muted">
                      {ago(node.updatedAt)}
                    </span>
                  </div>
                  {snippets}
                </NavLink>
              </li>
            );
          }

          return (
            <li key={node.id}>
              <TaskLink
                to={`/tasks/${node.ref}`}
                className="block space-y-1.5 px-4 py-3 hover:bg-subtle/60"
              >
                <div className="flex items-center gap-2 text-sm">
                  <TypeIcon type={node.type} />
                  <span className="font-mono text-xs text-muted">{node.ref}</span>
                  <span className="truncate font-medium">
                    <Highlighted match={title} text={node.title} />
                  </span>
                  <StatusLozenge status={node.status} />
                  <span className="ml-auto shrink-0 text-xs text-muted">{ago(node.updatedAt)}</span>
                </div>
                {snippets}
              </TaskLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Highlighted({
  match,
  text,
}: {
  match?: { snippet: string; highlights: readonly { start: number; length: number }[] };
  text: string;
}) {
  if (!match?.highlights.length) {
    return <>{text}</>;
  }

  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const { start, length } of match.highlights) {
    if (start > at) {
      parts.push(match.snippet.slice(at, start));
    }
    parts.push(
      <mark key={start} className="rounded-sm bg-warn/25 px-0.5 text-fg">
        {match.snippet.slice(start, start + length)}
      </mark>,
    );
    at = start + length;
  }
  if (at < match.snippet.length) {
    parts.push(match.snippet.slice(at));
  }
  return <>{parts}</>;
}
