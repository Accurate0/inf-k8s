/**
 * @generated SignedSource<<88ac8c94f7579b5089cccdd41e13cc25>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FlagHistoryTabQuery$variables = Record<PropertyKey, never>;
export type FlagHistoryTabQuery$data = {
  readonly featureFlagsHistory: ReadonlyArray<{
    readonly action: string;
    readonly actor: string;
    readonly createdAt: string;
    readonly detail: unknown;
    readonly id: string;
    readonly targetKey: string;
    readonly targetKind: string;
    readonly version: number;
  }> | null | undefined;
};
export type FlagHistoryTabQuery = {
  response: FlagHistoryTabQuery$data;
  variables: FlagHistoryTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Literal",
        "name": "limit",
        "value": 200
      }
    ],
    "concreteType": "FeatureFlagsChange",
    "kind": "LinkedField",
    "name": "featureFlagsHistory",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "version",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "actor",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "action",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "targetKind",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "targetKey",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "detail",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "createdAt",
        "storageKey": null
      }
    ],
    "storageKey": "featureFlagsHistory(limit:200)"
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "FlagHistoryTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "FlagHistoryTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "bb9d8945495fc08bc6db7c48d06c8e0f",
    "id": null,
    "metadata": {},
    "name": "FlagHistoryTabQuery",
    "operationKind": "query",
    "text": "query FlagHistoryTabQuery {\n  featureFlagsHistory(limit: 200) {\n    id\n    version\n    actor\n    action\n    targetKind\n    targetKey\n    detail\n    createdAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "5057e362b9f9d57393b978d9f0c8c25b";

export default node;
