/**
 * @generated SignedSource<<fa15721f9d47c621d93a1c0d3b173b1f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type KeysTabRegenerateMutation$variables = {
  id: string;
};
export type KeysTabRegenerateMutation$data = {
  readonly aiGatewayRegenerateKey: {
    readonly key: {
      readonly id: string;
    };
    readonly secret: string;
  };
};
export type KeysTabRegenerateMutation = {
  response: KeysTabRegenerateMutation$data;
  variables: KeysTabRegenerateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "id",
        "variableName": "id"
      }
    ],
    "concreteType": "AiGatewayCreatedKey",
    "kind": "LinkedField",
    "name": "aiGatewayRegenerateKey",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "secret",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "AiGatewayKey",
        "kind": "LinkedField",
        "name": "key",
        "plural": false,
        "selections": [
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
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "KeysTabRegenerateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "KeysTabRegenerateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "f22ab5fc640fc58b75de2c6edec60cf2",
    "id": null,
    "metadata": {},
    "name": "KeysTabRegenerateMutation",
    "operationKind": "mutation",
    "text": "mutation KeysTabRegenerateMutation(\n  $id: ID!\n) {\n  aiGatewayRegenerateKey(id: $id) {\n    secret\n    key {\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "e7767dd04a91f7584625e228a29c0f6f";

export default node;
