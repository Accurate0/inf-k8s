import { createClient } from 'graphql-ws';
import { meros } from 'meros/browser';
import {
  Environment,
  type FetchFunction,
  type GraphQLResponse as RelayResponse,
  Network,
  Observable,
  RecordSource,
  type RequestParameters,
  Store,
  type SubscribeFunction,
  type Variables,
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
  extensions?: { affectedPath?: string; code?: string; [key: string]: unknown };
}

interface GraphQLResponse {
  data?: Record<string, unknown> | null;
  errors?: GraphQLError[];
  hasNext?: boolean;
}

interface Incremental {
  data?: Record<string, unknown> | null;
  path: (string | number)[];
  label?: string;
  errors?: GraphQLError[];
}

interface Subsequent {
  incremental?: Incremental[];
  hasNext: boolean;
}

// the legacy defer format carries label and path on each entry, which is what relay reads
const ACCEPT = 'multipart/mixed;deferSpec=20220824, application/json';

export class RequestError extends Error {
  readonly codes: string[];
  readonly extensions: Record<string, unknown>[];

  constructor(errors: GraphQLError[]) {
    super(
      errors
        .map((error) => {
          const code = error.extensions?.code;
          return typeof code === 'string' ? `${code}: ${error.message}` : error.message;
        })
        .join('\n'),
    );
    this.codes = errors.flatMap((error) =>
      typeof error.extensions?.code === 'string' ? [error.extensions.code] : [],
    );
    this.extensions = errors.map((error) => error.extensions ?? {});
  }
}

const errorPath = (error: GraphQLError) =>
  error.path?.join('.') ?? error.extensions?.affectedPath ?? '';

function toastErrors(errors: GraphQLError[] | undefined) {
  for (const error of errors ?? []) {
    console.warn('graphql field error', errorPath(error), error);
    toast('error', error.message);
  }
}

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
    throw new RequestError(fatal);
  }

  toastErrors(errors);
  return body;
}

async function post(request: RequestParameters, variables: Variables): Promise<Response> {
  const token = getAccessToken();
  const response = await fetch(HTTP, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: ACCEPT,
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
  return response;
}

const fetchFn: FetchFunction = (request, variables) =>
  Observable.create<RelayResponse>((sink) => {
    (async () => {
      const parts = await meros<GraphQLResponse & Subsequent>(await post(request, variables));
      if (parts instanceof Response) {
        sink.next(surfaceErrors((await parts.json()) as GraphQLResponse) as RelayResponse);
        sink.complete();
        return;
      }

      let first = true;
      for await (const part of parts) {
        if (!part.json) {
          continue;
        }

        if (first) {
          first = false;
          sink.next(surfaceErrors(part.body) as RelayResponse);
          continue;
        }

        const { incremental = [], hasNext } = part.body;
        for (const entry of incremental) {
          toastErrors(entry.errors);
        }
        if (incremental.length) {
          sink.next(
            incremental.map((entry: Incremental) => ({
              data: entry.data ?? {},
              path: entry.path,
              label: entry.label,
              hasNext,
            })) as RelayResponse,
          );
        }
      }
      sink.complete();
    })().catch((error: unknown) =>
      sink.error(error instanceof Error ? error : new Error(String(error))),
    );
  });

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

const reconnectListeners = new Set<() => void>();
let connected = false;
ws.on('connected', () => {
  if (connected) {
    for (const listener of reconnectListeners) {
      listener();
    }
  }
  connected = true;
});

export const onReconnected = (listener: () => void) => {
  reconnectListeners.add(listener);
  return () => {
    reconnectListeners.delete(listener);
  };
};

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
