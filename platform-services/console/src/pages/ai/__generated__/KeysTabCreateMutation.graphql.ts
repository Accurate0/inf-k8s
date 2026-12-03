/**
 * @generated SignedSource<<509a40d90fc8b0bfdc03218ae7449f6a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AiGatewayCreateKeyInput = {
  allowedModels?: ReadonlyArray<string>;
  monthlyTokenBudget?: number | null | undefined;
  name: string;
};
export type KeysTabCreateMutation$variables = {
  input: AiGatewayCreateKeyInput;
};
export type KeysTabCreateMutation$data = {
  readonly aiGatewayCreateKey: {
    readonly key: {
      readonly id: string;
      readonly name: string;
    };
    readonly secret: string;
  };
};
export type KeysTabCreateMutation = {
  response: KeysTabCreateMutation$data;
  variables: KeysTabCreateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "AiGatewayCreatedKey",
    "kind": "LinkedField",
    "name": "aiGatewayCreateKey",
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
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "name",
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
    "name": "KeysTabCreateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "KeysTabCreateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "fd568c0a4f291fae1206b75033464ba6",
    "id": null,
    "metadata": {},
    "name": "KeysTabCreateMutation",
    "operationKind": "mutation",
    "text": "mutation KeysTabCreateMutation(\n  $input: AiGatewayCreateKeyInput!\n) {\n  aiGatewayCreateKey(input: $input) {\n    secret\n    key {\n      id\n      name\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "9f632d96ca3054446e27ce62f66f1d5d";

export default node;
