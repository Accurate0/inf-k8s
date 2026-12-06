import { useEffect, useRef, useState, type FormEvent } from 'react';
import { type DialogRequest, settle, useDialogs } from '@/lib/dialog';
import { Button } from './ui';

export function Dialogs() {
  const dialogs = useDialogs();
  const current = dialogs[0];

  return current ? <Dialog key={current.id} request={current} /> : null;
}

function Dialog({ request }: { request: DialogRequest }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    settle(request.id, value);
  };

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        settle(request.id, null);
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          settle(request.id, null);
        }
      }}
      className="m-auto w-full max-w-md rounded-lg border border-line bg-panel p-0 text-fg shadow-xl backdrop:bg-black/60"
    >
      <form onSubmit={submit} className="flex flex-col gap-4 p-5">
        <p className="text-sm break-words">{request.message}</p>

        {request.input ? (
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={request.input.placeholder}
            autoFocus
            className="h-8 rounded-md border border-line bg-panel px-2 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" onClick={() => settle(request.id, null)}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={request.danger ? 'danger' : 'primary'}
            autoFocus={!request.input}
          >
            {request.action}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
