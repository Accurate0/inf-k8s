import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { buildSchema, parse as parseGraphql } from 'graphql';
import {
  compose,
  mergeDocuments,
  routerConfig,
  unprefixedRootFields,
  unprefixedTypes,
  validateDocuments,
} from './compose.ts';
import { sha256Hex } from '../../core/sha256.ts';
import { resolveSubgraphs, validateResources } from '../../render/render.ts';
import {
  platform,
  subgraphApp,
  routerApp,
  readValues,
  render,
  target,
  releaseValues,
} from '../../render/test-fixtures.ts';

const PASSPORT = { export: 'api', seedEnv: 'GRAPH_PASSPORT_SEED', ttlSeconds: 60 };
const KANIDM = { kind: 'kanidm', base: 'https://idm.anurag.sh/oauth2/openid' };

test('router config adds websocket paths for subgraphs with subscriptions', () => {
  const config = parse(
    routerConfig(
      resolveSubgraphs([
        subgraphApp('spotify'),
        subgraphApp('home-gateway', { websocket: '/v1/graphql/ws' }),
      ]),
      'http:\n  port: 4000\nsubscriptions:\n  enabled: true\n',
      [],
    ),
  );

  assert.deepEqual(config, {
    http: { port: 4000 },
    subscriptions: {
      enabled: true,
      websocket: { subgraphs: { 'home-gateway': { path: '/v1/graphql/ws' } } },
    },
  });

  const renamed = parse(
    routerConfig(
      resolveSubgraphs([
        subgraphApp('home-gateway', { name: 'home', websocket: '/v1/graphql/ws' }),
      ]),
      '{}',
      [],
    ),
  );
  assert.deepEqual(renamed.subscriptions, {
    enabled: true,
    websocket: { subgraphs: { home: { path: '/v1/graphql/ws' } } },
  });
});

test('router config gates subgraphs that declare auth', () => {
  const config = parse(
    routerConfig(
      resolveSubgraphs([
        subgraphApp('spotify', {
          auth: { clients: ['spotify', 'graph'], groups: ['spotify_users'] },
        }),
        subgraphApp('home-gateway', {
          name: 'home',
          auth: { clients: ['home-gateway', 'graph'], groups: ['home_gateway_readers'] },
        }),
        subgraphApp('maccas-api', { name: 'maccas' }),
      ]),
      '{}',
      [],
      false,
      { externalIssuers: [], passport: PASSPORT },
    ),
  );

  const issuers = ['graph', 'home-gateway', 'spotify'].map(
    (client) => `https://idm.anurag.sh/oauth2/openid/${client}`,
  );
  assert.deepEqual(config.jwt, {
    enabled: true,
    require_authentication: false,
    jwks_providers: issuers.map((issuer) => ({
      source: 'remote',
      url: `${issuer}/public_key.jwk`,
      refresh_on_unknown_kid: '30s',
    })),
    issuers,
  });
  assert.deepEqual(config.plugins, {
    me: { enabled: true, config: { subgraph: 'me' } },
    access: {
      enabled: true,
      config: {
        passport: { seed_env: 'GRAPH_PASSPORT_SEED', ttl_secs: 60 },
        issuers: { kanidm: KANIDM },
        subgraphs: {
          spotify: { kanidm: { clients: ['spotify', 'graph'], groups: ['spotify_users'] } },
          home: {
            kanidm: { clients: ['home-gateway', 'graph'], groups: ['home_gateway_readers'] },
          },
        },
      },
    },
  });

  assert.throws(
    () =>
      routerConfig(
        resolveSubgraphs([
          subgraphApp('spotify', { auth: { clients: ['spotify'], groups: ['spotify_users'] } }),
        ]),
        '{}',
        [],
      ),
    /gated subgraphs need the supergraph passport/,
  );

  const open = parse(routerConfig(resolveSubgraphs([subgraphApp('spotify')]), '{}', []));
  assert.equal(open.jwt, undefined);
  assert.equal(open.plugins, undefined);

  assert.throws(
    () =>
      resolveSubgraphs([subgraphApp('spotify', { auth: { clients: ['spotify'], groups: [] } })]),
    /spotify: resources.spotify: auth needs groups or scopes/,
  );
});

