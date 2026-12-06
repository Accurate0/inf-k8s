import type { ReactNode } from 'react';
import type { GraphQLTaggedNode, MutationParameters } from 'relay-runtime';
import { useAction } from '@/lib/action';
import { confirmDialog } from '@/lib/dialog';
import { Button } from './ui';

// a mutation button, disabled with the missing scope as its tooltip
export function Action<T extends MutationParameters>({
  mutation,
  variables,
  scope,
  done,
  confirm,
  variant,
  onDone,
  children,
}: {
  mutation: GraphQLTaggedNode;
  variables: T['variables'];
  scope: string;
  done: string;
  confirm?: string;
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  onDone?: () => void;
  children: ReactNode;
}) {
  const { run, busy, allowed, denied } = useAction<T>(mutation, scope);

  const click = async () => {
    if (confirm && !(await confirmDialog(confirm, { danger: variant === 'danger' }))) {
      return;
    }

    run(variables, done, () => onDone?.());
  };

  return (
    <Button
      variant={variant}
      busy={busy}
      disabled={!allowed}
      title={denied}
      onClick={() => void click()}
    >
      {children}
    </Button>
  );
}
