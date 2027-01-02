import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { SpanStatusCode } from '@opentelemetry/api';
import { InMemorySpanExporter } from '@opentelemetry/sdk-trace-base';
import { createClient } from 'graphql-ws/client';
import { Authenticator } from '../src/auth.ts';
import { executableSchema } from '../src/schema.ts';
import { server } from '../src/server.ts';
import { startTracing } from '../src/tracing.ts';
import { fetcher, JWKS, keypair, passports } from '../src/testing.ts';

const exporter = new InMemorySpanExporter();
const stop = startTracing('tasks', undefined, exporter);
const passport = passports('tasks');
const router = keypair('router-1');

const schema = executableSchema({
  sdl: `
    type Query {
      ok: Boolean
      secret: Boolean @requiresScopes(scopes: [["a:read", "b:read"], ["admin"]])
    }
    type Subscription { ticks: Int }
    type Thing @key(fields: "id") { id: ID! }
  `,
  entities: ['Thing'],
  resolvers: {
    Query: { ok: () => true, secret: () => true },
    Subscription: {
      ticks: async function* () {
        yield 1;
      },
    },
  },
});

const app = server(
  schema,
  new Authenticator(
    { audience: 'tasks', jwks: JWKS },
    fetcher({ '/.well-known/passport.jwks': { keys: [router.jwk] } }),
  ),
);

after(async () => {
  await app.close();
  await stop();
});

const serverSpan = async (headers: Record<string, string>, query: string) => {
  exporter.reset();
  const response = await app.inject({
    method: 'POST',
    url: '/v1/graphql',
    headers,
    payload: { query },
  });
  const span = exporter.getFinishedSpans().find((each) => each.name === 'POST /v1/graphql');
  assert.ok(span);
  return { status: response.statusCode, code: span.status.code };
};

test('client errors leave the server span unset', async () => {
  const unauthenticated = await serverSpan({}, '{ ok }');
  assert.equal(unauthenticated.status, 401);
  assert.equal(unauthenticated.code, SpanStatusCode.UNSET);

  const invalid = await serverSpan(
    { 'x-graph-passport': router.token(passport(['tasks:task:read'])) },
    '{ missing }',
  );
  assert.equal(invalid.status, 400);
  assert.equal(invalid.code, SpanStatusCode.UNSET);
});

test('a field runs only for a caller holding every scope of one alternative', async () => {
  const query = async (scopes: string[]) => {
    const response = await app.inject({
      method: 'POST',
      url: '/v1/graphql',
      headers: { 'x-graph-passport': router.token(passport(scopes)) },
      payload: { query: '{ secret }' },
    });
    return response.json();
  };

  for (const scopes of [[], ['a:read']]) {
    const body = await query(scopes);
    assert.equal(body.data.secret, null);
    assert.equal(body.errors[0].extensions.code, 'FORBIDDEN');
    assert.equal(body.errors[0].message, 'missing scope a:read b:read or admin');
  }
  for (const scopes of [['a:read', 'b:read'], ['admin']]) {
    assert.deepEqual(await query(scopes), { data: { secret: true } });
  }
});

test('websockets need the router passport', async () => {
  await app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = app.server.address() as AddressInfo;

  const first = async (connectionParams: Record<string, unknown>) => {
    const client = createClient({
      url: `ws://127.0.0.1:${port}/v1/graphql/ws`,
      connectionParams,
      webSocketImpl: WebSocket,
      retryAttempts: 0,
    });
    try {
      for await (const result of client.iterate({ query: 'subscription { ticks }' })) {
        return result.data;
      }
    } finally {
      await client.dispose();
    }
  };

  await assert.rejects(first({}), (event: unknown) => (event as CloseEvent).code === 4403);
  assert.deepEqual(
    { ...(await first({ 'X-Graph-Passport': router.token(passport([])) })) },
    { ticks: 1 },
  );
});
