import { Maximize2, X } from 'lucide-react';
import { Suspense, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Spinner } from '@/components/ui';
import type { PopupState } from './parts';
import { isTaskRef } from './task';
import { TaskPage } from './TaskPage';

export function TaskModal() {
  const { key } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const background = (location.state as PopupState | null)?.background;

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  if (!key || !isTaskRef(key) || !background) {
    return null;
  }

  const taskRef = key.toLowerCase();
  const close = () => navigate(background);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === ref.current) {
          close();
        }
      }}
      className="m-auto max-h-[90vh] w-[min(1200px,95vw)] max-w-none overflow-y-auto rounded-lg border border-line bg-bg p-0 text-fg shadow-xl backdrop:bg-black/60"
    >
      <ErrorBoundary key={taskRef}>
        <Suspense fallback={<Spinner />}>
          <TaskPage
            taskRef={taskRef}
            actions={
              <>
                <Link
                  to={`/tasks/${taskRef}`}
                  className="text-muted hover:text-fg"
                  title="open full page"
                  aria-label="open full page"
                >
                  <Maximize2 className="size-4" />
                </Link>
                <button
                  type="button"
                  onClick={close}
                  className="text-muted hover:text-fg"
                  title="close"
                  aria-label="close"
                >
                  <X className="size-4" />
                </button>
              </>
            }
          />
        </Suspense>
      </ErrorBoundary>
    </dialog>
  );
}
