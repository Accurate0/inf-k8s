/**
 * @generated SignedSource<<27c07b79b065adf9c590ca32a41b31ba>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeploymentTabCancelMutation$variables = {
  id: string;
};
export type DeploymentTabCancelMutation$data = {
  readonly forgejoCancel: {
    readonly id: string;
    readonly status: string;
  } | null | undefined;
};
export type DeploymentTabCancelMutation = {
  response: DeploymentTabCancelMutation$data;
  variables: DeploymentTabCancelMutation$variables;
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
    "concreteType": "ForgejoRun",
    "kind": "LinkedField",
    "name": "forgejoCancel",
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
        "name": "status",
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
    "name": "DeploymentTabCancelMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DeploymentTabCancelMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "3d30b849db085c902c10f5353fc7d00f",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabCancelMutation",
    "operationKind": "mutation",
    "text": "mutation DeploymentTabCancelMutation(\n  $id: ID!\n) {\n  forgejoCancel(id: $id) {\n    id\n    status\n  }\n}\n"
  }
};
})();

(node as any).hash = "d34912211da499e2dac5b87a8d4dc346";

export default node;
