/**
 * @generated SignedSource<<7894265e0684fcde35747e7ea9fc4a5a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryCreatePublishTokenInput = {
  expiresInDays?: number | null | undefined;
  name: string;
  packages: ReadonlyArray<string>;
};
export type TokensTabCreateMutation$variables = {
  input: RegistryCreatePublishTokenInput;
};
export type TokensTabCreateMutation$data = {
  readonly registryCreatePublishToken: {
    readonly secret: string;
    readonly token: {
      readonly id: string;
      readonly name: string;
    };
  };
};
export type TokensTabCreateMutation = {
  response: TokensTabCreateMutation$data;
  variables: TokensTabCreateMutation$variables;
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
    "concreteType": "RegistryCreatedPublishToken",
    "kind": "LinkedField",
    "name": "registryCreatePublishToken",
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
        "concreteType": "RegistryPublishToken",
        "kind": "LinkedField",
        "name": "token",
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
    "name": "TokensTabCreateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TokensTabCreateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "6f30a888fa9a13df10b95ce2fd4e7962",
    "id": null,
    "metadata": {},
    "name": "TokensTabCreateMutation",
    "operationKind": "mutation",
    "text": "mutation TokensTabCreateMutation(\n  $input: RegistryCreatePublishTokenInput!\n) {\n  registryCreatePublishToken(input: $input) {\n    secret\n    token {\n      id\n      name\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "f815518ac4cb21615cc5a4735b5c151e";

export default node;
