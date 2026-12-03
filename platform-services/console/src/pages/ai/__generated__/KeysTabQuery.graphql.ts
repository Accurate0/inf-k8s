/**
 * @generated SignedSource<<f82b80ffae22ae3b31cde28f1a259b92>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type KeysTabQuery$variables = Record<PropertyKey, never>;
export type KeysTabQuery$data = {
  readonly aiGatewayKeys: ReadonlyArray<{
    readonly allowedModels: ReadonlyArray<string>;
    readonly createdAt: string;
    readonly id: string;
    readonly monthToDateTokens: number;
    readonly monthlyTokenBudget: number | null | undefined;
    readonly name: string;
    readonly revoked: boolean;
  }> | null | undefined;
  readonly aiGatewayModels: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
};
export type KeysTabQuery = {
  response: KeysTabQuery$data;
  variables: KeysTabQuery$variables;
};

const node: ConcreteRequest = (function(){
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
  "concreteType": "AiGatewayKey",
  "kind": "LinkedField",
  "name": "aiGatewayKeys",
  "plural": true,
  "selections": [
    (v0/*:: as any*/),
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "allowedModels",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "monthlyTokenBudget",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "revoked",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "createdAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "monthToDateTokens",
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
    "name": "KeysTabQuery",
    "selections": [
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "AiGatewayModel",
        "kind": "LinkedField",
        "name": "aiGatewayModels",
        "plural": true,
        "selections": [
          (v1/*:: as any*/)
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
    "name": "KeysTabQuery",
    "selections": [
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "AiGatewayModel",
        "kind": "LinkedField",
        "name": "aiGatewayModels",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v0/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "d43a55c6c17f6c70e6c806ca187c27b6",
    "id": null,
    "metadata": {},
    "name": "KeysTabQuery",
    "operationKind": "query",
    "text": "query KeysTabQuery {\n  aiGatewayKeys {\n    id\n    name\n    allowedModels\n    monthlyTokenBudget\n    revoked\n    createdAt\n    monthToDateTokens\n  }\n  aiGatewayModels {\n    name\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "22fab4c3447869ab50c54a3eddd1dc7b";

export default node;
