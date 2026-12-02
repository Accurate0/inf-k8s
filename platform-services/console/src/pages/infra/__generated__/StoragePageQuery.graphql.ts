/**
 * @generated SignedSource<<13b0064cbc2378ff3a6551161c94ed3f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type StoragePageQuery$variables = {
  apps: boolean;
  cnpg: boolean;
  longhorn: boolean;
};
export type StoragePageQuery$data = {
  readonly cnpgClusters?: ReadonlyArray<{
    readonly archiving: boolean | null | undefined;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly image: string | null | undefined;
    readonly instances: ReadonlyArray<{
      readonly healthy: boolean;
      readonly node: string | null | undefined;
      readonly pod: string;
      readonly primary: boolean;
      readonly replicationLag: number | null | undefined;
    }>;
    readonly instancesReady: number;
    readonly instancesWanted: number;
    readonly lastBackup: {
      readonly error: string | null | undefined;
      readonly name: string;
      readonly phase: string | null | undefined;
      readonly startedAt: string | null | undefined;
      readonly stoppedAt: string | null | undefined;
    } | null | undefined;
    readonly lastSuccessfulBackupAt: string | null | undefined;
    readonly name: string;
    readonly namespace: string;
    readonly phase: string | null | undefined;
    readonly poolers: ReadonlyArray<{
      readonly instancesReady: number;
      readonly instancesWanted: number;
      readonly name: string;
      readonly type: string | null | undefined;
    }>;
    readonly primary: string | null | undefined;
    readonly ready: boolean;
  }> | null | undefined;
  readonly cnpgDatabases?: ReadonlyArray<{
    readonly applied: boolean;
    readonly cluster: {
      readonly name: string;
      readonly namespace: string;
      readonly ready: boolean;
    } | null | undefined;
    readonly connections: number | null | undefined;
    readonly database: string;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly message: string | null | undefined;
    readonly name: string;
    readonly owner: string | null | undefined;
    readonly present: boolean;
    readonly size: number | null | undefined;
  }> | null | undefined;
  readonly dragonflyInstances: ReadonlyArray<{
    readonly members: ReadonlyArray<{
      readonly pod: string;
      readonly role: string | null | undefined;
    }>;
    readonly name: string;
    readonly primary: {
      readonly clients: number;
      readonly keys: ReadonlyArray<{
        readonly db: string;
        readonly keys: number;
      }>;
      readonly memory: number | null | undefined;
      readonly memoryMax: number | null | undefined;
      readonly pod: string;
    } | null | undefined;
  }> | null | undefined;
  readonly fluxApps?: ReadonlyArray<{
    readonly name: string;
    readonly source: {
      readonly resources: ReadonlyArray<{
        readonly name: string;
        readonly spec: unknown;
        readonly type: string;
      }>;
    } | null | undefined;
  }> | null | undefined;
  readonly garageBuckets: ReadonlyArray<{
    readonly bytes: number | null | undefined;
    readonly name: string;
    readonly objects: number | null | undefined;
    readonly quotaBytes: number | null | undefined;
  }> | null | undefined;
  readonly kubernetesVolumeClaims: ReadonlyArray<{
    readonly capacity: number | null | undefined;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly longhornVolume?: {
      readonly lastBackupAt: string | null | undefined;
      readonly replicaCount: number | null | undefined;
      readonly replicas: ReadonlyArray<{
        readonly name: string;
        readonly node: string | null | undefined;
        readonly state: string | null | undefined;
      }>;
      readonly robustness: string | null | undefined;
      readonly state: string | null | undefined;
    } | null | undefined;
    readonly name: string;
    readonly namespace: string;
    readonly phase: string | null | undefined;
    readonly pods: ReadonlyArray<{
      readonly node: string | null | undefined;
    }>;
    readonly requested: number | null | undefined;
    readonly storageClass: string | null | undefined;
    readonly used: number | null | undefined;
  }> | null | undefined;
};
export type StoragePageQuery = {
  response: StoragePageQuery$data;
  variables: StoragePageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "apps"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "cnpg"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "longhorn"
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "namespace",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "phase",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "storageClass",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "capacity",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "requested",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "used",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "node",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "KubernetesPod",
  "kind": "LinkedField",
  "name": "pods",
  "plural": true,
  "selections": [
    (v10/*:: as any*/)
  ],
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxApp",
  "kind": "LinkedField",
  "name": "fluxApp",
  "plural": false,
  "selections": [
    (v4/*:: as any*/)
  ],
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "state",
  "storageKey": null
},
v14 = {
  "condition": "longhorn",
  "kind": "Condition",
  "passingValue": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "LonghornVolume",
      "kind": "LinkedField",
      "name": "longhornVolume",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "robustness",
          "storageKey": null
        },
        (v13/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "replicaCount",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "lastBackupAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "LonghornReplica",
          "kind": "LinkedField",
          "name": "replicas",
          "plural": true,
          "selections": [
            (v4/*:: as any*/),
            (v10/*:: as any*/),
            (v13/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ]
},
v15 = {
  "alias": null,
  "args": null,
  "concreteType": "GarageBucket",
  "kind": "LinkedField",
  "name": "garageBuckets",
  "plural": true,
  "selections": [
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "bytes",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "objects",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "quotaBytes",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "pod",
  "storageKey": null
},
v17 = {
  "alias": null,
  "args": null,
  "concreteType": "DragonflyInstance",
  "kind": "LinkedField",
  "name": "dragonflyInstances",
  "plural": true,
  "selections": [
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "DragonflyMember",
      "kind": "LinkedField",
      "name": "primary",
      "plural": false,
      "selections": [
        (v16/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "memory",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "memoryMax",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "clients",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "DragonflyKeys",
          "kind": "LinkedField",
          "name": "keys",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "db",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "keys",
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
      "concreteType": "DragonflyMember",
      "kind": "LinkedField",
      "name": "members",
      "plural": true,
      "selections": [
        (v16/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "role",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v18 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v19 = {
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
      "concreteType": "FluxAppResource",
      "kind": "LinkedField",
      "name": "resources",
      "plural": true,
      "selections": [
        (v4/*:: as any*/),
        (v18/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "spec",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "database",
  "storageKey": null
},
v21 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "owner",
  "storageKey": null
},
v22 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "present",
  "storageKey": null
},
v23 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "applied",
  "storageKey": null
},
v24 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "message",
  "storageKey": null
},
v25 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "size",
  "storageKey": null
},
v26 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "connections",
  "storageKey": null
},
v27 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ready",
  "storageKey": null
},
v28 = {
  "alias": null,
  "args": null,
  "concreteType": "CnpgCluster",
  "kind": "LinkedField",
  "name": "cluster",
  "plural": false,
  "selections": [
    (v3/*:: as any*/),
    (v4/*:: as any*/),
    (v27/*:: as any*/)
  ],
  "storageKey": null
},
v29 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "instancesWanted",
  "storageKey": null
},
v30 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "instancesReady",
  "storageKey": null
},
v31 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "primary",
  "storageKey": null
},
v32 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "image",
  "storageKey": null
},
v33 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "archiving",
  "storageKey": null
},
v34 = {
  "alias": null,
  "args": null,
  "concreteType": "CnpgInstance",
  "kind": "LinkedField",
  "name": "instances",
  "plural": true,
  "selections": [
    (v16/*:: as any*/),
    (v10/*:: as any*/),
    (v31/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "healthy",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "replicationLag",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v35 = {
  "alias": null,
  "args": null,
  "concreteType": "CnpgPooler",
  "kind": "LinkedField",
  "name": "poolers",
  "plural": true,
  "selections": [
    (v4/*:: as any*/),
    (v18/*:: as any*/),
    (v29/*:: as any*/),
    (v30/*:: as any*/)
  ],
  "storageKey": null
},
v36 = {
  "alias": null,
  "args": null,
  "concreteType": "CnpgBackup",
  "kind": "LinkedField",
  "name": "lastBackup",
  "plural": false,
  "selections": [
    (v4/*:: as any*/),
    (v5/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "stoppedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "startedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "error",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v37 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "lastSuccessfulBackupAt",
  "storageKey": null
},
v38 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v39 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxApp",
  "kind": "LinkedField",
  "name": "fluxApp",
  "plural": false,
  "selections": [
    (v4/*:: as any*/),
    (v38/*:: as any*/)
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "StoragePageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesVolumeClaim",
        "kind": "LinkedField",
        "name": "kubernetesVolumeClaims",
        "plural": true,
        "selections": [
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          (v9/*:: as any*/),
          (v11/*:: as any*/),
          (v12/*:: as any*/),
          (v14/*:: as any*/)
        ],
        "storageKey": null
      },
      (v15/*:: as any*/),
      (v17/*:: as any*/),
      {
        "condition": "apps",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApps",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v19/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      {
        "condition": "cnpg",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "CnpgDatabase",
            "kind": "LinkedField",
            "name": "cnpgDatabases",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v20/*:: as any*/),
              (v21/*:: as any*/),
              (v22/*:: as any*/),
              (v23/*:: as any*/),
              (v24/*:: as any*/),
              (v25/*:: as any*/),
              (v26/*:: as any*/),
              (v28/*:: as any*/),
              (v12/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "CnpgCluster",
            "kind": "LinkedField",
            "name": "cnpgClusters",
            "plural": true,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v27/*:: as any*/),
              (v29/*:: as any*/),
              (v30/*:: as any*/),
              (v31/*:: as any*/),
              (v32/*:: as any*/),
              (v33/*:: as any*/),
              (v12/*:: as any*/),
              (v34/*:: as any*/),
              (v35/*:: as any*/),
              (v36/*:: as any*/),
              (v37/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "StoragePageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesVolumeClaim",
        "kind": "LinkedField",
        "name": "kubernetesVolumeClaims",
        "plural": true,
        "selections": [
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          (v9/*:: as any*/),
          (v11/*:: as any*/),
          (v39/*:: as any*/),
          (v14/*:: as any*/)
        ],
        "storageKey": null
      },
      (v15/*:: as any*/),
      (v17/*:: as any*/),
      {
        "condition": "apps",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApps",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v19/*:: as any*/),
              (v38/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      {
        "condition": "cnpg",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "CnpgDatabase",
            "kind": "LinkedField",
            "name": "cnpgDatabases",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v20/*:: as any*/),
              (v21/*:: as any*/),
              (v22/*:: as any*/),
              (v23/*:: as any*/),
              (v24/*:: as any*/),
              (v25/*:: as any*/),
              (v26/*:: as any*/),
              (v28/*:: as any*/),
              (v39/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "CnpgCluster",
            "kind": "LinkedField",
            "name": "cnpgClusters",
            "plural": true,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v27/*:: as any*/),
              (v29/*:: as any*/),
              (v30/*:: as any*/),
              (v31/*:: as any*/),
              (v32/*:: as any*/),
              (v33/*:: as any*/),
              (v39/*:: as any*/),
              (v34/*:: as any*/),
              (v35/*:: as any*/),
              (v36/*:: as any*/),
              (v37/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      }
    ]
  },
  "params": {
    "cacheID": "1fbd5dc2892d495e3748af6d6f29fd0f",
    "id": null,
    "metadata": {},
    "name": "StoragePageQuery",
    "operationKind": "query",
    "text": "query StoragePageQuery(\n  $longhorn: Boolean!\n  $cnpg: Boolean!\n  $apps: Boolean!\n) {\n  kubernetesVolumeClaims {\n    namespace\n    name\n    phase\n    storageClass\n    capacity\n    requested\n    used\n    pods {\n      node\n    }\n    fluxApp {\n      name\n      id\n    }\n    longhornVolume @include(if: $longhorn) {\n      robustness\n      state\n      replicaCount\n      lastBackupAt\n      replicas {\n        name\n        node\n        state\n      }\n    }\n  }\n  garageBuckets {\n    name\n    bytes\n    objects\n    quotaBytes\n  }\n  dragonflyInstances {\n    name\n    primary {\n      pod\n      memory\n      memoryMax\n      clients\n      keys {\n        db\n        keys\n      }\n    }\n    members {\n      pod\n      role\n    }\n  }\n  fluxApps @include(if: $apps) {\n    name\n    source {\n      resources {\n        name\n        type\n        spec\n      }\n    }\n    id\n  }\n  cnpgDatabases @include(if: $cnpg) {\n    name\n    database\n    owner\n    present\n    applied\n    message\n    size\n    connections\n    cluster {\n      namespace\n      name\n      ready\n    }\n    fluxApp {\n      name\n      id\n    }\n  }\n  cnpgClusters @include(if: $cnpg) {\n    namespace\n    name\n    phase\n    ready\n    instancesWanted\n    instancesReady\n    primary\n    image\n    archiving\n    fluxApp {\n      name\n      id\n    }\n    instances {\n      pod\n      node\n      primary\n      healthy\n      replicationLag\n    }\n    poolers {\n      name\n      type\n      instancesWanted\n      instancesReady\n    }\n    lastBackup {\n      name\n      phase\n      stoppedAt\n      startedAt\n      error\n    }\n    lastSuccessfulBackupAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "64d38022b0b24acf3433bc0855de3ec2";

export default node;
