import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READ, stack } from './stack.ts';

const SCOPE = `${READ} graph:schema:read`;

test('the supergraph lists subgraphs with their app, root fields, scopes and traffic', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        graphSupergraph {
          traffic { requestsPerSecond p95Ms }
          rateLimitedPerSecond buildFailures
          errors { code perSecond }
          fluxApp { name }
          subgraphs {
            name url fluxApp { name } types
            rootFields { operation field { name scopes } }
            scopes { name groups clients }
            traffic { requestsPerSecond errorsPerSecond p95Ms }
          }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const supergraph = body.data.graphSupergraph;
    assert.deepEqual(supergraph.traffic, { requestsPerSecond: 3, p95Ms: 120 });
    assert.equal(supergraph.rateLimitedPerSecond, 0);
    assert.equal(supergraph.buildFailures, 1);
    assert.deepEqual(supergraph.errors, [{ code: 'FORBIDDEN', perSecond: 0.2 }]);
    assert.deepEqual(supergraph.fluxApp, { name: 'graph' });

    const [bridge, waf] = supergraph.subgraphs;
    assert.deepEqual(bridge, {
      name: 'bridge',
      url: 'http://router.graph.svc.cluster.local/v1/graphql',
      fluxApp: { name: 'graph' },
      types: ['FluxApp'],
      rootFields: [
        { operation: 'Query', field: { name: 'fluxApps', scopes: ['flux:app:read'] } },
      ],
      scopes: [{ name: 'flux:app:read', groups: ['platform_admins'], clients: ['console', 'graph'] }],
      traffic: { requestsPerSecond: 2, errorsPerSecond: 0.01, p95Ms: 30 },
    });
    assert.equal(waf.fluxApp, null);
    assert.deepEqual(waf.types, ['FluxApp', 'WafDecision']);
    assert.deepEqual(
      waf.rootFields.map((root: any) => `${root.operation}.${root.field.name}`),
      ['Query.wafBlocks', 'Mutation.wafCreateBlock'],
    );
    assert.equal(waf.traffic, null);
  } finally {
    await s.close();
  }
});

test('types carry their owners, keys, fields and arguments, without inaccessible ones', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        graphSupergraph {
          types { name kind subgraphs fieldCount }
          query: type(name: "Query") {
            fields { name type description deprecationReason subgraphs arguments { name type defaultValue } }
          }
          app: type(name: "FluxApp") { keys fields { name subgraphs } }
          decision: type(name: "WafDecision") { values }
          missing: type(name: "Nope") { name }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const supergraph = body.data.graphSupergraph;
    assert.deepEqual(
      supergraph.types.map((type: any) => [type.name, type.kind, type.subgraphs, type.fieldCount]),
      [
        ['Query', 'OBJECT', ['bridge', 'waf'], 2],
        ['Mutation', 'OBJECT', ['waf'], 1],
        ['FluxApp', 'OBJECT', ['bridge', 'waf'], 3],
        ['WafDecision', 'ENUM', ['waf'], 2],
      ],
    );
    assert.deepEqual(supergraph.query.fields, [
      {
        name: 'fluxApps',
        type: '[FluxApp!]',
        description: 'Every app.',
        deprecationReason: null,
        subgraphs: ['bridge'],
        arguments: [{ name: 'limit', type: 'Int', defaultValue: '5' }],
      },
      {
        name: 'wafBlocks',
        type: '[String!]',
        description: null,
        deprecationReason: 'use wafIp',
        subgraphs: ['waf'],
        arguments: [],
      },
    ]);
    assert.deepEqual(supergraph.app, {
      keys: ['name'],
      fields: [
        { name: 'name', subgraphs: ['bridge', 'waf'] },
        { name: 'ready', subgraphs: ['bridge'] },
        { name: 'blocked', subgraphs: ['waf'] },
      ],
    });
    assert.deepEqual(supergraph.decision.values, ['BLOCK', 'ALLOW']);
    assert.equal(supergraph.missing, null);
  } finally {
    await s.close();
  }
});

test('operations join persisted documents with names the router saw', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        graphSupergraph {
          operations { id name kind rootFields persisted traffic { requestsPerSecond p95Ms } }
          scopes { name subgraph fields }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    assert.deepEqual(body.data.graphSupergraph.operations, [
      {
        id: 'abc123',
        name: 'AppsQuery',
        kind: 'query',
        rootFields: ['fluxApps'],
        persisted: true,
        traffic: { requestsPerSecond: 0.5, p95Ms: 50 },
      },
      {
        id: null,
        name: 'LogsTabQuery',
        kind: null,
        rootFields: [],
        persisted: false,
        traffic: { requestsPerSecond: 0.1, p95Ms: 200 },
      },
    ]);
    assert.deepEqual(
      body.data.graphSupergraph.scopes.map((scope: any) => [scope.name, scope.subgraph]),
      [
        ['flux:app:read', 'bridge'],
        ['waf:block:write', 'waf'],
      ],
    );
  } finally {
    await s.close();
  }
});

test('changes diff each commit of the supergraph against the one before', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        graphSupergraph {
          changes(limit: 2) { commit { sha title } added removed changed }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    assert.deepEqual(body.data.graphSupergraph.changes, [
      {
        commit: { sha: 'c2c2c2c', title: 'graph: waf blocks' },
        added: [
          'FluxApp.blocked',
          'Mutation',
          'Mutation.wafCreateBlock',
          'WafDecision',
          'WafDecision.ALLOW',
          'WafDecision.BLOCK',
        ],
        removed: [],
        changed: ['Query.fluxApps'],
      },
    ]);
  } finally {
    await s.close();
  }
});

test('the supergraph needs its own scope', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(READ, '{ graphSupergraph { types { name } } }');
    assert.match(body.errors[0].message, /graph:schema:read/);
  } finally {
    await s.close();
  }
});
