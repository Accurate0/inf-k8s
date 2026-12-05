/**
 * @generated SignedSource<<7c91f63017827c46d4cc088f3d79d6fb>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FluxDeliveryStage = "BUILDING" | "BUILD_FAILED" | "COMMITTED" | "DEGRADED" | "LIVE" | "ROLLING_OUT" | "SCAN_PENDING" | "SELECTED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type AppPage_app$data = {
  readonly helmReleases: ReadonlyArray<{
    readonly chartVersion: string | null | undefined;
    readonly lastDeployedAt: string | null | undefined;
    readonly message: string | null | undefined;
    readonly name: string;
    readonly ready: boolean;
    readonly reconciling: boolean;
  }>;
  readonly id: string;
  readonly images: ReadonlyArray<{
    readonly blocker: string | null | undefined;
    readonly commit: {
      readonly author: string | null | undefined;
      readonly committedAt: string | null | undefined;
      readonly sha: string;
      readonly title: string | null | undefined;
      readonly url: string;
    } | null | undefined;
    readonly desiredTag: string | null | undefined;
    readonly lastScanAt: string | null | undefined;
    readonly latestBuild: {
      readonly id: string;
      readonly jobs: ReadonlyArray<{
        readonly id: string;
        readonly name: string;
        readonly status: string;
        readonly url: string;
      }> | null | undefined;
      readonly number: number;
      readonly sha: string;
      readonly startedAt: string | null | undefined;
      readonly status: string;
      readonly stoppedAt: string | null | undefined;
      readonly title: string;
      readonly url: string;
      readonly workflow: string;
    } | null | undefined;
    readonly repository: string;
    readonly runningImages: ReadonlyArray<{
      readonly attested: boolean;
      readonly digest: string;
      readonly id: string;
      readonly signedAt: string;
      readonly signedBy: string;
      readonly source: {
        readonly commit: {
          readonly url: string;
        } | null | undefined;
        readonly sha: string | null | undefined;
        readonly workflowRun: {
          readonly number: number;
          readonly url: string;
        } | null | undefined;
      } | null | undefined;
    }> | null | undefined;
    readonly runningTags: ReadonlyArray<string> | null | undefined;
    readonly selectedTag: string | null | undefined;
    readonly stage: FluxDeliveryStage | null | undefined;
  }>;
  readonly lastDeployedAt: string | null | undefined;
  readonly message: string | null | undefined;
  readonly name: string;
  readonly ready: boolean;
  readonly reconciling: boolean;
  readonly revision: string | null | undefined;
  readonly source: {
    readonly changedOnMain: boolean | null | undefined;
    readonly path: string;
    readonly repository: string | null | undefined;
    readonly resources: ReadonlyArray<{
      readonly name: string;
      readonly spec: unknown;
      readonly type: string;
    }>;
    readonly revision: string | null | undefined;
    readonly routes: ReadonlyArray<{
      readonly gateway: string;
      readonly hosts: ReadonlyArray<string>;
      readonly name: string;
    }>;
    readonly url: string;
    readonly yaml: string;
  } | null | undefined;
  readonly suspended: boolean;
  readonly workloads: ReadonlyArray<{
    readonly desired: number;
    readonly events: ReadonlyArray<{
      readonly count: number;
      readonly lastSeenAt: string | null | undefined;
      readonly message: string | null | undefined;
      readonly object: string;
      readonly reason: string | null | undefined;
      readonly type: string;
    }> | null | undefined;
    readonly images: ReadonlyArray<string>;
    readonly kind: string;
    readonly name: string;
    readonly namespace: string;
    readonly pods: ReadonlyArray<{
      readonly containers: ReadonlyArray<{
        readonly image: string;
        readonly imageDigest: string | null | undefined;
        readonly lastTermination: {
          readonly exitCode: number | null | undefined;
          readonly finishedAt: string | null | undefined;
          readonly reason: string | null | undefined;
        } | null | undefined;
        readonly name: string;
        readonly ready: boolean;
        readonly resources: {
          readonly cpu: number | null | undefined;
          readonly cpuLimit: number | null | undefined;
          readonly cpuRequest: number | null | undefined;
          readonly memory: number | null | undefined;
          readonly memoryLimit: number | null | undefined;
          readonly memoryRequest: number | null | undefined;
        } | null | undefined;
        readonly restarts: number;
        readonly waitingReason: string | null | undefined;
      }>;
      readonly name: string;
      readonly node: string | null | undefined;
      readonly phase: string | null | undefined;
      readonly ready: boolean;
      readonly restarts: number;
      readonly startedAt: string | null | undefined;
    }> | null | undefined;
    readonly ready: number;
    readonly resources: {
      readonly cpu: number | null | undefined;
      readonly cpuLimit: number | null | undefined;
      readonly cpuRequest: number | null | undefined;
      readonly memory: number | null | undefined;
      readonly memoryLimit: number | null | undefined;
      readonly memoryPeak: number | null | undefined;
      readonly memoryRequest: number | null | undefined;
    } | null | undefined;
    readonly restarts: number;
    readonly waitingReason: string | null | undefined;
  }> | null | undefined;
  readonly " $fragmentType": "AppPage_app";
};
export type AppPage_app$key = {
  readonly " $data"?: AppPage_app$data;
  readonly " $fragmentSpreads": FragmentRefs<"AppPage_app">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ready",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "reconciling",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "message",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "revision",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "lastDeployedAt",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "repository",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sha",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "startedAt",
  "storageKey": null
},
v14 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "restarts",
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "waitingReason",
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpu",
  "storageKey": null
},
v17 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpuRequest",
  "storageKey": null
},
v18 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpuLimit",
  "storageKey": null
},
v19 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memory",
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memoryRequest",
  "storageKey": null
},
v21 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memoryLimit",
  "storageKey": null
},
v22 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "reason",
  "storageKey": null
},
v23 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "AppPage_app",
  "selections": [
    (v0/*:: as any*/),
    (v1/*:: as any*/),
    (v2/*:: as any*/),
    (v3/*:: as any*/),
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "suspended",
      "storageKey": null
    },
    (v5/*:: as any*/),
    (v6/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxHelmRelease",
      "kind": "LinkedField",
      "name": "helmReleases",
      "plural": true,
      "selections": [
        (v1/*:: as any*/),
        (v2/*:: as any*/),
        (v3/*:: as any*/),
        (v4/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "chartVersion",
          "storageKey": null
        },
        (v6/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxImage",
      "kind": "LinkedField",
      "name": "images",
      "plural": true,
      "selections": [
        (v7/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "desiredTag",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "selectedTag",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "lastScanAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "runningTags",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "stage",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "blocker",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "ForgejoCommit",
          "kind": "LinkedField",
          "name": "commit",
          "plural": false,
          "selections": [
            (v8/*:: as any*/),
            (v9/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "author",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "committedAt",
              "storageKey": null
            },
            (v10/*:: as any*/)
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "RegistryImage",
          "kind": "LinkedField",
          "name": "runningImages",
          "plural": true,
          "selections": [
            (v0/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "digest",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "signedBy",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "signedAt",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "attested",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "RegistrySource",
              "kind": "LinkedField",
              "name": "source",
              "plural": false,
              "selections": [
                (v8/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "ForgejoCommit",
                  "kind": "LinkedField",
                  "name": "commit",
                  "plural": false,
                  "selections": [
                    (v10/*:: as any*/)
                  ],
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "ForgejoWorkflowRun",
                  "kind": "LinkedField",
                  "name": "workflowRun",
                  "plural": false,
                  "selections": [
                    (v11/*:: as any*/),
                    (v10/*:: as any*/)
                  ],
                  "storageKey": null
                }
              ],
              "storageKey": null
            }
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "ForgejoWorkflowRun",
          "kind": "LinkedField",
          "name": "latestBuild",
          "plural": false,
          "selections": [
            (v0/*:: as any*/),
            (v11/*:: as any*/),
            (v8/*:: as any*/),
            (v12/*:: as any*/),
            (v9/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "workflow",
              "storageKey": null
            },
            (v13/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "stoppedAt",
              "storageKey": null
            },
            (v10/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "concreteType": "ForgejoWorkflowJob",
              "kind": "LinkedField",
              "name": "jobs",
              "plural": true,
              "selections": [
                (v0/*:: as any*/),
                (v1/*:: as any*/),
                (v12/*:: as any*/),
                (v10/*:: as any*/)
              ],
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesWorkload",
      "kind": "LinkedField",
      "name": "workloads",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "kind",
          "storageKey": null
        },
        (v1/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "namespace",
          "storageKey": null
        },
        (v2/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "desired",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "images",
          "storageKey": null
        },
        (v14/*:: as any*/),
        (v15/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "KubernetesResources",
          "kind": "LinkedField",
          "name": "resources",
          "plural": false,
          "selections": [
            (v16/*:: as any*/),
            (v17/*:: as any*/),
            (v18/*:: as any*/),
            (v19/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "memoryPeak",
              "storageKey": null
            },
            (v20/*:: as any*/),
            (v21/*:: as any*/)
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "KubernetesPod",
          "kind": "LinkedField",
          "name": "pods",
          "plural": true,
          "selections": [
            (v1/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "phase",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "node",
              "storageKey": null
            },
            (v2/*:: as any*/),
            (v14/*:: as any*/),
            (v13/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "concreteType": "KubernetesContainer",
              "kind": "LinkedField",
              "name": "containers",
              "plural": true,
              "selections": [
                (v1/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "image",
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "imageDigest",
                  "storageKey": null
                },
                (v2/*:: as any*/),
                (v14/*:: as any*/),
                (v15/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "KubernetesTermination",
                  "kind": "LinkedField",
                  "name": "lastTermination",
                  "plural": false,
                  "selections": [
                    (v22/*:: as any*/),
                    {
                      "alias": null,
                      "args": null,
                      "kind": "ScalarField",
                      "name": "exitCode",
                      "storageKey": null
                    },
                    {
                      "alias": null,
                      "args": null,
                      "kind": "ScalarField",
                      "name": "finishedAt",
                      "storageKey": null
                    }
                  ],
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "KubernetesResources",
                  "kind": "LinkedField",
                  "name": "resources",
                  "plural": false,
                  "selections": [
                    (v16/*:: as any*/),
                    (v17/*:: as any*/),
                    (v18/*:: as any*/),
                    (v19/*:: as any*/),
                    (v20/*:: as any*/),
                    (v21/*:: as any*/)
                  ],
                  "storageKey": null
                }
              ],
              "storageKey": null
            }
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": [
            {
              "kind": "Literal",
              "name": "limit",
              "value": 20
            }
          ],
          "concreteType": "KubernetesEvent",
          "kind": "LinkedField",
          "name": "events",
          "plural": true,
          "selections": [
            (v23/*:: as any*/),
            (v22/*:: as any*/),
            (v4/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "count",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "object",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "lastSeenAt",
              "storageKey": null
            }
          ],
          "storageKey": "events(limit:20)"
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxAppSource",
      "kind": "LinkedField",
      "name": "source",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "path",
          "storageKey": null
        },
        (v5/*:: as any*/),
        (v10/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "yaml",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "changedOnMain",
          "storageKey": null
        },
        (v7/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "FluxAppResource",
          "kind": "LinkedField",
          "name": "resources",
          "plural": true,
          "selections": [
            (v1/*:: as any*/),
            (v23/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "spec",
              "storageKey": null
            }
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "FluxAppRoute",
          "kind": "LinkedField",
          "name": "routes",
          "plural": true,
          "selections": [
            (v1/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "gateway",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "hosts",
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "FluxApp",
  "abstractKey": null
};
})();

(node as any).hash = "82e5ed72de8513e949e54ee01536cb08";

export default node;
