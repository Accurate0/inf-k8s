import type { FastifyInstance } from 'fastify';
import { execute, type GraphQLSchema, subscribe, validate } from 'graphql';
import { useServer } from 'graphql-ws/use/ws';
import { WebSocketServer } from 'ws';
import { AuthError, type Authenticator, PASSPORT_HEADER, type Principal } from './auth.ts';

export const WEBSOCKET_PATH = '/v1/graphql/ws';

export function socket(app: FastifyInstance, schema: GraphQLSchema, auth: Authenticator): void {
  const wss = new WebSocketServer({ server: app.server, path: WEBSOCKET_PATH });
  const principals = new WeakMap<object, Principal>();

  const server = useServer(
    {
      schema,
      execute,
      subscribe,
      validate,
      onConnect: async (ctx) => {
        const params = ctx.connectionParams ?? {};
        const passport = Object.entries(params).find(
          ([key]) => key.toLowerCase() === PASSPORT_HEADER,
        )?.[1];
        try {
          principals.set(
            ctx,
            await auth.authenticate(typeof passport === 'string' ? passport : undefined),
          );
          return true;
        } catch (error) {
          if (error instanceof AuthError) {
            console.log(`ws rejected: ${error.message}`);
            return false;
          }
          throw error;
        }
      },
      context: (ctx) => ({ principal: principals.get(ctx) }),
      onSubscribe: (ctx, id, payload) => {
        console.log(
          `ws subscribe ${id} ${payload.operationName ?? 'anonymous'} ${principals.get(ctx)?.subject ?? ''}`.trimEnd(),
        );
      },
      onComplete: (_ctx, id) => {
        console.log(`ws complete ${id}`);
      },
    },
    wss,
  );

  app.addHook('onClose', async () => {
    await server.dispose();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
  });
}
