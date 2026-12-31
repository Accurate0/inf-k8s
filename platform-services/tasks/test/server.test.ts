import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { parse, subscribe } from 'graphql';
import { Authenticator } from '../src/auth.ts';
import { resolvers } from '../src/resolvers.ts';
import { executableSchema } from '../src/schema.ts';
import { server } from '../src/server.ts';
import { fetcher, JWKS, keypair, passport } from './helpers.ts';
import { fresh, skip } from './setup.ts';

const READ = 'tasks:task:read';
const WRITE = 'tasks:task:write';
const router = keypair('router-1');

let env: Awaited<ReturnType<typeof fresh>>;
let app: ReturnType<typeof server>;
let schema: ReturnType<typeof executableSchema>;

before(async () => {
  if (skip) {
    return;
  }
  env = await fresh();
  schema = executableSchema(resolvers(env.store, env.bus, env.pages));
  const auth = new Authenticator(
    { audience: 'tasks', jwks: JWKS },
    fetcher({ '/.well-known/passport.jwks': { keys: [router.jwk] } }),
  );
  app = server(schema, auth);
});

beforeEach(async () => {
  if (!skip) {
    await env.reset();
  }
});

after(async () => {
  if (!skip) {
    await app.close();
    await env.close();
  }
});

const graphql = async (
  query: string,
  variables: Record<string, unknown> = {},
  scopes = [READ, WRITE],
) => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/graphql',
    headers: { 'x-graph-passport': router.token(passport(scopes)) },
    payload: { query, variables },
  });
  return { status: response.statusCode, body: response.json() };
};

const CREATE = `mutation ($input: TasksCreateTaskInput!) {
  tasksCreateTask(input: $input) { id ref status blocked assignees { kind name assignedBy } }
}`;

test('requests need the router passport', { skip }, async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/graphql',
    payload: { query: '{ tasksBoards { key } }' },
  });
  assert.equal(response.statusCode, 401);
});

test('reads and writes need their scopes', { skip }, async () => {
  const read = await graphql('{ tasksBoards { key } }', {}, []);
  assert.equal(read.body.errors[0].extensions.code, 'FORBIDDEN');

  const write = await graphql(CREATE, { input: { board: 'k8s', title: 'x' } }, [READ]);
  assert.equal(write.body.errors[0].extensions.code, 'FORBIDDEN');
});

test('an agent creates, assigns, links and finds its task', { skip }, async () => {
  const created = await graphql(CREATE, {
    input: {
      board: 'k8s',
      title: 'rotate the garage key',
      priority: 'HIGH',
      labels: ['garage'],
      assignees: [{ kind: 'USER', name: 'anurag' }],
      agent: 'claude-code',
    },
  });
  assert.equal(created.status, 200);
  assert.deepEqual(created.body.data.tasksCreateTask, {
    id: created.body.data.tasksCreateTask.id,
    ref: 'k8s-1',
    status: 'TODO',
    blocked: false,
    assignees: [{ kind: 'USER', name: 'anurag', assignedBy: 'anurag/claude-code' }],
  });
  assert.match(created.body.data.tasksCreateTask.id, /^tasks:task:/);

  await graphql(`
    mutation {
      tasksAssign(ref: "k8s-1", agent: "claude-code") {
        ref
      }
      tasksAddLink(ref: "k8s-1", link: { kind: PR, ref: "anurag/k8s#3" }) {
        ref
      }
      tasksMoveTask(ref: "k8s-1", status: IN_PROGRESS) {
        ref
      }
    }
  `);

  const found = await graphql(
    `
      query ($filter: TasksFilter!) {
        tasksTasks(filter: $filter) {
          totalCount
          edges {
            node {
              ref
              status
              assignees {
                kind
                name
              }
              links {
                kind
                ref
                commit {
                  sha
                }
                pullRequest {
                  number
                  repository {
                    fullName
                  }
                }
              }
              commits {
                sha
              }
              pullRequests {
                number
                repository {
                  fullName
                }
              }
              events {
                kind
                actor
              }
            }
          }
          pageInfo {
            hasNextPage
          }
        }
      }
    `,
    { filter: { mine: true, agent: 'claude-code', status: ['IN_PROGRESS'] } },
  );
  const page = found.body.data.tasksTasks;
  assert.equal(page.totalCount, 1);
  assert.equal(page.pageInfo.hasNextPage, false);
  assert.deepEqual(page.edges[0].node.assignees, [
    { kind: 'USER', name: 'anurag' },
    { kind: 'AGENT', name: 'claude-code' },
  ]);
  assert.deepEqual(page.edges[0].node.links, [
    {
      kind: 'PR',
      ref: 'anurag/k8s#3',
      commit: null,
      pullRequest: { number: 3, repository: { fullName: 'anurag/k8s' } },
    },
  ]);
  assert.deepEqual(
    page.edges[0].node.events.map((event: { kind: string }) => event.kind),
    ['STATUS', 'LINK', 'ASSIGNED', 'ASSIGNED', 'CREATED'],
  );
  assert.deepEqual(page.edges[0].node.commits, []);
  assert.deepEqual(page.edges[0].node.pullRequests, [
    { number: 3, repository: { fullName: 'anurag/k8s' } },
  ]);
});

