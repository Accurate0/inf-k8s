import { useSyncExternalStore } from 'react';

export interface DialogRequest {
  id: number;
  message: string;
  action: string;
  danger: boolean;
  input?: { placeholder?: string };
  resolve: (value: string | null) => void;
}

interface Options {
  action?: string;
  danger?: boolean;
}

let queue: DialogRequest[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function open(request: Omit<DialogRequest, 'id' | 'resolve'>): Promise<string | null> {
  return new Promise((resolve) => {
    const id = next++;
    queue = [...queue, { ...request, id, resolve }];
    emit();
  });
}

export async function confirmDialog(message: string, options: Options = {}): Promise<boolean> {
  const answer = await open({
    message,
    action: options.action ?? 'Confirm',
    danger: options.danger ?? false,
  });

  return answer !== null;
}

export function promptDialog(
  message: string,
  options: Options & { placeholder?: string } = {},
): Promise<string | null> {
  return open({
    message,
    action: options.action ?? 'OK',
    danger: options.danger ?? false,
    input: { placeholder: options.placeholder },
  });
}

export function settle(id: number, value: string | null) {
  const request = queue.find((r) => r.id === id);
  queue = queue.filter((r) => r.id !== id);
  emit();
  request?.resolve(value);
}

export const useDialogs = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => queue,
  );
