/**
 * @generated SignedSource<<f982d7643fb4f09b466d7347755ac60d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppPageReconcileMutation$variables = {
  name: string;
};
export type AppPageReconcileMutation$data = {
  readonly fluxReconcile: {
    readonly id: string;
    readonly message: string | null | undefined;
    readonly ready: boolean;
    readonly reconciling: boolean;
  } | null | undefined;
};
export type AppPageReconcileMutation = {
  response: AppPageReconcileMutation$data;
  variables: AppPageReconcileMutation$variables;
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
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "name",
        "variableName": "name"
      }
    ],
    "concreteType": "FluxApp",
    "kind": "LinkedField",
    "name": "fluxReconcile",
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
        "name": "ready",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "reconciling",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "message",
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
    "name": "AppPageReconcileMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AppPageReconcileMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "2c468297cad141cb4fe3481a65bb5b88",
    "id": null,
    "metadata": {},
    "name": "AppPageReconcileMutation",
    "operationKind": "mutation",
    "text": "mutation AppPageReconcileMutation(\n  $name: String!\n) {\n  fluxReconcile(name: $name) {\n    id\n    ready\n    reconciling\n    message\n  }\n}\n"
  }
};
})();

(node as any).hash = "3a727dd297987eb9953b6c7cc4378f27";

export default node;
