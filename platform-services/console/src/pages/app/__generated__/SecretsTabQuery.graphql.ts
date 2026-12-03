/**
 * @generated SignedSource<<401e81dbf81db5e7b31121c93f5af06e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SecretsTabQuery$variables = {
  name: string;
};
export type SecretsTabQuery$data = {
  readonly fluxApp: {
    readonly secrets: ReadonlyArray<{
      readonly message: string | null | undefined;
      readonly name: string;
      readonly namespace: string;
      readonly ready: boolean;
      readonly reason: string | null | undefined;
      readonly refreshInterval: string | null | undefined;
      readonly refreshedAt: string | null | undefined;
      readonly secretName: string;
      readonly store: string | null | undefined;
      readonly storeKind: string | null | undefined;
    }> | null | undefined;
  } | null | undefined;
};
export type SecretsTabQuery = {
  response: SecretsTabQuery$data;
  variables: SecretsTabQuery$variables;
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
  "concreteType": "FluxAppSecret",
  "kind": "LinkedField",
  "name": "secrets",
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
      "name": "secretName",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "store",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "storeKind",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "ready",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "reason",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "message",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "refreshedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "refreshInterval",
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
    "name": "SecretsTabQuery",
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
    "name": "SecretsTabQuery",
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
    "cacheID": "c64a4e6862899aec49e0b55243b6eb32",
    "id": null,
    "metadata": {},
    "name": "SecretsTabQuery",
    "operationKind": "query",
    "text": "query SecretsTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    secrets {\n      name\n      namespace\n      secretName\n      store\n      storeKind\n      ready\n      reason\n      message\n      refreshedAt\n      refreshInterval\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "653d63330c09eddcd7497f9b235d100b";

export default node;