test('router config trusts external issuers only where a subgraph admits them', () => {
  const forgejo = {
    name: 'forgejo',
    issuer: 'https://git.anurag.sh/api/actions',
    jwks: 'https://git.anurag.sh/api/actions/.well-known/keys',
    audience: 'graph.ortzi.cloud',
  };
  const github = { ...forgejo, name: 'github', issuer: 'https://token.actions.example' };
  const patterns = [{ issuer: 'forgejo', claims: { repository: '*' } }];
  const config = parse(
    routerConfig(
      resolveSubgraphs([
        subgraphApp('registry', {
          auth: { clients: ['graph'], groups: ['registry_users'], external: patterns },
        }),
        subgraphApp('spotify', { auth: { clients: ['spotify'], groups: ['spotify_users'] } }),
      ]),
      '{}',
      [],
      false,
      { externalIssuers: [forgejo, github], passport: PASSPORT },
    ),
  );

  const kanidm = (client: string) => `https://idm.anurag.sh/oauth2/openid/${client}`;
  assert.deepEqual(config.jwt.issuers, [kanidm('graph'), kanidm('spotify'), forgejo.issuer]);
  assert.deepEqual(config.jwt.audiences, ['graph', 'spotify', 'graph.ortzi.cloud']);
  assert.deepEqual(config.jwt.jwks_providers.at(-1), {
    source: 'remote',
    url: forgejo.jwks,
    refresh_on_unknown_kid: '30s',
  });
  assert.deepEqual(config.plugins.access.config, {
    passport: { seed_env: 'GRAPH_PASSPORT_SEED', ttl_secs: 60 },
    issuers: { kanidm: KANIDM, forgejo: { kind: 'external', issuer: forgejo.issuer } },
    subgraphs: {
      registry: {
        kanidm: { clients: ['graph'], groups: ['registry_users'] },
        forgejo: [{ repository: '*' }],
      },
      spotify: { kanidm: { clients: ['spotify'], groups: ['spotify_users'] } },
    },
  });
});

test('every root field of a subgraph starts with its prefix', () => {
  const sdl = (s: string) => parseGraphql(s);

  assert.deepEqual(
    unprefixedRootFields(
      sdl(
        'type Query { homeEntities: Int homeassistant: Int entities: Int _entities: Int _service: Int } type Mutation { homeLight: Int } type Subscription { events: Int } type Other { x: Int }',
      ),
      'home',
    ),
    ['Query.homeassistant', 'Query.entities', 'Subscription.events'],
  );
  assert.deepEqual(
    unprefixedRootFields(
      sdl('schema { query: Root } type Root { stats: Int } extend type Root { spotifyStats: Int }'),
      'spotify',
    ),
    ['Root.stats'],
  );
  assert.deepEqual(
    unprefixedRootFields(
      sdl('type Query { featureFlags: Int featureFlag: Int flags: Int featureFlagsSegments: Int }'),
      'featureFlags',
      ['featureFlags', 'featureFlag'],
    ),
    ['Query.flags'],
  );
});

test('every type of a subgraph starts with its prefix unless it references another subgraph entity', () => {
  const sdl = parseGraphql(`
    extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])
    scalar DateTime
    type Query { homeEntities: [HomeEntity!]! }
    interface HomeEntity { id: ID! }
    type HomeLight implements HomeEntity { id: ID! artist: SpotifyArtist }
    type Light { id: ID! }
    type Homely { id: ID! }
    enum Mode { A }
    input HomeInput { a: Int }
    union HomeUpdate = HomeLight
    type SpotifyArtist @key(fields: "name", resolvable: false) { name: String! }
    type SpotifyPlay { name: String! }
    type _Service { sdl: String }
  `);

  assert.deepEqual(unprefixedTypes(sdl, 'home', ['spotify']), [
    'Homely',
    'Light',
    'Mode',
    'SpotifyPlay',
  ]);
  assert.deepEqual(
    unprefixedTypes(
      parseGraphql('type Artist @key(fields: "name") { name: String! }'),
      'spotify',
      [],
    ),
    ['Artist'],
  );
});

