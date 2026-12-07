import type { Kube } from '@ortzi/kit';
import { isScalar, parseDocument } from 'yaml';
import type { App } from '../core/types.ts';
import { FLUX_NAMESPACE, imagePolicyName } from '../render/flux-objects.ts';
import { releaseImages } from '../components/workload/workload.ts';

const REQUESTED_AT = 'reconcile.fluxcd.io/requestedAt';
const WAIT_MINUTES = 3;

export interface Release {
  image: string;
  tag: string;
  digest: string;
}

interface Watched {
  metadata: { name: string; resourceVersion?: string };
  status?: {
    lastHandledReconcileAt?: string;
    latestRef?: { tag?: string; digest?: string };
  };
}

function reconcile(kube: Kube, resource: string, name: string): Watched {
  const flux = kube.namespace(FLUX_NAMESPACE);
  const token = new Date().toISOString();
  flux.patch(resource, name, { metadata: { annotations: { [REQUESTED_AT]: token } } });

  const handled = (object: Watched) => object.status?.lastHandledReconcileAt === token;
  if (!flux.waitFor<Watched>(resource, name, handled, WAIT_MINUTES)) {
    throw new Error(`${resource}/${name} did not reconcile within ${WAIT_MINUTES} minutes`);
  }
  return flux.get<Watched>(resource, name);
}

// rescan the registry and let the image policy pick, so the tag is the one flux would commit
export function latestReleases(kube: Kube, app: App): Release[] {
  return releaseImages(app).map((image) => {
    const name = imagePolicyName(app, image);
    reconcile(kube, 'imagerepository', name);
    const { tag, digest } = reconcile(kube, 'imagepolicy', name).status?.latestRef ?? {};
    if (!tag || !digest) {
      throw new Error(`imagepolicy/${name} has no latest image; push a v1.0.<n> release first`);
    }
    return { image, tag, digest };
  });
}

export function withReleases(values: string, releases: Release[]): string {
  const document = parseDocument(values);
  for (const { image, tag, digest } of releases) {
    for (const [field, value] of [
      ['tag', tag],
      ['digest', digest],
    ] as const) {
      const node = document.getIn(['images', image, field], true);
      if (!isScalar(node)) {
        throw new Error(`image values have no ${field} for ${image}`);
      }
      node.value = value;
    }
  }
  return document.toString({ lineWidth: 0 });
}
