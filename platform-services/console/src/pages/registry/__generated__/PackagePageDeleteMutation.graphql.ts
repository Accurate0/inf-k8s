/**
 * @generated SignedSource<<c5b0df19eba454e2019b8c3bc30f1e58>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageDeleteMutation$variables = {
  name: string;
};
export type PackagePageDeleteMutation$data = {
  readonly registryDeletePackage: string;
};
export type PackagePageDeleteMutation = {
  response: PackagePageDeleteMutation$data;
  variables: PackagePageDeleteMutation$variables;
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
    "kind": "ScalarField",
    "name": "registryDeletePackage",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PackagePageDeleteMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageDeleteMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "cbc8f52fe7ada3d350bcb33b941467a4",
    "id": null,
    "metadata": {},
    "name": "PackagePageDeleteMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageDeleteMutation(\n  $name: String!\n) {\n  registryDeletePackage(name: $name)\n}\n"
  }
};
})();

(node as any).hash = "a1afad983265871380be4c449620a30b";

export default node;
