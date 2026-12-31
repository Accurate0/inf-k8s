import { Suspense, useDeferredValue, useEffect, useState } from 'react';
import { graphql, useLazyLoadQuery } from 'react-relay';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { cn } from '@/lib/cn';
import type { SimilarTasksQuery } from './__generated__/SimilarTasksQuery.graphql';
import { StatusLozenge, TaskLink, TypeIcon } from './parts';
import { isClosed } from './task';

const DEBOUNCE_MS = 300;
const MIN_TITLE = 4;

export function SimilarTasks({
  board,
  title,
  body,
}: {
  board: string;
  title: string;
  body: string;
}) {
  const [settled, setSettled] = useState({ title: '', body: '' });
  const deferred = useDeferredValue(settled);

  useEffect(() => {
    const timer = setTimeout(
      () => setSettled({ title: title.trim(), body: body.trim() }),
      DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [title, body]);

  if (deferred.title.length < MIN_TITLE) {
    return null;
  }

  return (
    <ErrorBoundary fallback={() => null}>
      <Suspense fallback={null}>
        <Matches board={board} title={deferred.title} body={deferred.body} />
      </Suspense>
    </ErrorBoundary>
  );
}

function Matches({ board, title, body }: { board: string; title: string; body: string }) {
  const data = useLazyLoadQuery<SimilarTasksQuery>(
    graphql`
      query SimilarTasksQuery($board: String!, $title: String!, $body: String!) {
        tasksSimilar(board: $board, title: $title, body: $body, first: 5) {
          score
          task {
            id
            ref
            type
            title
            status
          }
        }
      }
    `,
    { board, title, body },
    { fetchPolicy: 'store-or-network' },
  );

  const hits = data.tasksSimilar ?? [];
  if (!hits.length) {
    return null;
  }

  return (
    <div className="rounded-md border border-warn/40 bg-warn/5 p-3">
      <h4 className="mb-1.5 text-xs font-medium text-warn">Similar tasks</h4>
      <ul className="space-y-1">
        {hits.map(({ task }) => (
          <li key={task.id} className="flex items-center gap-2 text-sm">
            <TypeIcon type={task.type} />
            <TaskLink
              to={`/tasks/${task.ref}`}
              className="font-mono text-xs text-accent hover:underline"
            >
              {task.ref}
            </TaskLink>
            <span
              className={cn(
                'min-w-0 flex-1 truncate',
                isClosed(task.status) && 'text-muted line-through',
              )}
            >
              {task.title}
            </span>
            <StatusLozenge status={task.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
