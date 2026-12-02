/**
 * @generated SignedSource<<414fc2bf8f56481ff3cd721a96706300>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type NodesPageQuery$variables = Record<PropertyKey, never>;
export type NodesPageQuery$data = {
  readonly kubernetesNodes: ReadonlyArray<{
    readonly capacity: {
      readonly cpuAllocatable: number | null | undefined;
      readonly cpuRequested: number;
      readonly memoryAllocatable: number | null | undefined;
      readonly memoryRequested: number;
      readonly pods: number | null | undefined;
      readonly podsRunning: number;
    };
    readonly conditions: ReadonlyArray<{
      readonly healthy: boolean;
      readonly type: string;
    }>;
    readonly internalIp: string | null | undefined;
    readonly kubeletVersion: string | null | undefined;
    readonly name: string;
    readonly ready: boolean;
    readonly roles: ReadonlyArray<string>;
    readonly unschedulable: boolean;
    readonly usage: {
      readonly cpu: number | null | undefined;
      readonly disk: number | null | undefined;
      readonly diskTotal: number | null | undefined;
      readonly memory: number | null | undefined;
      readonly memoryTotal: number | null | undefined;
    } | null | undefined;
  }> | null | undefined;
};
export type NodesPageQuery = {
  response: NodesPageQuery$data;
  variables: NodesPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "roles",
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
  "name": "unschedulable",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "internalIp",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "kubeletVersion",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "KubernetesNodeCondition",
  "kind": "LinkedField",
  "name": "conditions",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "type",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "healthy",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "KubernetesNodeCapacity",
  "kind": "LinkedField",
  "name": "capacity",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "cpuAllocatable",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "cpuRequested",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "memoryAllocatable",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "memoryRequested",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "pods",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "podsRunning",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "KubernetesNodeUsage",
  "kind": "LinkedField",
  "name": "usage",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "cpu",
      "storageKey": null
    },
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
      "name": "memoryTotal",
      "storageKey": null
    },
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
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "NodesPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesNode",
        "kind": "LinkedField",
        "name": "kubernetesNodes",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "NodesPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesNode",
        "kind": "LinkedField",
        "name": "kubernetesNodes",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "34804ecb39c93cc49b3f2323ec47e6dc",
    "id": null,
    "metadata": {},
    "name": "NodesPageQuery",
    "operationKind": "query",
    "text": "query NodesPageQuery {\n  kubernetesNodes {\n    name\n    roles\n    ready\n    unschedulable\n    internalIp\n    kubeletVersion\n    conditions {\n      type\n      healthy\n    }\n    capacity {\n      cpuAllocatable\n      cpuRequested\n      memoryAllocatable\n      memoryRequested\n      pods\n      podsRunning\n    }\n    usage {\n      cpu\n      memory\n      memoryTotal\n      disk\n      diskTotal\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "39cc62aa78154563a3b7153d9293611c";

export default node;
