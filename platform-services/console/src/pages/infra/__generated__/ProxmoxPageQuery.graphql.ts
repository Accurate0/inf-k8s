/**
 * @generated SignedSource<<fed61011795c9311a836414cb84ef59f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ProxmoxPageQuery$variables = {
  nodes: boolean;
};
export type ProxmoxPageQuery$data = {
  readonly proxmoxCluster: {
    readonly guests: ReadonlyArray<{
      readonly cpu: number | null | undefined;
      readonly cpus: number | null | undefined;
      readonly haState: string | null | undefined;
      readonly id: string;
      readonly kubernetesNode?: {
        readonly name: string;
        readonly ready: boolean;
      } | null | undefined;
      readonly lastBackupAt: string | null | undefined;
      readonly lock: string | null | undefined;
      readonly memory: number | null | undefined;
      readonly memoryTotal: number | null | undefined;
      readonly name: string | null | undefined;
      readonly node: string | null | undefined;
      readonly status: string | null | undefined;
      readonly tags: ReadonlyArray<string>;
      readonly template: boolean;
      readonly type: string;
      readonly uptimeSeconds: number | null | undefined;
      readonly url: string;
      readonly vmid: number;
    }>;
    readonly name: string | null | undefined;
    readonly nodes: ReadonlyArray<{
      readonly cpu: number | null | undefined;
      readonly cpuModel: string | null | undefined;
      readonly cpus: number | null | undefined;
      readonly disk: number | null | undefined;
      readonly diskTotal: number | null | undefined;
      readonly ip: string | null | undefined;
      readonly kernelVersion: string | null | undefined;
      readonly load: ReadonlyArray<number> | null | undefined;
      readonly memory: number | null | undefined;
      readonly memoryTotal: number | null | undefined;
      readonly name: string;
      readonly online: boolean;
      readonly pveVersion: string | null | undefined;
      readonly uptimeSeconds: number | null | undefined;
      readonly url: string;
    }>;
    readonly quorate: boolean;
    readonly storages: ReadonlyArray<{
      readonly content: ReadonlyArray<string>;
      readonly id: string;
      readonly name: string;
      readonly node: string | null | undefined;
      readonly shared: boolean;
      readonly status: string | null | undefined;
      readonly total: number | null | undefined;
      readonly type: string | null | undefined;
      readonly used: number | null | undefined;
    }>;
    readonly tasks: ReadonlyArray<{
      readonly id: string;
      readonly node: string;
      readonly startedAt: string;
      readonly status: string | null | undefined;
      readonly target: string | null | undefined;
      readonly type: string;
      readonly user: string | null | undefined;
    }>;
    readonly url: string;
  } | null | undefined;
};
export type ProxmoxPageQuery = {
  response: ProxmoxPageQuery$data;
  variables: ProxmoxPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "nodes"
  }
],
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
  "name": "quorate",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpu",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpus",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memory",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memoryTotal",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "uptimeSeconds",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "concreteType": "ProxmoxNode",
  "kind": "LinkedField",
  "name": "nodes",
  "plural": true,
  "selections": [
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "online",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "ip",
      "storageKey": null
    },
    (v4/*:: as any*/),
    (v5/*:: as any*/),
    (v6/*:: as any*/),
    (v7/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "disk",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "diskTotal",
      "storageKey": null
    },
    (v8/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "pveVersion",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "kernelVersion",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "cpuModel",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "load",
      "storageKey": null
    },
    (v3/*:: as any*/)
  ],
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "vmid",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "node",
  "storageKey": null
},
v14 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "template",
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "tags",
  "storageKey": null
},
v17 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "haState",
  "storageKey": null
},
v18 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "lock",
  "storageKey": null
},
v19 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "lastBackupAt",
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ready",
  "storageKey": null
},
v21 = {
  "alias": null,
  "args": null,
  "concreteType": "ProxmoxStorage",
  "kind": "LinkedField",
  "name": "storages",
  "plural": true,
  "selections": [
    (v10/*:: as any*/),
    (v1/*:: as any*/),
    (v13/*:: as any*/),
    (v12/*:: as any*/),
    (v14/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "shared",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "used",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "total",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "content",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v22 = {
  "alias": null,
  "args": [
    {
      "kind": "Literal",
      "name": "failedOnly",
      "value": true
    },
    {
      "kind": "Literal",
      "name": "limit",
      "value": 10
    }
  ],
  "concreteType": "ProxmoxTask",
  "kind": "LinkedField",
  "name": "tasks",
  "plural": true,
  "selections": [
    (v10/*:: as any*/),
    (v13/*:: as any*/),
    (v12/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "target",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "user",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "startedAt",
      "storageKey": null
    },
    (v14/*:: as any*/)
  ],
  "storageKey": "tasks(failedOnly:true,limit:10)"
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "ProxmoxPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "ProxmoxCluster",
        "kind": "LinkedField",
        "name": "proxmoxCluster",
        "plural": false,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v9/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ProxmoxGuest",
            "kind": "LinkedField",
            "name": "guests",
            "plural": true,
            "selections": [
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v1/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
              (v14/*:: as any*/),
              (v15/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              (v8/*:: as any*/),
              (v16/*:: as any*/),
              (v17/*:: as any*/),
              (v18/*:: as any*/),
              (v19/*:: as any*/),
              (v3/*:: as any*/),
              {
                "condition": "nodes",
                "kind": "Condition",
                "passingValue": true,
                "selections": [
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "KubernetesNode",
                    "kind": "LinkedField",
                    "name": "kubernetesNode",
                    "plural": false,
                    "selections": [
                      (v1/*:: as any*/),
                      (v20/*:: as any*/)
                    ],
                    "storageKey": null
                  }
                ]
              }
            ],
            "storageKey": null
          },
          (v21/*:: as any*/),
          (v22/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ProxmoxPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "ProxmoxCluster",
        "kind": "LinkedField",
        "name": "proxmoxCluster",
        "plural": false,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v9/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ProxmoxGuest",
            "kind": "LinkedField",
            "name": "guests",
            "plural": true,
            "selections": [
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v1/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
              (v14/*:: as any*/),
              (v15/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              (v8/*:: as any*/),
              (v16/*:: as any*/),
              (v17/*:: as any*/),
              (v18/*:: as any*/),
              (v19/*:: as any*/),
              (v3/*:: as any*/),
              {
                "condition": "nodes",
                "kind": "Condition",
                "passingValue": true,
                "selections": [
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "KubernetesNode",
                    "kind": "LinkedField",
                    "name": "kubernetesNode",
                    "plural": false,
                    "selections": [
                      (v1/*:: as any*/),
                      (v20/*:: as any*/),
                      (v10/*:: as any*/)
                    ],
                    "storageKey": null
                  }
                ]
              }
            ],
            "storageKey": null
          },
          (v21/*:: as any*/),
          (v22/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "5d4f12783a35f2bba658ff84e49d06c0",
    "id": null,
    "metadata": {},
    "name": "ProxmoxPageQuery",
    "operationKind": "query",
    "text": "query ProxmoxPageQuery(\n  $nodes: Boolean!\n) {\n  proxmoxCluster {\n    name\n    quorate\n    url\n    nodes {\n      name\n      online\n      ip\n      cpu\n      cpus\n      memory\n      memoryTotal\n      disk\n      diskTotal\n      uptimeSeconds\n      pveVersion\n      kernelVersion\n      cpuModel\n      load\n      url\n    }\n    guests {\n      id\n      vmid\n      name\n      type\n      node\n      status\n      template\n      cpu\n      cpus\n      memory\n      memoryTotal\n      uptimeSeconds\n      tags\n      haState\n      lock\n      lastBackupAt\n      url\n      kubernetesNode @include(if: $nodes) {\n        name\n        ready\n        id\n      }\n    }\n    storages {\n      id\n      name\n      node\n      type\n      status\n      shared\n      used\n      total\n      content\n    }\n    tasks(failedOnly: true, limit: 10) {\n      id\n      node\n      type\n      target\n      user\n      startedAt\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "eab7d4c61ce9deb9414053c1e3db207e";

export default node;
