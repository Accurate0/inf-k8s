/**
 * @generated SignedSource<<54aa6487a25b9b33e1e234eaf35c9253>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ModelsTabQuery$variables = Record<PropertyKey, never>;
export type ModelsTabQuery$data = {
  readonly aiGatewayModels: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly price: {
      readonly cachedUsdPerMtok: number | null | undefined;
      readonly inputUsdPerMtok: number;
      readonly outputUsdPerMtok: number;
      readonly updatedAt: string;
    } | null | undefined;
    readonly provider: string;
  }> | null | undefined;
};
export type ModelsTabQuery = {
  response: ModelsTabQuery$data;
  variables: ModelsTabQuery$variables;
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
  "kind": "ScalarField",
  "name": "provider",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "inputUsdPerMtok",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "outputUsdPerMtok",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cachedUsdPerMtok",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "updatedAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ModelsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "AiGatewayModel",
        "kind": "LinkedField",
        "name": "aiGatewayModels",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "AiGatewayModelPrice",
            "kind": "LinkedField",
            "name": "price",
            "plural": false,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/)
            ],
            "storageKey": null
          }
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
    "name": "ModelsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "AiGatewayModel",
        "kind": "LinkedField",
        "name": "aiGatewayModels",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "AiGatewayModelPrice",
            "kind": "LinkedField",
            "name": "price",
            "plural": false,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v0/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "445f7a2304e460dcd07a4a48ff9b201d",
    "id": null,
    "metadata": {},
    "name": "ModelsTabQuery",
    "operationKind": "query",
    "text": "query ModelsTabQuery {\n  aiGatewayModels {\n    id\n    name\n    provider\n    price {\n      inputUsdPerMtok\n      outputUsdPerMtok\n      cachedUsdPerMtok\n      updatedAt\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "cf30cc17daab5b9d00bd40f6f71476be";

export default node;
