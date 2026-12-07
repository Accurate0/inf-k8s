import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withReleases } from './release.ts';

const VALUES = `images:
  registry.anurag.sh/containers/web:
    tag: v1.0.1-aaaaaaa # {"$imagepolicy": "flux-system:app-web:tag"}
    digest: sha256:old # {"$imagepolicy": "flux-system:app-web:digest"}
  registry.anurag.sh/containers/api:
    tag: v1.0.9-aaaaaaa # {"$imagepolicy": "flux-system:app-api:tag"}
    digest: sha256:api # {"$imagepolicy": "flux-system:app-api:digest"}
`;

test('pins released images and keeps the setters flux writes through', () => {
  const next = withReleases(VALUES, [
    { image: 'registry.anurag.sh/containers/web', tag: 'v1.0.2-bbbbbbb', digest: 'sha256:new' },
  ]);

  assert.equal(
    next,
    VALUES.replace('v1.0.1-aaaaaaa', 'v1.0.2-bbbbbbb').replace('sha256:old', 'sha256:new'),
  );
  assert.equal(withReleases(VALUES, []), VALUES);
  assert.throws(
    () =>
      withReleases(VALUES, [{ image: 'registry.anurag.sh/containers/x', tag: 't', digest: 'd' }]),
    /no tag for registry.anurag.sh\/containers\/x/,
  );
});
