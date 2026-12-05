import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type App, type FluxObject, type Workload, workloadsFor } from '../src/flux.ts';

const release = {
  metadata: { name: 'maccas-api-k8s-workload', namespace: 'flux-system' },
  spec: { targetNamespace: 'maccas-api' },
} as FluxObject;

const app = {
  name: 'maccas-api',
  kustomization: { metadata: { name: 'maccas-api' } },
  kustomizations: [],
  releases: [release],
  images: [],
} as unknown as App;

test('helm hooks belong to their release through the helm-controller labels', () => {
  const hook = {
    kind: 'Job',
    metadata: {
      name: 'maccas-migration',
      namespace: 'maccas-api',
      annotations: { 'helm.sh/hook': 'pre-install,pre-upgrade' },
      labels: {
        'helm.toolkit.fluxcd.io/name': 'maccas-api-k8s-workload',
        'helm.toolkit.fluxcd.io/namespace': 'flux-system',
      },
    },
    spec: {},
  } as unknown as Workload;

  const other = {
    ...hook,
    metadata: {
      ...hook.metadata,
      name: 'elsewhere',
      labels: { 'helm.toolkit.fluxcd.io/name': 'other', 'helm.toolkit.fluxcd.io/namespace': 'flux-system' },
    },
  } as unknown as Workload;

  assert.deepEqual(workloadsFor(app, [hook, other]), [hook]);
});
