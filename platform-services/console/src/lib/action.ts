import { useMutation } from 'react-relay';
import type { GraphQLTaggedNode, MutationParameters } from 'relay-runtime';
import { useCan } from './me';
import { toast } from './toast';

// runs a mutation with a toast for the outcome; forms build their variables when they submit
export function useAction<T extends MutationParameters>(
  mutation: GraphQLTaggedNode,
  scope: string,
) {
  const [commit, busy] = useMutation<T>(mutation);
  const allowed = useCan(scope);

  const run = (
    variables: T['variables'],
    done: string,
    onDone?: (response: T['response']) => void,
    onFailed?: (error: Error) => boolean,
  ) =>
    commit({
      variables,
      onCompleted: (response, errors) => {
        if (errors?.length) {
          const message = errors.map((e) => e.message).join('; ');
          if (!onFailed?.(new Error(message))) {
            toast('error', message);
          }
          return;
        }

        toast('ok', done);
        onDone?.(response);
      },
      onError: (error) => {
        if (!onFailed?.(error)) {
          toast('error', error.message);
        }
      },
    });

  return { run, busy, allowed, denied: allowed ? undefined : `needs the ${scope} scope` };
}