test('composition rejects unprefixed root fields', () => {
  const subgraphs = resolveSubgraphs([subgraphApp('spotify')]);
  assert.throws(
    () =>
      compose(
        subgraphs,
        { spotify: 'type Query { spotifyStats: Stats accounts: Int } type Stats { a: Int }' },
        '{}',
      ),
    /spotify: root fields must start with spotify: Query\.accounts\n {2}spotify: types must start with Spotify, or another subgraph's prefix for an entity it references: Stats/,
  );
});

test('composes subgraphs into a supergraph routed in cluster', () => {
  const link =
    'extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])';
  const subgraphs = resolveSubgraphs([subgraphApp('spotify'), subgraphApp('home')]);
  const composed = compose(
    subgraphs,
    {
      spotify: `${link}\ntype Query { spotifyArtist(name: String!): SpotifyArtist }\ntype SpotifyArtist @key(fields: "name") { name: String! plays: Int! }`,
      home: `${link}\ntype Query { homePlayer: HomePlayer }\ntype HomePlayer { artist: SpotifyArtist }\ntype SpotifyArtist @key(fields: "name", resolvable: false) { name: String! }`,
    },
    '{}',
  );

  assert.match(composed.supergraph, /url: "http:\/\/api\.spotify\.svc\.cluster\.local\/graphql"/);
  assert.match(composed.schema, /type SpotifyArtist \{\s+name: String!\s+plays: Int!/);
  assert.match(composed.schema, /homePlayer: HomePlayer/);
  assert.throws(
    () =>
      compose(
        subgraphs,
        {
          spotify: `${link}\ntype Query { spotifyA: SpotifyShared }\ntype SpotifyShared @key(fields: "a") { a: Int }`,
          home: `${link}\ntype Query { homeA: SpotifyShared }\ntype SpotifyShared @key(fields: "a", resolvable: false) { a: String }`,
        },
        '{}',
      ),
    /supergraph composition failed/,
  );
});

test('the node plugin serves node for every Node type keyed by id, and only when there is one', () => {
  const link =
    'extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key", "@shareable"])';
  const spotify = `${link}
    type Query { spotifyArtists(first: Int): SpotifyArtistConnection! }
    interface Node { id: ID! }
    type PageInfo @shareable { hasNextPage: Boolean! }
    type SpotifyArtistConnection @shareable { pageInfo: PageInfo! edges: [SpotifyArtist!]! }
    type SpotifyArtist implements Node @key(fields: "id") @key(fields: "name") { id: ID! name: String! }`;
  const subgraphs = resolveSubgraphs([subgraphApp('spotify')]);
  const composed = compose(subgraphs, { spotify }, '{}');

  assert.match(
    composed.node!,
    /type SpotifyArtist implements Node @key\(fields: "id", resolvable: false\)/,
  );
  assert.match(composed.schema, /node\(id: ID!\): Node/);
  assert.match(
    composed.supergraph,
    /NODE @join__graph\(name: "node", url: "http:\/\/node-plugin\.invalid\/graphql"\)/,
  );
  assert.deepEqual(parse(composed.router).plugins, {
    node: { enabled: true, config: { subgraph: 'node', types: ['SpotifyArtist'] } },
  });

  assert.throws(
    () =>
      compose(
        subgraphs,
        {
          spotify: spotify.replace(
            '@key(fields: "id") @key(fields: "name")',
            '@key(fields: "name")',
          ),
        },
        '{}',
      ),
    /spotify: SpotifyArtist implements Node without @key\(fields: "id"\)/,
  );
  assert.throws(
    () =>
      validateResources({ platform, apps: [routerApp, subgraphApp('spotify', { name: 'node' })] }),
    /subgraph name node is reserved/,
  );
});

test('persisted documents merge sorted, and the same id must mean the same document', () => {
  assert.equal(
    mergeDocuments({
      spotify: '{"b": "{ b }", "a": "{ a }"}',
      home: '{"a": "{ a }"}',
    }),
    '{\n  "a": "{ a }",\n  "b": "{ b }"\n}\n',
  );

  assert.throws(
    () => mergeDocuments({ spotify: '{"a": "{ a }"}', home: '{"a": "{ b }"}' }),
    /persisted document a differs between spotify and home/,
  );
  assert.throws(() => mergeDocuments({ spotify: '["{ a }"]' }), /JSON object of id to document/);
});

test('sha256 matches known digests', () => {
  assert.equal(sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(
    sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
  );
  assert.equal(sha256Hex('a'.repeat(1000)).length, 64);
});

test('the public schema declares @defer only when the router enables it', () => {
  const link =
    'extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])';
  const subgraphs = resolveSubgraphs([subgraphApp('spotify')]);
  const sdls = { spotify: `${link}\ntype Query { spotifyName: String! spotifyCount: Int! }` };
  const deferred = 'query Deferred { spotifyName ... @defer { spotifyCount } }';
  const manifests = { spotify: JSON.stringify({ [sha256Hex(deferred)]: deferred }) };

  const storage =
    'supergraph:\n  source: storage\n  storage_id: supergraph\n  location: supergraph.graphql\n';

  const on = compose(subgraphs, sdls, `${storage}defer:\n  enabled: true\n`, manifests);
  assert.match(on.schema, /directive @defer\(if: Boolean! = true, label: String\)/);

  const off = compose(subgraphs, sdls, '{}');
  assert.doesNotMatch(off.schema, /@defer/);
  assert.throws(() => compose(subgraphs, sdls, storage, manifests), /Unknown directive "@defer"/);
});

test('persisted documents must hash to their id and validate against the public schema', () => {
  const schema = 'type Query { spotifyName: String! spotifyCount: Int! }';
  const valid = 'query Name { spotifyName }';
  const removed = 'query Count { spotifyGone }';
  const manifest = (documents: string[]) =>
    JSON.stringify(Object.fromEntries(documents.map((text) => [sha256Hex(text), text])));

  validateDocuments(schema, { spotify: manifest([valid]) });

  assert.throws(
    () => validateDocuments(schema, { spotify: manifest([valid, removed]) }),
    new RegExp(
      `spotify: persisted document Count \\(${sha256Hex(removed)}\\): Cannot query field "spotifyGone"`,
    ),
  );
  assert.throws(
    () => validateDocuments(schema, { spotify: JSON.stringify({ abc: valid }) }),
    /spotify: persisted document Name \(abc\): id is not the sha256 of its text/,
  );
  assert.throws(
    () => validateDocuments(schema, { spotify: JSON.stringify({ abc: '{ broken' }) }),
    /spotify: persisted document abc: Syntax Error/,
  );
});

test('router config loads persisted documents beside the supergraph', () => {
  const base =
    'supergraph:\n  source: storage\n  storage_id: supergraph\n  location: supergraph.graphql\n  poll_interval: 30s\n';
  const config = parse(routerConfig([], base, [], true));

  assert.deepEqual(config.persisted_documents, {
    enabled: true,
    require_id: true,
    storage: {
      type: 'storage',
      storage_id: 'supergraph',
      location: 'persisted-documents.json',
      poll_interval: '30s',
    },
  });
  assert.equal(parse(routerConfig([], base, [])).persisted_documents, undefined);
  assert.throws(
    () => routerConfig([], 'supergraph:\n  source: file\n  path: x\n', [], true),
    /must load from storage/,
  );
});

const scopedRegistry = (scopes: unknown[]) =>
  subgraphApp('registry', { auth: { clients: ['graph', 'registry'], scopes } });

const REGISTRY_SCOPES = [
  {
    name: 'registry:package:read',
    description: 'list packages',
    grantedBy: [{ groups: ['registry_users'] }],
  },
  {
    name: 'registry:token:create',
    description: 'mint publish tokens',
    grantedBy: [
      { groups: ['registry_admins'] },
      { external: { issuer: 'forgejo', claims: { repository: 'anurag/*' } } },
    ],
  },
];

const REGISTRY_SDL = `extend schema @link(url: "https://specs.apollo.dev/federation/v2.5", import: ["@requiresScopes"])
type Query {
  registryPackages: [String!]! @requiresScopes(scopes: [["registry:package:read"]])
  registryTokens: [String!]! @requiresScopes(scopes: [["registry:token:create"]])
}`;

test('fields require declared scopes, enforced at the router as policies', () => {
  const subgraphs = resolveSubgraphs([scopedRegistry(REGISTRY_SCOPES)]);
  const composed = compose(
    subgraphs,
    { registry: REGISTRY_SDL },
    '{}',
    {},
    {
      externalIssuers: [],
      passport: PASSPORT,
    },
  );

  assert.match(
    composed.supergraph,
    /registryTokens: \[String!\] @join__field\(graph: REGISTRY\) @policy\(policies: \[\["registry:token:create"\]\]\)/,
  );
  assert.doesNotMatch(composed.supergraph, /@requiresScopes\(scopes: \[\["/);
  assert.match(
    composed.supergraph,
    /@link\(url: "https:\/\/specs\.apollo\.dev\/policy\/v0\.1", for: SECURITY\)/,
  );
  assert.match(composed.supergraph, /directive @policy\(policies: \[\[policy__Policy!\]!\]!\)/);
  parseGraphql(composed.supergraph);
  buildSchema(composed.schema);

  assert.match(composed.schema, /me: Me\n/);
  assert.match(composed.me!, /scopes: \[String!\]!/);
  assert.match(
    composed.supergraph,
    /ME @join__graph\(name: "me", url: "http:\/\/me-plugin\.invalid\/graphql"\)/,
  );

  assert.deepEqual(JSON.parse(composed.scopes!), {
    scopes: [
      {
        name: 'registry:package:read',
        description: 'list packages',
        subgraph: 'registry',
        groups: ['registry_users'],
        clients: ['graph', 'registry'],
        fields: ['Query.registryPackages'],
      },
      {
        name: 'registry:token:create',
        description: 'mint publish tokens',
        subgraph: 'registry',
        groups: ['registry_admins'],
        clients: ['graph', 'registry'],
        external: [{ issuer: 'forgejo', claims: { repository: 'anurag/*' } }],
        fields: ['Query.registryTokens'],
      },
    ],
  });

  const config = parse(
    routerConfig(subgraphs, '{}', [], false, {
      externalIssuers: [
        {
          name: 'forgejo',
          issuer: 'https://git.example/api/actions',
          jwks: 'https://git.example/keys',
          audience: 'graph.example',
        },
      ],
      passport: PASSPORT,
    }),
  );
  // forgejo holds one of the registry's scopes, so the registry gate lists it without patterns
  assert.deepEqual(config.plugins.access.config.subgraphs.registry, {
    scopes: ['registry:package:read', 'registry:token:create'],
    kanidm: { clients: ['graph', 'registry'] },
    forgejo: [],
  });
  assert.deepEqual(config.plugins.access.config.scopes, {
    'registry:token:create': { forgejo: [{ repository: 'anurag/*' }] },
  });
  assert.ok(config.jwt.issuers.includes('https://git.example/api/actions'));
});

test('a field cannot require a scope its subgraph does not declare', () => {
  const subgraphs = resolveSubgraphs([scopedRegistry(REGISTRY_SCOPES.slice(0, 1))]);
  assert.throws(
    () => compose(subgraphs, { registry: REGISTRY_SDL }, '{}'),
    /registry: Query\.registryTokens require registry:token:create, which its auth.scopes does not declare/,
  );
});

test('supergraphs without scopes are left as composed', () => {
  const subgraphs = resolveSubgraphs([subgraphApp('spotify')]);
  const composed = compose(subgraphs, { spotify: 'type Query { spotifyName: String }' }, '{}');
  assert.doesNotMatch(composed.supergraph, /policy/);
  assert.equal(composed.scopes, undefined);
});

test('a subgraph fronting several systems uses any of its prefixes', () => {
  const bridge = subgraphApp('bridge', {
    prefixes: ['forgejo', 'flux'],
    auth: {
      clients: ['graph'],
      scopes: [
        {
          name: 'forgejo:run:read',
          description: 'runs',
          grantedBy: [{ groups: ['platform_admins'] }],
        },
        {
          name: 'flux:app:read',
          description: 'apps',
          grantedBy: [{ groups: ['platform_admins'] }],
        },
      ],
    },
  });
  const subgraphs = resolveSubgraphs([bridge]);
  assert.deepEqual(subgraphs[0]!.prefixes, ['forgejo', 'flux']);

  const link =
    'extend schema @link(url: "https://specs.apollo.dev/federation/v2.5", import: ["@requiresScopes"])';
  const composed = compose(
    subgraphs,
    {
      bridge: `${link}
        type Query {
          forgejoRun(id: ID!): ForgejoRun @requiresScopes(scopes: [["forgejo:run:read"]])
          fluxApp(name: String!): FluxApp @requiresScopes(scopes: [["flux:app:read"]])
        }
        type ForgejoRun { id: ID! }
        type FluxApp { name: String! }`,
    },
    '{}',
    {},
    { externalIssuers: [], passport: PASSPORT },
  );
  assert.match(composed.schema, /forgejoRun\(id: ID!\): ForgejoRun/);
  assert.deepEqual(
    JSON.parse(composed.scopes!).scopes.map((s: { name: string }) => s.name),
    ['flux:app:read', 'forgejo:run:read'],
  );

  assert.throws(
    () =>
      compose(
        subgraphs,
        { bridge: 'type Query { bridgeThing: String kubeX: KubeX } type KubeX { a: Int }' },
        '{}',
      ),
    /bridge: root fields must start with forgejo or flux: Query\.bridgeThing, Query\.kubeX\n {2}bridge: types must start with Forgejo or Flux/,
  );
});

test('query fields are nullable so one failing subgraph only nulls its own fields', () => {
  const subgraphs = resolveSubgraphs([subgraphApp('spotify')]);
  const composed = compose(
    subgraphs,
    {
      spotify: `type Query { spotifyNames: [String!]! spotifyCount: Int! spotifyMaybe: String }
        type Mutation { spotifyLink: Boolean! }
        type SpotifyArtist { plays: Int! }
        extend type Query { spotifyArtist: SpotifyArtist! }`,
    },
    '{}',
  );

  for (const sdl of [composed.schema, composed.supergraph]) {
    assert.match(sdl, /spotifyNames: \[String!\][^!]/);
    assert.match(sdl, /spotifyCount: Int[^!]/);
    assert.match(sdl, /spotifyArtist: SpotifyArtist[^!]/);
    assert.match(sdl, /spotifyLink: Boolean!/);
    assert.match(sdl, /plays: Int!/);
  }
});

test('the router lets subgraph apps in to fetch its passport keys', () => {
  const spotify = subgraphApp('spotify');
  const rendered = render(routerApp, target, [routerApp, spotify]);
  assert.deepEqual(releaseValues(rendered, 'k8s-network').ingress, ['spotify']);

  const other = { name: 'other', network: { ingress: [] } };
  const unrelated = render(other, target, [routerApp, spotify, other]);
  assert.deepEqual(releaseValues(unrelated, 'k8s-network').ingress, []);
});

test('the passport export must be one of the router app exports', () => {
  const world = (apps: (typeof routerApp)[]) => ({ platform, apps, readValues });
  validateResources(world([routerApp]));
  const misnamed = {
    ...routerApp,
    resources: [{ ...routerApp.resources![0]!, passport: { ...PASSPORT, export: 'nope' } }],
  } as typeof routerApp;
  assert.throws(
    () => validateResources(world([misnamed])),
    /resources.graph: passport.export: graph has no export named nope/,
  );
});
