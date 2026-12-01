import type { ReactNode } from 'react';
import { useMutation } from 'react-relay';
import type { GraphQLTaggedNode, MutationParameters } from 'relay-runtime';
import { useCan } from '@/lib/me';
import { toast } from '@/lib/toast';
import { Button } from './ui';

// a mutation button, disabled with the missing scope as its tooltip
export function Action<T extends MutationParameters>({
  mutation,
  variables,
  scope,
  done,
  confirm,
  variant,
  children,
}: {
  mutation: GraphQLTaggedNode;
  variables: T['variables'];
  scope: string;
  done: string;
  confirm?: string;
  variant?: 'default' | 'primary' | 'danger' | 'ghost';
  children: ReactNode;
}) {
  const [commit, busy] = useMutation<T>(mutation);
  const allowed = useCan(scope);

  const run = () => {
    if (confirm && !window.confirm(confirm)) {
      return;
    }
    commit({
      variables,
      onCompleted: (_, errors) =>
        errors?.length
          ? toast('error', errors.map((e) => e.message).join('; '))
          : toast('ok', done),
      onError: (error) => toast('error', error.message),
    });
  };

  return (
    <Button
      variant={variant}
      busy={busy}
      disabled={!allowed}
      title={allowed ? undefined : `needs the ${scope} scope`}
      onClick={run}
    >
      {children}
    </Button>
  );
}
