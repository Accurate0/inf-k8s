import type { GraphQLTaggedNode, MutationParameters } from 'relay-runtime';
import { useAction } from '@/lib/action';
import { promptDialog } from '@/lib/dialog';
import { RequestError } from '@/relay';

const CODE = 'WORKFLOW_RULE';
const PREFIX = new RegExp(`^${CODE}: `, 'gm');

export function workflowBlock(error: unknown): string | null {
  if (!(error instanceof Error)) {
    return null;
  }

  const coded = error instanceof RequestError && error.codes.includes(CODE);
  if (!coded && !new RegExp(`^${CODE}:`, 'm').test(error.message)) {
    return null;
  }
  return error.message.replace(PREFIX, '').trim() || 'A workflow rule blocks this move';
}

type Move = MutationParameters & { variables: { override?: string | null } };

export function useMove<T extends Move>(mutation: GraphQLTaggedNode, scope: string) {
  const action = useAction<T>(mutation, scope);

  const run = (
    variables: T['variables'],
    done: string,
    onDone?: (response: T['response']) => void,
  ) =>
    action.run(variables, done, onDone, (error) => {
      const blocked = workflowBlock(error);
      if (blocked === null) {
        return false;
      }

      void promptDialog(`${blocked}. Move anyway?`, {
        action: 'Override with reason',
        placeholder: 'Why this move is right anyway',
      }).then((reason) => {
        if (reason?.trim()) {
          action.run({ ...variables, override: reason.trim() }, `${done}, overriding`, onDone);
        }
      });
      return true;
    });

  return { ...action, run };
}
