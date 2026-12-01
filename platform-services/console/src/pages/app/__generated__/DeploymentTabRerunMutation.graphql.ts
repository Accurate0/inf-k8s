/**
 * @generated SignedSource<<362b5e7b55a9f81b18ed49f601e5e552>>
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
  readonly forgejoRerun: {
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
    "concreteType": "ForgejoRun",
    "kind": "LinkedField",
    "name": "forgejoRerun",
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
    "cacheID": "010c7a3bf7a0c8878226d11be100cf1a",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabRerunMutation",
    "operationKind": "mutation",
    "text": "mutation DeploymentTabRerunMutation(\n  $id: ID!\n) {\n  forgejoRerun(id: $id) {\n    id\n    status\n  }\n}\n"
  }
};
})();

(node as any).hash = "2ce174b13b9d0b8b6dfd8392c7a10ac1";

export default node;
