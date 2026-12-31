/**
 * @generated SignedSource<<ff2e8e26454446c1a3465fd2b04743a6>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SlosTabQuery$variables = {
  name: string;
};
export type SlosTabQuery$data = {
  readonly fluxApp: {
    readonly slos: ReadonlyArray<{
      readonly budgetRemaining: number | null | undefined;
      readonly burnRate1h: number | null | undefined;
      readonly burnRate6h: number | null | undefined;
      readonly errorRatio: number | null | undefined;
      readonly history: ReadonlyArray<{
        readonly at: string;
        readonly value: number;
      }>;
      readonly name: string;
      readonly namespace: string;
      readonly target: number;
      readonly window: string;
    }> | null | undefined;
  } | null | undefined;
};
export type SlosTabQuery = {
  response: SlosTabQuery$data;
  variables: SlosTabQuery$variables;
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
v2 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxAppSlo",
  "kind": "LinkedField",
  "name": "slos",
  "plural": true,
  "selections": [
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
      "args": null,
      "kind": "ScalarField",
      "name": "target",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "window",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "errorRatio",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "budgetRemaining",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "burnRate1h",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "burnRate6h",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesUsagePoint",
      "kind": "LinkedField",
      "name": "history",
      "plural": true,
      "selections": [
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
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "SlosTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/)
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
    "name": "SlosTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "cacheID": "0be0ab68ef015e8044c82e993a5f2844",
    "id": null,
    "metadata": {},
    "name": "SlosTabQuery",
    "operationKind": "query",
    "text": "query SlosTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    slos {\n      name\n      namespace\n      target\n      window\n      errorRatio\n      budgetRemaining\n      burnRate1h\n      burnRate6h\n      history {\n        at\n        value\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "a2a83ebbd56c56bc857127bd6c05eab2";

export default node;
