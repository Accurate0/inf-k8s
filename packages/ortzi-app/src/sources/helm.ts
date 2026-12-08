import type { Schema } from 'jsonschema/lib/index.js';
import type { SourceProvider } from '../core/provider.ts';
import { chartRepository, helmRelease, helmRepository } from '../render/flux-objects.ts';
import type { ImageUpdates } from '../core/types.ts';
import { RELEASE_REGISTRY, updatesSchema } from '../components/workload/workload.ts';

export interface HelmSource {
  type: 'helm';
  chart: string;
  repo: string;
  version: string;
  values: string;
  releaseName?: string;
  images?: { image: string; updates: ImageUpdates }[];
}

export interface ExternalChart {
  type: 'helm';
  chart: string;
  repo: string;
  version: string;
  releaseName?: string;
  values: Record<string, unknown>;
}

declare module '../core/provider.ts' {
  interface SourceTypes {
    helm: { source: HelmSource; plan: ExternalChart };
  }
}

const schema: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['type', 'chart', 'repo', 'version', 'values'],
  properties: {
    type: {
      enum: ['helm'],
    },
    chart: {
      type: 'string',
    },
    repo: {
      type: 'string',
    },
    version: {
      type: 'string',
    },
    values: {
      type: 'string',
      description: 'Values file, relative to the app directory.',
    },
    releaseName: {
      type: 'string',
      description: 'Defaults to the app name. Required on all but one helm source.',
    },
    images: {
      type: 'array',
      description:
        'Images the values file sets, tracked by flux. Mark the field it rewrites with a {"$imagepolicy": "flux-system:<app>-<image name>:tag"} comment in the values file.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['image', 'updates'],
        properties: {
          image: { type: 'string' },
          updates: updatesSchema,
        },
      },
    },
  },
};

function chartLocation({ chart, repo, version }: ExternalChart): string[] {
  if (!repo.startsWith('oci://')) {
    return [chart, '--repo', repo, '--version', version];
  }
  return [repo.endsWith(`/${chart}`) ? repo : `${repo}/${chart}`, '--version', version];
}

export const helm: SourceProvider<'helm'> = {
  type: 'helm',
  schema,

  validate({ fail }, sources) {
    const releases = sources.map((release) => release.releaseName ?? release.chart);
    for (const release of releases) {
      if (releases.indexOf(release) !== releases.lastIndexOf(release)) {
        fail(`sources: duplicate helm release ${release}, set releaseName`);
      }
    }
    if (sources.filter((source) => !source.releaseName).length > 1) {
      fail('sources: helm releases default to the app name; set releaseName on all but one');
    }

    for (const { image } of sources.flatMap((source) => source.images ?? [])) {
      if (image.startsWith(RELEASE_REGISTRY)) {
        fail(`sources: ${image} follows its builds through a workload release, not helm images`);
      }
    }
  },

  files: (_app, source) => [source.values],

  plan: ({ directory, readValues }, { chart, repo, version, values, releaseName }) => ({
    type: 'helm',
    chart,
    repo,
    version,
    ...(releaseName ? { releaseName } : {}),
    values: readValues(`${directory}/${values}`),
  }),

  flux(plan, source) {
    const release = source.releaseName ?? plan.name;
    const name = `${plan.name}-${source.releaseName ?? source.chart}`;
    const values = source.values ?? {};
    if (source.repo.startsWith('oci://')) {
      const [url, , version] = chartLocation(source);
      return [
        chartRepository(plan, name, url, version),
        helmRelease(plan, name, release, { ociRepository: name }, values),
      ];
    }

    return [
      helmRepository(plan, name, source.repo),
      helmRelease(
        plan,
        name,
        release,
        { helmRepository: name, chart: source.chart, version: source.version },
        values,
      ),
    ];
  },

  helmTemplate: (plan, source) => ({
    release: source.releaseName ?? plan.name,
    location: chartLocation(source),
    values: source.values ?? {},
    remote: true,
  }),
};
