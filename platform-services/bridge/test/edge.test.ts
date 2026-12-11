import assert from 'node:assert/strict';
import { test } from 'node:test';
import { READ, stack } from './stack.ts';

const SCOPE = `${READ} gateway:route:read gateway:certificate:read`;

test('hosts show their gateways, certificates, dns and routes', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        gatewayHosts {
          hostname
          gateways { gateway listener addresses certificate { name notAfter ready } }
          dns { provider proxied target addresses expected status }
          routes {
            name namespace gateways paths backends accepted message
            policies { name target kinds }
            traffic { requestsPerSecond errorsPerSecond p95Ms }
            fluxApp { name }
          }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const [grafana, graph, home, apex] = body.data.gatewayHosts;
    assert.deepEqual(
      body.data.gatewayHosts.map((host: any) => host.hostname),
      ['grafana.ortzi.cloud', 'graph.ortzi.cloud', 'home.internal', 'ortzi.cloud'],
    );

    // a gateway it no longer names doesn't count, and a wildcard record reaching the gateway matches
    assert.equal(grafana.routes[0].accepted, true);
    assert.equal(grafana.routes[0].message, null);
    assert.deepEqual(grafana.dns, {
      provider: null,
      proxied: null,
      target: 'ortzi.cloud',
      addresses: ['100.64.0.1'],
      expected: ['100.64.0.1'],
      status: 'MATCH',
    });

    assert.deepEqual(graph.gateways, [
      {
        gateway: 'internal-gateway',
        listener: 'wildcard-ortzi-https',
        addresses: ['100.64.0.1'],
        certificate: { name: 'wildcard-ortzi-tls', notAfter: '2027-01-20T00:00:00Z', ready: true },
      },
    ]);
    assert.deepEqual(graph.dns, {
      provider: 'cloudflare',
      proxied: false,
      target: 'ortzi.cloud',
      addresses: ['100.64.0.1'],
      expected: ['100.64.0.1'],
      status: 'MATCH',
    });
    assert.deepEqual(graph.routes, [
      {
        name: 'graph',
        namespace: 'graph',
        gateways: ['internal-gateway'],
        paths: ['/v1/graphql*'],
        backends: ['router:80'],
        accepted: true,
        message: null,
        policies: [
          { name: 'graph-oidc', target: 'ROUTE', kinds: ['oidc', 'jwt'] },
          { name: 'tailscale-client-ip', target: 'GATEWAY', kinds: ['authorization'] },
        ],
        traffic: { requestsPerSecond: 4, errorsPerSecond: 0.5, p95Ms: null },
        fluxApp: { name: 'graph' },
      },
    ]);

    assert.equal(apex.gateways[0].listener, 'ortzi-https');
    assert.equal(apex.gateways[0].certificate.name, 'ortzi-tls');
    assert.equal(apex.routes[0].message, 'service console not found');
    assert.equal(apex.routes[0].paths[0], '/*');
    assert.equal(apex.routes[0].fluxApp, null);

    assert.deepEqual(home.gateways, [
      { gateway: 'lan-gateway', listener: null, addresses: ['10.43.188.111'], certificate: null },
    ]);
    assert.deepEqual(home.dns, {
      provider: 'unifi',
      proxied: null,
      target: '10.0.2.18,2402::d2',
      addresses: ['10.0.2.99'],
      expected: ['10.0.2.18', '2402::d2'],
      status: 'MISMATCH',
    });
    assert.deepEqual(home.routes[0].backends, ['Backend/assistant:8123']);
    assert.deepEqual(home.routes[0].paths, ['/login']);
  } finally {
    await s.close();
  }
});

test('certificates list soonest to expire first', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      '{ certManagerCertificates { name dnsNames issuer ready message notAfter renewalTime } }',
    );
    assert.equal(body.errors, undefined);
    assert.deepEqual(
      body.data.certManagerCertificates.map((cert: any) => [cert.name, cert.issuer, cert.ready]),
      [
        ['wildcard-ortzi-tls', 'letsencrypt-prod', true],
        ['ortzi-tls', 'letsencrypt-prod', true],
      ],
    );
  } finally {
    await s.close();
  }
});

test('hosts need the gateway scope', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(READ, '{ gatewayHosts { hostname } }');
    assert.match(body.errors[0].message, /gateway:route:read/);
  } finally {
    await s.close();
  }
});

test('the gateway proxy shows its frontends, backends and history', async () => {
  const s = await stack();
  try {
    const { body } = await s.post(
      SCOPE,
      `{
        gatewayProxy {
          up node version uptimeSeconds connections maxConnections
          frontends { name status sessions sessionLimit deniedLastDay }
          rejections { reason clientIp sni frontend count }
          backends { name status servers { name status check sessions } }
          connectionHistory { value }
          deniedHistory { value }
        }
      }`,
    );
    assert.equal(body.errors, undefined);

    const proxy = body.data.gatewayProxy;
    assert.equal(proxy.up, true);
    assert.equal(proxy.node, 'k8s-proxy-1');
    assert.equal(proxy.version, '3.2.25');
    assert.equal(proxy.uptimeSeconds, 3600);
    assert.equal(proxy.connections, 13);
    assert.equal(proxy.maxConnections, null);
    assert.deepEqual(proxy.frontends, [
      {
        name: 'external-https',
        status: 'UP',
        sessions: 11,
        sessionLimit: 4000,
        deniedLastDay: 324,
      },
      {
        name: 'external-ssh',
        status: 'UP',
        sessions: null,
        sessionLimit: null,
        deniedLastDay: 51,
      },
    ]);
    assert.deepEqual(proxy.backends, [
      {
        name: 'k8s-envoy-gateway-https',
        status: 'UP',
        servers: [
          { name: 'k8s-1', status: 'UP', check: null, sessions: 5 },
          { name: 'k8s-2', status: 'DOWN', check: 'L4CON', sessions: null },
        ],
      },
    ]);
    assert.deepEqual(proxy.rejections, [
      {
        reason: 'not_tls',
        clientIp: '203.0.113.7',
        sni: null,
        frontend: 'external-https',
        count: 12,
      },
      {
        reason: 'rate_limit',
        clientIp: '198.51.100.2',
        sni: null,
        frontend: 'external-ssh',
        count: 3,
      },
    ]);
    assert.deepEqual(proxy.connectionHistory, [{ value: 2 }, { value: 3 }]);
    assert.deepEqual(proxy.deniedHistory, [{ value: 2 }, { value: 3 }]);
  } finally {
    await s.close();
  }
});
