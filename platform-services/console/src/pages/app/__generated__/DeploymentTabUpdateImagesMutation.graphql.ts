/**
 * @generated SignedSource<<bc833f5873735248c0fa68d7f2f70ed0>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeploymentTabUpdateImagesMutation$variables = {
  name: string;
};
export type DeploymentTabUpdateImagesMutation$data = {
  readonly fluxUpdateImages: {
    readonly id: string;
  } | null | undefined;
};
export type DeploymentTabUpdateImagesMutation = {
  response: DeploymentTabUpdateImagesMutation$data;
  variables: DeploymentTabUpdateImagesMutation$variables;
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
    "name": "fluxUpdateImages",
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
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "DeploymentTabUpdateImagesMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DeploymentTabUpdateImagesMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "239a103ed3075965d979372c293093f1",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabUpdateImagesMutation",
    "operationKind": "mutation",
    "text": "mutation DeploymentTabUpdateImagesMutation(\n  $name: String!\n) {\n  fluxUpdateImages(name: $name) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "1c2df8906515fb635dc3fec4e6d74ade";

export default node;