test('a task names each linked commit and pull request once', { skip }, async () => {
  await graphql(CREATE, { input: { board: 'k8s', title: 'ship it' } });
  await graphql(`
    mutation {
      a: tasksAddLink(ref: "k8s-1", link: { kind: COMMIT, ref: "anurag/k8s@204a20c" }) {
        ref
      }
      b: tasksAddLink(ref: "k8s-1", link: { kind: COMMIT, ref: "anurag/k8s@20740f6" }) {
        ref
      }
      c: tasksAddLink(ref: "k8s-1", link: { kind: COMMIT, ref: "anurag/k8s@204a20c" }) {
        ref
      }
      d: tasksAddLink(ref: "k8s-1", link: { kind: PR, ref: "anurag/k8s#7" }) {
        ref
      }
      e: tasksAddLink(ref: "k8s-1", link: { kind: RUN, ref: "anurag/k8s@2682" }) {
        ref
      }
    }
  `);

  const { body } = await graphql(`
    {
      tasksTask(ref: "k8s-1") {
        commits {
          sha
          repository {
            fullName
          }
        }
        pullRequests {
          number
        }
      }
    }
  `);
  assert.equal(body.errors, undefined, JSON.stringify(body.errors));
  assert.deepEqual(body.data.tasksTask, {
    commits: [
      { sha: '204a20c', repository: { fullName: 'anurag/k8s' } },
      { sha: '20740f6', repository: { fullName: 'anurag/k8s' } },
    ],
    pullRequests: [{ number: 7 }],
  });
});

