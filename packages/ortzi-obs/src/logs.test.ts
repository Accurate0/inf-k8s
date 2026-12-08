import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildQuery, message, nanos, parse, rfc3339, source, windowed } from './logs.ts';

test('builds filters from flags', () => {
  assert.equal(buildQuery({ ns: 'waf-manager' }), 'kubernetes.pod_namespace:="waf-manager"');
  assert.equal(
    buildQuery({ ns: 'waf-manager', app: 'api', pod: 'api-7f' }),
    'kubernetes.pod_namespace:="waf-manager" "kubernetes.pod_labels.app.kubernetes.io/name":="api" kubernetes.pod_name:"api-7f"*',
  );
});

test('grep searches the message, or the fields of lines without one', () => {
  const query = buildQuery({ ns: 'a', grep: 'say "hi".' });
  assert.ok(query.startsWith('kubernetes.pod_namespace:="a" | pack_json as packed | '));
  assert.ok(
    query.includes(
      String.raw`filter (!_msg:"missing _msg field" _msg:~"say \"hi\"\\.") or (_msg:"missing _msg field" packed:~"say \"hi\"\\.")`,
    ),
  );
  assert.ok(query.endsWith('| delete packed'));
});

test('explicit query wins and empty is rejected', () => {
  assert.throws(() => buildQuery({}));
  assert.equal(buildQuery({ query: 'level:=error', ns: 'ignored' }), 'level:=error');
});

test('windows queries newest or oldest first', () => {
  assert.equal(windowed('x', 5, 'backward'), 'x | sort by (_time desc) | limit 5');
  assert.equal(windowed('x', 5, 'forward'), 'x | sort by (_time) | limit 5');
});

test('lines parse oldest first with their stream labels', () => {
  const stream =
    '{kubernetes.container_name="router",kubernetes.pod_name="router-1",kubernetes.pod_namespace="graph"}';
  const entries = parse(
    [
      JSON.stringify({ _time: '2025-11-03T08:00:00.3Z', _stream: stream, _msg: 'c' }),
      JSON.stringify({ _time: '2025-11-03T08:00:00.1Z', _stream: stream, _msg: 'a' }),
      '',
    ].join('\n'),
  );

  assert.deepEqual(
    entries.map((e) => e.line),
    ['a', 'c'],
  );
  assert.deepEqual(entries[0].labels, { container: 'router', pod: 'router-1', namespace: 'graph' });
});

test('keeps nanosecond precision both ways', () => {
  assert.equal(nanos('2025-11-03T08:00:00.123456789Z'), 1762156800123456789n);
  assert.equal(nanos('2025-11-03T08:00:00Z'), 1762156800000000000n);
  assert.equal(rfc3339(1762156800123456789n), '2025-11-03T08:00:00.123456789Z');
  assert.equal(rfc3339(1762156800000000001n), '2025-11-03T08:00:00.000000001Z');
});

test('lines without a message show their fields', () => {
  assert.equal(
    message({
      _msg: 'missing _msg field; see https://docs.victoriametrics.com/victorialogs/keyconcepts/#message-field',
      'kubernetes.pod_name': 'p',
      output_stream: 'stdout',
      level: 'INFO',
    }),
    '{"level":"INFO"}',
  );
  assert.equal(message({ _msg: 'hello' }), 'hello');
});

test('labels the source', () => {
  assert.equal(source({ namespace: 'a', pod: 'p' }), 'a/p');
  assert.equal(source({ namespace: 'a' }), 'a');
  assert.equal(source({ job: 'j' }), 'j');
  assert.equal(source({}), '-');
});
