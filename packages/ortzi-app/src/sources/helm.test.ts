import assert from 'node:assert/strict';
import { test } from 'node:test';
import { harborProjects, helmTemplates, planApp } from '../render/plan.ts';
import { type App, validate } from '../render/render.ts';
import { versions, target, platform, render, readValues } from '../render/test-fixtures.ts';

const release = {
  type: 'helm' as const,
  chart: 'forgejo',
  repo: 'oci://code.forgejo.org/forgejo-helm/forgejo',
  version: '1.0.0',
  values: 'forgejo.values.yaml',
};

test('helm releases inline values from a file beside app.yaml', () => {
  const read: string[] = [];
  const plan = planApp(
    { name: 'foo', network: { ingress: [] }, sources: [release] },
    versions,
    { location: 'selfhosted', hasManifests: false },
    {
      platform,
      apps: [],
      readValues: (path) => {
        read.push(path);
        return { replicas: 2 };
      },
    },
  );
  const forgejo = render({
    name: 'foo',
    network: { ingress: [] },
    sources: [release],
  }).releases.find((r) => r.metadata.name === 'foo-forgejo');

  assert.deepEqual(read, ['selfhosted/foo/forgejo.values.yaml']);
  assert.deepEqual(plan.sources.at(-1), { ...release, values: { replicas: 2 } });
  assert.equal(forgejo.spec.releaseName, 'foo');
  assert.deepEqual(forgejo.spec.chartRef, {
    kind: 'OCIRepository',
    name: 'foo-forgejo',
    namespace: 'flux-system',
  });
});

test('a chart listed twice needs distinct release names', () => {
  const app = (sources: App['sources']) => ({ name: 'foo', network: { ingress: [] }, sources });

  assert.throws(() => validate(app([release, release]), 'x'), /duplicate helm release forgejo/);
  validate(app([release, { ...release, releaseName: 'other' }]), 'x');
});

test('only one helm release may default to the app name', () => {
  const app = (sources: App['sources']) => ({ name: 'foo', network: { ingress: [] }, sources });
  const other = { ...release, chart: 'runner' };

  assert.throws(() => validate(app([release, other]), 'x'), /set releaseName on all but one/);
  validate(app([release, { ...other, releaseName: 'foo-runner' }]), 'x');
});

test('helm templates pull upstream charts', () => {
  const plan = planApp(
    {
      name: 'foo',
      network: { ingress: [] },
      sources: [
        release,
        {
          type: 'helm',
          chart: 'reloader',
          repo: 'https://example.com/charts',
          version: '2.0.0',
          values: 'r.yaml',
          releaseName: 'rel',
        },
      ],
    },
    versions,
    target,
    { platform, apps: [], readValues },
  );
  const templates = helmTemplates(plan);
  const [, oci, https] = templates.map(({ args }) => args);

  assert.equal(templates[0]!.remote, undefined);
  assert.deepEqual(templates[1]!.remote, oci.slice(2, 5));
  assert.deepEqual(templates[2]!.remote, https.slice(2, 7));

  assert.deepEqual(oci.slice(1, 5), ['foo', release.repo, '--version', '1.0.0']);
  assert.deepEqual(https.slice(1, 7), [
    'rel',
    'reloader',
    '--repo',
    'https://example.com/charts',
    '--version',
    '2.0.0',
  ]);
});

test('harbor projects come from helm sources behind the registry', () => {
  const harbor = (name: string, chart: string) =>
    planApp(
      {
        name,
        network: { ingress: [] },
        sources: [
          release,
          {
            type: 'helm',
            chart,
            repo: `oci://registry.anurag.sh/erwanleboucher-git/eleboucher/charts/${chart}`,
            version: '1.0.0',
            values: 'r.yaml',
            releaseName: chart,
          },
          {
            type: 'helm',
            chart: 'reloader',
            repo: 'https://example.com/charts',
            version: '2.0.0',
            values: 'r.yaml',
            releaseName: 'rel',
          },
        ],
      },
      versions,
      target,
      { platform, apps: [], readValues },
    );
  const upstream = planApp(
    { name: 'bar', network: { ingress: [] }, sources: [release] },
    versions,
    target,
    { platform, apps: [], readValues },
  );

  assert.deepEqual(harborProjects([harbor('foo', 'runner'), harbor('baz', 'other'), upstream]), [
    'erwanleboucher-git',
  ]);
  assert.deepEqual(harborProjects([upstream]), []);
});

test('helm source images are tracked by the app pull request automation', () => {
  const app = {
    name: 'foo',
    network: { ingress: [] },
    sources: [
      {
        ...release,
        images: [{ image: 'code.forgejo.org/forgejo/forgejo', updates: { semver: '>=1.0.0' } }],
      },
    ],
  };
  const plan = planApp(validate(app, 'x'), versions, target, {
    platform,
    apps: [],
    readValues: () => ({}),
  });
  assert.deepEqual(plan.tracked, { 'code.forgejo.org/forgejo/forgejo': { semver: '>=1.0.0' } });

  const { objects } = render(app);
  const policy = objects.find((o) => o.kind === 'ImagePolicy');
  assert.equal(policy.metadata.name, 'foo-forgejo');
  assert.ok(objects.some((o) => o.kind === 'ImageUpdateAutomation'));

  assert.throws(
    () =>
      validate(
        {
          ...app,
          sources: [
            {
              ...release,
              images: [{ image: 'registry.anurag.sh/containers/x', updates: { semver: '*' } }],
            },
          ],
        },
        'x',
      ),
    /follows its builds through a workload release/,
  );
});
