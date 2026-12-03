/**
 * @generated SignedSource<<c4f92cad127a3664be823eace2dda727>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AiGatewayUpdateKeyInput = {
  allowedModels?: ReadonlyArray<string> | null | undefined;
  monthlyTokenBudget?: number | null | undefined;
  name?: string | null | undefined;
  revoked?: boolean | null | undefined;
};
export type KeysTabUpdateMutation$variables = {
  id: string;
  input: AiGatewayUpdateKeyInput;
};
export type KeysTabUpdateMutation$data = {
  readonly aiGatewayUpdateKey: {
    readonly allowedModels: ReadonlyArray<string>;
    readonly id: string;
    readonly monthlyTokenBudget: number | null | undefined;
    readonly name: string;
    readonly revoked: boolean;
  };
};
export type KeysTabUpdateMutation = {
  response: KeysTabUpdateMutation$data;
  variables: KeysTabUpdateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  },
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
        "name": "id",
        "variableName": "id"
      },
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "AiGatewayKey",
    "kind": "LinkedField",
    "name": "aiGatewayUpdateKey",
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
      },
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
    "name": "KeysTabUpdateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "KeysTabUpdateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "0d5f0c6c19a4089e3002308e472b0752",
    "id": null,
    "metadata": {},
    "name": "KeysTabUpdateMutation",
    "operationKind": "mutation",
    "text": "mutation KeysTabUpdateMutation(\n  $id: ID!\n  $input: AiGatewayUpdateKeyInput!\n) {\n  aiGatewayUpdateKey(id: $id, input: $input) {\n    id\n    name\n    allowedModels\n    monthlyTokenBudget\n    revoked\n  }\n}\n"
  }
};
})();

(node as any).hash = "7e528d05ea84dc3fa1700045f899cf2e";

export default node;
