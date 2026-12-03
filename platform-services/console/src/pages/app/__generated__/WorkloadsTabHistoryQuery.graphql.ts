/**
 * @generated SignedSource<<e1cbf51a394a3dde961b43a153872315>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type WorkloadsTabHistoryQuery$variables = {
  name: string;
};
export type WorkloadsTabHistoryQuery$data = {
  readonly fluxApp: {
    readonly workloads: ReadonlyArray<{
      readonly kind: string;
      readonly name: string;
      readonly namespace: string;
      readonly usageHistory: {
        readonly cpu: ReadonlyArray<{
          readonly at: string;
          readonly value: number;
        }>;
        readonly memory: ReadonlyArray<{
          readonly at: string;
          readonly value: number;
        }>;
      } | null | undefined;
    }> | null | undefined;
  } | null | undefined;
};
export type WorkloadsTabHistoryQuery = {
  response: WorkloadsTabHistoryQuery$data;
  variables: WorkloadsTabHistoryQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "name"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v2 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "at",
    "storageKey": null
  },
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "value",
    "storageKey": null
  }
],
v3 = {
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
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "namespace",
      "storageKey": null
    },
    {
      "alias": null,
      "args": [
        {
          "kind": "Literal",
          "name": "hours",
          "value": 24
        }
      ],
      "concreteType": "KubernetesUsageHistory",
      "kind": "LinkedField",
      "name": "usageHistory",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "concreteType": "KubernetesUsagePoint",
          "kind": "LinkedField",
          "name": "cpu",
          "plural": true,
          "selections": (v2/*:: as any*/),
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "KubernetesUsagePoint",
          "kind": "LinkedField",
          "name": "memory",
          "plural": true,
          "selections": (v2/*:: as any*/),
          "storageKey": null
        }
      ],
      "storageKey": "usageHistory(hours:24)"
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "WorkloadsTabHistoryQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v3/*:: as any*/)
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
    "name": "WorkloadsTabHistoryQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v3/*:: as any*/),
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
    "cacheID": "45690fab853535eda112fa92befbe18d",
    "id": null,
    "metadata": {},
    "name": "WorkloadsTabHistoryQuery",
    "operationKind": "query",
    "text": "query WorkloadsTabHistoryQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    workloads {\n      kind\n      name\n      namespace\n      usageHistory(hours: 24) {\n        cpu {\n          at\n          value\n        }\n        memory {\n          at\n          value\n        }\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "b119f95267e9c519d5b9b06668adb27d";

export default node;
