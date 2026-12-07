import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planCommits } from './commits.ts';
import type { App } from '../render/render.ts';

const app = (name: string, database?: string) =>
  ({ name, resources: database ? [{ type: 'database', name: database }] : [] }) as unknown as App;

test('groups each path under its app', () => {
  const paths = [
    'projects/bom/application.yaml',
    'platform-services/registry/manifests/rbac.generated.yaml',
    '.github/workflows/app-bom.yaml',
    'terraform/apps/registry.tf.json',
    'kubernetes/cnpg-system/cloudnative-pg-cluster/config/databases/registry-db.yaml',
  ];

  assert.deepEqual(planCommits(paths, [app('bom'), app('registry', 'registry-db')]), [
    {
      message: 'chore(render): update bom',
      paths: ['projects/bom/application.yaml', '.github/workflows/app-bom.yaml'],
    },
    {
      message: 'chore(render): update registry',
      paths: [
        'platform-services/registry/manifests/rbac.generated.yaml',
        'terraform/apps/registry.tf.json',
        'kubernetes/cnpg-system/cloudnative-pg-cluster/config/databases/registry-db.yaml',
      ],
    },
  ]);
});

test('attributes removed terraform to the app named by the file', () => {
  const [commit] = planCommits(['terraform/apps/gone.tf.json'], []);

  assert.equal(commit.message, 'chore(render): update gone');
});

test('sorts apps and puts shared files last', () => {
  const commits = planCommits(
    [
      'kubernetes/cnpg-system/cloudnative-pg-cluster/config/postgres.yaml',
      'terraform/apps/_index.tf.json',
      'projects/zeta/application.yaml',
      'projects/alpha/application.yaml',
    ],
    [],
  );

  assert.deepEqual(
    commits.map((commit) => commit.message),
    [
      'chore(render): update alpha',
      'chore(render): update zeta',
      'chore(render): update shared generated files',
    ],
  );
  assert.deepEqual(commits[2].paths, [
    'kubernetes/cnpg-system/cloudnative-pg-cluster/config/postgres.yaml',
    'terraform/apps/_index.tf.json',
  ]);
});

test('attributes flux output under kubernetes/ to its app', () => {
  const namespaced = {
    name: 'harbor',
    namespace: { name: 'registry' },
    resources: [],
  } as unknown as App;

  const commits = planCommits(
    [
      'kubernetes/registry/app/helmrelease.yaml',
      'kubernetes/registry/harbor/app/helmrelease.yaml',
      'kubernetes/registry-extra/ks.yaml',
    ],
    [app('registry'), namespaced],
  );

  assert.deepEqual(commits, [
    {
      message: 'chore(render): update harbor',
      paths: ['kubernetes/registry/harbor/app/helmrelease.yaml'],
    },
    {
      message: 'chore(render): update registry',
      paths: ['kubernetes/registry/app/helmrelease.yaml'],
    },
    {
      message: 'chore(render): update shared generated files',
      paths: ['kubernetes/registry-extra/ks.yaml'],
    },
  ]);
});

test('plans nothing for no paths', () => {
  assert.deepEqual(planCommits([], []), []);
});
