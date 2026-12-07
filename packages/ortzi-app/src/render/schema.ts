import type { Schema } from 'jsonschema/lib/index.js';
import { RESOURCES, SOURCES } from '../components/registry.ts';
import { workloads } from '../components/workload/workload.ts';

export const APP_SCHEMA: Schema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  $id: 'https://k8s-schemas.anurag.sh/app.json',
  title: 'app.yaml',
  type: 'object',
  additionalProperties: false,
  required: ['name', 'network'],
  properties: {
    name: {
      type: 'string',
      pattern: '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$',
    },
    repository: {
      type: 'string',
    },
    charts: {
      type: 'object',
      description: 'Pin chart versions for this app.',
      additionalProperties: {
        type: 'string',
      },
    },
    chartRegistry: {
      type: 'string',
      description:
        'OCI registry the k8s-* platform charts are pulled from. Defaults to oci://registry.anurag.sh/charts.',
    },
    network: {
      type: 'object',
      additionalProperties: false,
      required: ['ingress'],
      properties: {
        ingress: {
          type: 'array',
          description: 'Namespaces allowed to reach this app.',
          items: {
            type: 'string',
          },
        },
        policy: {
          type: 'boolean',
          description:
            "Render the namespace's default-deny network policies. Defaults to true; must be set explicitly with namespace.name.",
        },
      },
    },
    workloads: workloads.schema,
    resources: {
      type: 'array',
      description: 'Named dependencies and what the app exposes.',
      items: {
        oneOf: RESOURCES.map((provider) => provider.schema),
      },
    },
    exports: {
      type: 'array',
      description: 'Workloads other apps can use as a resource.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'workload', 'port'],
        properties: {
          name: {
            type: 'string',
          },
          workload: {
            type: 'string',
          },
          port: {
            type: ['string', 'integer'],
            description: 'Service port name or number.',
          },
        },
      },
    },
    artifact: {
      description:
        "Repository `ortzi app publish` pushes the app's kustomization build to, signed, for flux to apply. Required with a manifests source; git and artifact sources stay live sources next to it.",
      type: 'object',
      additionalProperties: false,
      required: ['repo', 'tag'],
      properties: {
        repo: {
          type: 'string',
          pattern: '^oci://[^/]+/[^/]+/[^/]+$',
          description:
            "Repository the kustomization's build is pushed to and synced from, e.g. oci://registry.anurag.sh/manifests/<app>.",
        },
        tag: {
          type: 'string',
          description: 'Tag publish moves and flux follows.',
        },
      },
    },
    sources: {
      type: 'array',
      description: 'What the app deploys beyond its workloads and resources.',
      items: {
        oneOf: SOURCES.map((provider) => provider.schema),
      },
    },
    overrides: {
      description: 'Change what one output generates. Keyed by output, then generated object.',
      type: 'object',
      additionalProperties: false,
      properties: {
        flux: {
          type: 'object',
          additionalProperties: false,
          properties: {
            kustomization: {
              description: 'Change the rendered per-app Flux Kustomization.',
              type: 'object',
              additionalProperties: false,
              properties: {
                dependsOn: {
                  type: 'array',
                  description: 'Apps whose Kustomization must be ready before this one applies.',
                  items: {
                    type: 'string',
                  },
                },
                timeout: {
                  type: 'string',
                  description: 'How long to wait for the app to become ready. Defaults to 5m.',
                },
              },
            },
            helmRelease: {
              description: 'Change every rendered HelmRelease.',
              type: 'object',
              additionalProperties: false,
              properties: {
                driftIgnore: {
                  type: 'array',
                  description: 'driftDetection.ignore rules: JSON pointers Flux does not correct.',
                  items: {
                    type: 'object',
                  },
                },
              },
            },
          },
        },
      },
    },
    builds: {
      type: 'array',
      minItems: 1,
      description:
        "The app's images. An app in this repo has one, built by its generated ci workflow. An app with a repository builds each with `ortzi app publish <app>` from that repo, locally or in its ci, tagged with the v1.0.<n>-<sha> release tag flux deploys.",
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['image'],
        properties: {
          image: {
            type: 'string',
          },
          ci: {
            type: 'string',
            enum: ['github', 'forgejo'],
            description:
              'In-repo apps only, required there: where the image is built and pushed from: github, or forgejo, which pushes with a short-lived robot from `ortzi registry login` and cosign-signs the image with `ortzi registry sign`.',
          },
          context: {
            type: 'string',
            description:
              'Defaults to the app directory in this repo; required for an app with a repository, relative to its root. The release tag counts the commits touching it.',
          },
          dockerfile: {
            type: 'string',
            description:
              'Defaults to <context>/Dockerfile, or <app directory>/Dockerfile in this repo.',
          },
          args: {
            type: 'object',
            additionalProperties: {
              type: 'string',
            },
          },
          secrets: {
            type: 'object',
            description:
              'Apps with a repository only: buildkit secret id → a key of a secret resource, read from OpenBao with `ortzi secrets`. The resource must be in ci.secrets.resources.',
            additionalProperties: {
              type: 'object',
              additionalProperties: false,
              required: ['secret', 'key'],
              properties: {
                secret: { type: 'string' },
                key: { type: 'string' },
              },
            },
          },
          paths: {
            type: 'array',
            description: 'In-repo apps only: extra paths that trigger a build.',
            items: {
              type: 'string',
            },
          },
          test: {
            type: 'object',
            additionalProperties: false,
            required: ['run'],
            properties: {
              run: {
                type: 'string',
                description: 'Runs in the app directory.',
              },
              db: {
                type: 'object',
                additionalProperties: false,
                required: ['image'],
                properties: {
                  image: {
                    type: 'string',
                    description: 'Postgres image, pinned by digest.',
                  },
                  databaseName: {
                    type: 'string',
                    description: 'Defaults to postgres.',
                  },
                },
              },
              packages: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
              setup: {
                type: 'string',
                description:
                  'Extra shell run before the tests, after packages and the toolchain are installed.',
              },
              toolchain: {
                type: 'object',
                additionalProperties: false,
                minProperties: 1,
                properties: {
                  rust: {
                    type: 'string',
                    pattern: '^\\d+\\.\\d+\\.\\d+$',
                    description:
                      'Rust toolchain installed with rustup before the tests, e.g. 1.99.1.',
                  },
                  node: {
                    type: 'string',
                    pattern: '^\\d+\\.\\d+\\.\\d+$',
                    description:
                      'Node.js release installed from nodejs.org, with pnpm, before the tests, e.g. 26.12.1.',
                  },
                },
              },
            },
          },
        },
      },
    },
    ci: {
      type: 'object',
      additionalProperties: false,
      properties: {
        secrets: {
          type: 'object',
          description:
            "Forgejo repositories whose main-branch workflows may read these resources' OpenBao secrets with `ortzi secrets`, logging in with the run's id token.",
          additionalProperties: false,
          required: ['repos', 'resources'],
          properties: {
            repos: {
              type: 'array',
              minItems: 1,
              description: 'Forgejo repositories, e.g. anurag/k8s.',
              items: {
                type: 'string',
                pattern: '^[^/]+/[^/]+$',
              },
            },
            resources: {
              type: 'array',
              minItems: 1,
              description:
                'bucket, secret and serviceAccount resources. A serviceAccount gets a token pushed to OpenBao at <namespace>/generated/serviceaccount-<name>.',
              items: {
                type: 'string',
              },
            },
          },
        },
      },
    },
    workflows: {
      type: 'array',
      description:
        'Forgejo workflows in this repository, run on main when their paths change, on a schedule and by hand.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'run'],
        properties: {
          name: {
            type: 'string',
            pattern: '^[a-z0-9]([a-z0-9-]*[a-z0-9])?$',
          },
          schedule: {
            type: 'string',
            description: 'Cron schedule, in UTC.',
          },
          paths: {
            type: 'array',
            description: 'Paths that run the workflow when they change on main.',
            items: {
              type: 'string',
            },
          },
          serviceAccount: {
            type: 'string',
            description:
              'A serviceAccount resource in ci.secrets.resources; kubectl is installed and KUBECONFIG points at the cluster as it.',
          },
          setup: {
            type: 'string',
            description: 'Shell run before run, from the repository root.',
          },
          run: {
            type: 'string',
            description: 'Shell run from the repository root.',
          },
          env: {
            type: 'object',
            additionalProperties: {
              oneOf: [
                {
                  type: 'string',
                },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['bucket', 'key'],
                  properties: {
                    bucket: {
                      type: 'string',
                    },
                    key: {
                      type: 'string',
                    },
                  },
                },
                {
                  type: 'object',
                  additionalProperties: false,
                  required: ['secret', 'key'],
                  properties: {
                    secret: {
                      type: 'string',
                    },
                    key: {
                      type: 'string',
                    },
                  },
                },
              ],
            },
          },
        },
      },
    },
    namespace: {
      type: 'object',
      additionalProperties: false,
      properties: {
        name: {
          type: 'string',
          description: 'Deploy into this existing namespace instead of one named after the app.',
        },
        labels: {
          type: 'object',
          additionalProperties: {
            type: 'string',
          },
          description:
            'Applied through k8s-workload, or managedNamespaceMetadata for an app with no workloads.',
        },
      },
    },
  },
};

export const schemaJson = () => `${JSON.stringify(APP_SCHEMA, null, 2)}\n`;
