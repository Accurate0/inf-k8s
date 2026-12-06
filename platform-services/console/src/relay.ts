import { createClient } from 'graphql-ws';
import {
  Environment,
  type FetchFunction,
  Network,
  Observable,
  RecordSource,
  Store,
  type SubscribeFunction,
} from 'relay-runtime';
import { getAccessToken, onTokenRenewed, signInAgain } from './auth';
import { toast } from './lib/toast';

// dev proxies /v1/graphql to the router, so it needs no cors entry
const HTTP = import.meta.env.DEV ? '/v1/graphql' : 'https://graph.ortzi.cloud/v1/graphql';
const WS = import.meta.env.DEV
  ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/v1/graphql`
  : 'wss://graph.ortzi.cloud/v1/graphql';

const CLIENT_HEADERS = {
  'x-graph-client-name': 'console',
  'x-graph-client-version':
    document.querySelector<HTMLMetaElement>('meta[name=version]')?.content ?? 'dev',
};

interface GraphQLError {
  message: string;
  path?: readonly (string | number)[];
  extensions?: { affectedPath?: string };
}

interface GraphQLResponse {
  data?: Record<string, unknown> | null;
  errors?: GraphQLError[];
}

const errorPath = (error: GraphQLError) =>
  error.path?.join('.') ?? error.extensions?.affectedPath ?? '';

// relay turns field errors into nulls; a missing root field fails the page, deeper ones say so in a toast
function surfaceErrors(body: GraphQLResponse): GraphQLResponse {
  const errors = body.errors ?? [];
  if (!errors.length) {
    return body;
  }

  const fatal = errors.filter((error) => {
    const root = errorPath(error).split('.')[0];
    return !body.data || !root || body.data[root] == null;
  });
  if (fatal.length) {
    throw new Error(fatal.map((error) => error.message).join('\n'));
  }

  for (const error of errors) {
    console.warn('graphql field error', errorPath(error), error);
    toast('error', error.message);
  }
  return body;
}

const fetchFn: FetchFunction = async (request, variables) => {
  const token = getAccessToken();
  const response = await fetch(HTTP, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...CLIENT_HEADERS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: request.text, variables }),
  });

  if (response.status === 401) {
    await signInAgain();
  }
  if (response.status === 403) {
    throw new Error("Your account isn't allowed to use the console (console_users group).");
  }
  if (!response.ok) {
    throw new Error(`GraphQL request failed: ${response.status}`);
  }
  return surfaceErrors((await response.json()) as GraphQLResponse) as never;
};

// the router reads the token from connection_init; reconnect when it's renewed
const ws = createClient({
  url: WS,
  lazy: true,
  retryAttempts: Infinity,
  connectionParams: () => ({
    Authorization: `Bearer ${getAccessToken() ?? ''}`,
    ...CLIENT_HEADERS,
  }),
});
onTokenRenewed(() => ws.terminate());

const subscribeFn: SubscribeFunction = (request, variables) =>
  Observable.create((sink) =>
    ws.subscribe(
      { operationName: request.name, query: request.text ?? '', variables },
      {
        next: (value) => {
          try {
            sink.next(surfaceErrors(value as GraphQLResponse) as never);
          } catch (error) {
            sink.error(error as Error);
          }
        },
        error: (error) => sink.error(error instanceof Error ? error : new Error(String(error))),
        complete: sink.complete,
      },
    ),
  );

export const environment = new Environment({
  network: Network.create(fetchFn, subscribeFn),
  store: new Store(new RecordSource()),
});
