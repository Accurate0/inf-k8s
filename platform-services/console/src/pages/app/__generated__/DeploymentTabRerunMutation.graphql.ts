/**
 * @generated SignedSource<<ae7561128f72b2f86e4d0f25653bceb8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeploymentTabRerunMutation$variables = {
  id: string;
};
export type DeploymentTabRerunMutation$data = {
  readonly forgejoWorkflowRerun: {
    readonly id: string;
    readonly status: string;
  } | null | undefined;
};
export type DeploymentTabRerunMutation = {
  response: DeploymentTabRerunMutation$data;
  variables: DeploymentTabRerunMutation$variables;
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
    "name": "forgejoWorkflowRerun",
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
    "name": "DeploymentTabRerunMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DeploymentTabRerunMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "537dbd9383bfc16eb4077768e34f9f41",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabRerunMutation",
    "operationKind": "mutation",
    "text": "mutation DeploymentTabRerunMutation(\n  $id: ID!\n) {\n  forgejoWorkflowRerun(id: $id) {\n    id\n    status\n  }\n}\n"
  }
};
})();

(node as any).hash = "339c232977ca7fea7df0aad342a37c2b";

export default node;
