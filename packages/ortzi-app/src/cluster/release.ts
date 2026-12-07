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

// request every reconcile before waiting: each wait can sit out a whole watch window
function reconcileAll(kube: Kube, resource: string, names: string[]): Map<string, Watched> {
  const flux = kube.namespace(FLUX_NAMESPACE);
  const token = new Date().toISOString();
  for (const name of names) {
    flux.patch(resource, name, { metadata: { annotations: { [REQUESTED_AT]: token } } });
  }

  const handled = (object: Watched) => object.status?.lastHandledReconcileAt === token;
  for (const name of names) {
    if (!flux.waitFor<Watched>(resource, name, handled, WAIT_MINUTES)) {
      throw new Error(`${resource}/${name} did not reconcile within ${WAIT_MINUTES} minutes`);
    }
  }
  return new Map(names.map((name) => [name, flux.get<Watched>(resource, name)]));
}

// rescan the registry and let the image policy pick, so the tag is the one flux would commit
export function latestReleases(kube: Kube, app: App): Release[] {
  const images = releaseImages(app);
  if (!images.length) {
    return [];
  }

  const names = images.map((image) => imagePolicyName(app, image));
  console.log(`${app.name}: rescanning ${names.length} image repositories`);
  reconcileAll(kube, 'imagerepository', names);
  console.log(`${app.name}: resolving image policies`);
  const policies = reconcileAll(kube, 'imagepolicy', names);

  return images.map((image, index) => {
    const name = names[index]!;
    const { tag, digest } = policies.get(name)?.status?.latestRef ?? {};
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
