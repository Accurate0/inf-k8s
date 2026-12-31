import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { SpanStatusCode } from '@opentelemetry/api';
import { InMemorySpanExporter } from '@opentelemetry/sdk-trace-base';
import { buildSchema } from 'graphql';
import { Authenticator } from '../src/auth.ts';
import { server } from '../src/server.ts';
import { startTracing } from '../src/tracing.ts';
import { fetcher, JWKS, keypair, passport } from './helpers.ts';

const exporter = new InMemorySpanExporter();
const stop = startTracing(undefined, exporter);
const router = keypair('router-1');

const app = server(
  buildSchema('type Query { ok: Boolean }'),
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