test('tasks fetches several refs in the order asked', { skip }, async () => {
  await graphql(CREATE, { input: { board: 'k8s', title: 'first' } });
  await graphql(CREATE, { input: { board: 'k8s', title: 'second' } });

  const { body } = await graphql(`
    {
      tasks(refs: ["k8s-2", "k8s-99", "K8S-1"]) {
        ref
        title
      }
    }
  `);
  assert.equal(body.errors, undefined, JSON.stringify(body.errors));
  assert.deepEqual(body.data.tasks, [
    { ref: 'k8s-2', title: 'second' },
    null,
    { ref: 'k8s-1', title: 'first' },
  ]);

  const refs = Array.from({ length: 51 }, (_, index) => `k8s-${index + 1}`);
  const capped = await graphql(
    `
      query ($refs: [String!]!) {
        tasks(refs: $refs) {
          ref
        }
      }
    `,
    {
      refs,
    },
  );
  assert.equal(capped.body.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
});

test('entities resolve by global id', { skip }, async () => {
  const created = await graphql(CREATE, { input: { board: 'k8s', title: 'entity' } });
  const id = created.body.data.tasksCreateTask.id;

  const resolved = await graphql(
    `
      query ($representations: [_Any!]!) {
        _entities(representations: $representations) {
          ... on TasksTask {
            ref
          }
        }
      }
    `,
    {
      representations: [
        { __typename: 'TasksTask', id },
        { __typename: 'TasksTask', id: 'tasks:task:nope' },
      ],
    },
  );
  assert.deepEqual(resolved.body.data._entities, [{ ref: 'k8s-1' }, null]);
});

test('flux apps resolve to the tasks that affect them', { skip }, async () => {
  const created = await graphql(CREATE, {
    input: { board: 'k8s', title: 'app work', applications: ['Tasks'] },
  });
  assert.equal(created.body.errors, undefined, JSON.stringify(created.body.errors));

  const resolved = await graphql(
    `
      query ($representations: [_Any!]!) {
        _entities(representations: $representations) {
          ... on FluxApp {
            name
            tasks {
              ref
              applications {
                name
              }
            }
          }
        }
      }
    `,
    { representations: [{ __typename: 'FluxApp', name: 'tasks' }] },
  );
  assert.equal(resolved.body.errors, undefined, JSON.stringify(resolved.body.errors));
  assert.deepEqual(resolved.body.data._entities, [
    {
      name: 'tasks',
      tasks: [{ ref: 'k8s-1', applications: [{ name: 'tasks' }] }],
    },
  ]);
});

test('applications list the catalog and mark deleted ones on tasks', { skip }, async () => {
  const created = await graphql(CREATE, {
    input: { board: 'k8s', title: 'app work', applications: ['graph', 'tasks'] },
  });
  assert.equal(created.body.errors, undefined, JSON.stringify(created.body.errors));
  await env.store.syncApplications(['tasks', 'console', 'registry']);

  const listed = await graphql(`
    {
      tasksApplications {
        name
      }
      tasksTask(ref: "k8s-1") {
        applications {
          name
          deleted
          fluxApp {
            name
          }
        }
      }
    }
  `);
  assert.equal(listed.body.errors, undefined, JSON.stringify(listed.body.errors));
  assert.deepEqual(listed.body.data, {
    tasksApplications: [{ name: 'console' }, { name: 'registry' }, { name: 'tasks' }],
    tasksTask: {
      applications: [
        { name: 'graph', deleted: true, fluxApp: null },
        { name: 'tasks', deleted: false, fluxApp: { name: 'tasks' } },
      ],
    },
  });
});

test('board subscriptions push each committed change', { skip }, async () => {
  const principal = {
    kind: 'user',
    subject: 'u',
    name: 'anurag',
    issuer: 'kanidm',
    scopes: new Set([READ]),
  };
  const stream = (await subscribe({
    schema,
    document: parse(
      'subscription { tasksBoardEvents(board: "k8s") { kind actor task { ref title } } }',
    ),
    contextValue: { principal },
  })) as AsyncIterableIterator<{ data: unknown }>;

  await graphql(CREATE, { input: { board: 'k8s', title: 'live', agent: 'claude-code' } });
  const first = await stream.next();
  assert.deepEqual(JSON.parse(JSON.stringify(first.value.data)), {
    tasksBoardEvents: {
      kind: 'CREATED',
      actor: 'anurag/claude-code',
      task: { ref: 'k8s-1', title: 'live' },
    },
  });

  await stream.return!();
});

test('status columns of one request load in a single call', { skip }, async (t) => {
  for (const [title, status] of [
    ['one', 'TODO'],
    ['two', 'TODO'],
    ['three', 'IN_PROGRESS'],
  ]) {
    await graphql(CREATE, { input: { board: 'k8s', title, status } });
  }

  const calls = t.mock.method(env.store, 'listByStatus');
  const found = await graphql(`
    fragment column on TasksTaskConnection {
      totalCount
      edges {
        node {
          title
        }
      }
      pageInfo {
        hasNextPage
      }
    }
    {
      todo: tasksTasks(filter: { board: "k8s", status: [TODO] }, first: 1) {
        ...column
      }
      inProgress: tasksTasks(filter: { board: "k8s", status: [IN_PROGRESS] }, first: 1) {
        ...column
      }
      done: tasksTasks(filter: { board: "k8s", status: [DONE] }, first: 1) {
        ...column
      }
      searched: tasksTasks(filter: { board: "k8s", status: [TODO], search: "two" }, first: 1) {
        ...column
      }
    }
  `);

  const column = (title: string | null, totalCount: number, hasNextPage: boolean) => ({
    totalCount,
    edges: title ? [{ node: { title } }] : [],
    pageInfo: { hasNextPage },
  });
  assert.deepEqual(found.body.data, {
    todo: column('one', 2, true),
    inProgress: column('three', 1, false),
    done: column(null, 0, false),
    searched: column('two', 1, false),
  });
  assert.equal(calls.mock.callCount(), 2);
});
