import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  alertmanagerEvents,
  type IncomingEvent,
  liveEvent,
  pullRequestEvents,
  pushEvents,
} from './automations/sources.ts';

export const HOOKS_PATH = '/v1/hooks';

export interface HookSecrets {
  alertmanager?: string;
  bridge?: string;
  forgejo?: string;
}

export type Ingest = (events: IncomingEvent[]) => Promise<number>;

export type SyncApplications = (names: string[]) => Promise<{ live: number; deleted: number }>;

const errors = (message: string, code: string) => ({ errors: [{ message, extensions: { code } }] });

function same(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function bearer(request: FastifyRequest, secret: string): boolean {
  const header = request.headers.authorization;
  const token = typeof header === 'string' ? header.replace(/^Bearer\s+/i, '') : '';
  return Boolean(token) && same(token, secret);
}

function signed(request: FastifyRequest, body: Buffer, secret: string): boolean {
  const header = request.headers['x-forgejo-signature'] ?? request.headers['x-gitea-signature'];
  const signature = typeof header === 'string' ? header.replace(/^sha256=/, '') : '';
  const expected = createHmac('sha256', secret).update(body).digest('hex');
  return Boolean(signature) && same(signature.toLowerCase(), expected);
}

const isApplicationList = (payload: unknown): payload is { applications: string[] } =>
  typeof payload === 'object' &&
  payload !== null &&
  Array.isArray((payload as { applications?: unknown }).applications) &&
  (payload as { applications: unknown[] }).applications.every((name) => typeof name === 'string');

const parse = (body: Buffer): unknown => JSON.parse(body.toString('utf8'));

export function hooks(
  app: FastifyInstance,
  secrets: HookSecrets,
  ingest: Ingest,
  syncApplications: SyncApplications,
): void {
  void app.register(async (scope) => {
    scope.addContentTypeParser('application/json', { parseAs: 'buffer' }, (_request, body, done) =>
      done(null, body),
    );

    const reject = (reply: FastifyReply, status: number, message: string, code: string) =>
      reply.code(status).type('application/json').send(errors(message, code));

    scope.post<{ Params: { source: string }; Body: Buffer }>(
      `${HOOKS_PATH}/:source`,
      async (request, reply) => {
        const source = request.params.source;
        if (!['alertmanager', 'bridge', 'forgejo'].includes(source)) {
          return reject(reply, 404, `unknown hook ${source}`, 'NOT_FOUND');
        }

        const secret = secrets[source as keyof HookSecrets];
        if (!secret) {
          return reject(reply, 503, `the ${source} hook is not configured`, 'UNAVAILABLE');
        }

        const body = Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0);
        const authorized =
          source === 'forgejo' ? signed(request, body, secret) : bearer(request, secret);
        if (!authorized) {
          return reject(reply, 401, `unauthorized: bad ${source} credentials`, 'UNAUTHENTICATED');
        }

        let payload: unknown;
        try {
          payload = parse(body);
        } catch {
          return reject(reply, 400, 'body is not json', 'BAD_REQUEST');
        }

        let events: IncomingEvent[] = [];
        if (source === 'alertmanager') {
          events = alertmanagerEvents(payload);
        } else if (source === 'forgejo') {
          const kind = request.headers['x-forgejo-event'] ?? request.headers['x-gitea-event'];
          events =
            kind === 'push'
              ? pushEvents(payload)
              : kind === 'pull_request'
                ? pullRequestEvents(payload)
                : [];
        } else if (isApplicationList(payload)) {
          try {
            return reply.code(200).send(await syncApplications(payload.applications));
          } catch (error) {
            return reject(reply, 400, (error as Error).message, 'BAD_REQUEST');
          }
        } else {
          const live = liveEvent(payload);
          if (!live) {
            return reject(reply, 400, 'expected {app, heads: [{repository, sha}]}', 'BAD_REQUEST');
          }
          events = [live];
        }

        const accepted = await ingest(events);
        return reply.code(202).send({ received: events.length, accepted });
      },
    );
  });
}
