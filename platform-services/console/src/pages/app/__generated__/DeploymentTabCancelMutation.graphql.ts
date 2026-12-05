/**
 * @generated SignedSource<<9e40194dbb52c43e0e7f2871398115f1>>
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
  readonly forgejoWorkflowCancel: {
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
    "concreteType": "ForgejoWorkflowRun",
    "kind": "LinkedField",
    "name": "forgejoWorkflowCancel",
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
    "cacheID": "7a2eae33b46d46b90ceaf09edaafd4b6",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabCancelMutation",
    "operationKind": "mutation",
    "text": "mutation DeploymentTabCancelMutation(\n  $id: ID!\n) {\n  forgejoWorkflowCancel(id: $id) {\n    id\n    status\n  }\n}\n"
  }
};
})();

(node as any).hash = "a599deb3187956115962b21f29478e67";

export default node;
