import { type Schema, Validator } from 'jsonschema/lib/index.js';
import { parse } from 'yaml';

export const IMAGES_FILE = '.ortzi/images.yaml';

export interface Image {
  image: string;
  context: string;
  dockerfile?: string;
  args?: Record<string, string>;
  secretArgs?: string[];
  secrets?: Record<string, string>;
}

export const IMAGES_SCHEMA: Schema = {
  type: 'object',
  additionalProperties: false,
  required: ['images'],
  properties: {
    $schema: { type: 'string' },
    images: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['image', 'context'],
        properties: {
          image: {
            type: 'string',
            pattern: '^registry\\.anurag\\.sh/containers/[a-z0-9._-]+$',
            description: 'Full image name, without a tag.',
          },
          context: {
            type: 'string',
            description:
              'Build context, relative to the repo root. The release tag counts the commits touching it.',
          },
          dockerfile: { type: 'string', description: 'Defaults to <context>/Dockerfile.' },
          args: {
            type: 'object',
            additionalProperties: { type: 'string' },
            description: 'Build args with their values.',
          },
          secretArgs: {
            type: 'array',
            items: { type: 'string' },
            description: 'Build args docker reads from the environment variable of the same name.',
          },
          secrets: {
            type: 'object',
            additionalProperties: { type: 'string' },
            description: 'Buildkit secret id → the environment variable holding its value.',
          },
        },
      },
    },
  },
};

export function parseImages(text: string): Image[] {
  const doc = parse(text);
  const result = new Validator().validate(doc, IMAGES_SCHEMA);
  if (!result.valid) {
    throw new Error(
      `${IMAGES_FILE}: ${result.errors.map((error) => `${error.property} ${error.message}`).join('; ')}`,
    );
  }

  const images = doc.images as Image[];

  const seen = new Set<string>();
  for (const { image } of images) {
    if (seen.has(image)) {
      throw new Error(`${IMAGES_FILE}: ${image} is listed twice`);
    }
    seen.add(image);
  }

  return images;
}

export const shortName = (image: string) => image.split('/').pop()!;

export const environmentOf = (image: Image) => [
  ...(image.secretArgs ?? []),
  ...Object.values(image.secrets ?? {}),
];

export function releaseArgs(
  image: Image,
  tags: { sha: string; release: string },
  committedAt: number,
  platform: string,
): string[] {
  return [
    'buildx',
    'build',
    '--platform',
    platform,
    '--file',
    image.dockerfile ?? `${image.context}/Dockerfile`,
    ...[tags.sha, 'latest', tags.release].flatMap((tag) => ['--tag', `${image.image}:${tag}`]),
    '--label',
    `net.inf-k8s.commit-sha=${tags.sha}`,
    '--label',
    `net.inf-k8s.committed-at=${committedAt}`,
    ...Object.entries(image.args ?? {}).flatMap(([k, v]) => ['--build-arg', `${k}=${v}`]),
    ...(image.secretArgs ?? []).flatMap((name) => ['--build-arg', name]),
    ...Object.entries(image.secrets ?? {}).flatMap(([id, env]) => [
      '--secret',
      `id=${id},env=${env}`,
    ]),
    '--cache-from',
    `type=registry,ref=${image.image}:buildcache`,
    '--cache-to',
    `type=registry,ref=${image.image}:buildcache,mode=max`,
    '--push',
    image.context,
  ];
}
