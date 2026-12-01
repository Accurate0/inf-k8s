import {
  type Attributes,
  context,
  propagation,
  SpanKind,
  SpanStatusCode,
  trace,
} from '@opentelemetry/api';
import { AsyncLocalStorage } from 'node:async_hooks';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  BasicTracerProvider,
  BatchSpanProcessor,
  SimpleSpanProcessor,
  type SpanExporter,
} from '@opentelemetry/sdk-trace-base';

export { SpanKind };

// context and propagation always run, so spans join the router's trace even without an exporter
export function startTracing(
  url: string | undefined,
  exporter?: SpanExporter,
): () => Promise<void> {
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  propagation.setGlobalPropagator(new W3CTraceContextPropagator());
  if (!url && !exporter) {
    return async () => {};
  }

  const provider = new BasicTracerProvider({
    resource: resourceFromAttributes({ 'service.name': 'bridge' }),
    spanProcessors: [
      exporter
        ? new SimpleSpanProcessor(exporter)
        : new BatchSpanProcessor(new OTLPTraceExporter({ url })),
    ],
  });
  trace.setGlobalTracerProvider(provider);
  return () => provider.shutdown();
}

export function traced<T>(
  name: string,
  attributes: Attributes,
  run: () => Promise<T> | T,
  kind: SpanKind = SpanKind.INTERNAL,
): Promise<T> {
  return trace.getTracer('bridge').startActiveSpan(name, { kind, attributes }, async (span) => {
    try {
      return await run();
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({ code: SpanStatusCode.ERROR, message: (error as Error).message });
      throw error;
    } finally {
      span.end();
    }
  });
}

export function failed(message: string): void {
  trace.getActiveSpan()?.setStatus({ code: SpanStatusCode.ERROR, message });
}

export function withParent<T>(headers: Record<string, unknown>, run: () => T): T {
  return context.with(propagation.extract(context.active(), headers), run);
}

export type TracedFetch = (
  input: string | URL,
  init?: RequestInit & { template?: string },
) => Promise<Response>;

interface Call {
  connection: string;
  start: number;
  end: number;
  failed: boolean;
  cached?: boolean;
}

export interface Connection {
  name: string;
  calls: number;
  // reads answered from bridge's own memory, without a request
  cached: number;
  startMs: number;
  durationMs: number;
  errors: number;
}

const calls = new AsyncLocalStorage<{ origin: number; calls: Call[] }>();

const ms = (value: number) => Math.round(value * 10) / 10;

// timing spans the real requests; a connection only read from memory starts at its first hit
export function connections(list: Call[]): Connection[] {
  const groups = new Map<
    string,
    { start?: number; end?: number; first: number; calls: number; cached: number; errors: number }
  >();
  for (const call of [...list].sort((a, b) => a.start - b.start)) {
    const group = groups.get(call.connection) ?? {
      first: call.start,
      calls: 0,
      cached: 0,
      errors: 0,
    };
    groups.set(call.connection, group);
    if (call.cached) {
      group.cached += 1;
      continue;
    }

    group.start = Math.min(group.start ?? call.start, call.start);
    group.end = Math.max(group.end ?? call.end, call.end);
    group.calls += 1;
    group.errors += Number(call.failed);
  }

  return [...groups].map(([name, group]) => ({
    name,
    calls: group.calls,
    cached: group.cached,
    startMs: ms(group.start ?? group.first),
    durationMs: ms(group.start === undefined ? 0 : group.end! - group.start),
    errors: group.errors,
  }));
}

export function collectCalls<T>(run: () => T): T {
  return calls.run({ origin: performance.now(), calls: [] }, run);
}

export function collected(): Connection[] {
  return connections(calls.getStore()?.calls ?? []);
}

function record(connection: string, started: number, failed: boolean) {
  const store = calls.getStore();
  store?.calls.push({
    connection,
    start: started - store.origin,
    end: performance.now() - store.origin,
    failed,
  });
}

export function recordCached(connection: string) {
  const store = calls.getStore();
  if (store) {
    const at = performance.now() - store.origin;
    store.calls.push({ connection, start: at, end: at, failed: false, cached: true });
  }
}

const REDACTED = '{redacted}';

function placeholder(segment: string): string {
  if (/^\d+$/.test(segment)) {
    return '{id}';
  }
  return segment.length >= 16 && /^[\w-]+$/.test(segment) ? REDACTED : segment;
}

// ids and opaque tokens in paths would make every span name unique
export function redactedPath(url: URL): string {
  const path = url.pathname.split('/').map(placeholder).join('/');
  return url.search ? `${path}?${REDACTED}` : path;
}

// every outbound call is a client span named `<method> <host><template>`, as home-gateway names them
export function tracedFetch(connection: string, fetcher: typeof fetch = fetch): TracedFetch {
  return (input, init) => {
    const { template: given, ...rest } = init ?? {};
    const url = new URL(String(input));
    const method = rest.method ?? 'GET';
    const template = given ?? redactedPath(url);
    return traced(
      `${method} ${url.host}${template}`,
      {
        'http.request.method': method,
        'server.address': url.hostname,
        'url.template': template,
        'url.full': `${url.origin}${redactedPath(url)}`,
      },
      async () => {
        const started = performance.now();
        let response;
        try {
          response = await fetcher(input, rest);
        } catch (error) {
          record(connection, started, true);
          throw error;
        }

        record(connection, started, response.status >= 400);
        trace.getActiveSpan()?.setAttribute('http.response.status_code', response.status);
        if (response.status >= 400) {
          failed(`${response.status}`);
        }
        return response;
      },
      SpanKind.CLIENT,
    );
  };
}
