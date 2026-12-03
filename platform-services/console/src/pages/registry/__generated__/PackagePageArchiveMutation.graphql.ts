/**
 * @generated SignedSource<<9317c7652fcd5f1709b5f1b03f8dc57a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageArchiveMutation$variables = {
  name: string;
};
export type PackagePageArchiveMutation$data = {
  readonly registryArchivePackage: {
    readonly archived: boolean;
    readonly id: string;
  };
};
export type PackagePageArchiveMutation = {
  response: PackagePageArchiveMutation$data;
  variables: PackagePageArchiveMutation$variables;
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
    "concreteType": "RegistryPackage",
    "kind": "LinkedField",
    "name": "registryArchivePackage",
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
        "name": "archived",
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
    "name": "PackagePageArchiveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageArchiveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "96c289ea9a0f28ff9f6ca4d640c114fb",
    "id": null,
    "metadata": {},
    "name": "PackagePageArchiveMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageArchiveMutation(\n  $name: String!\n) {\n  registryArchivePackage(name: $name) {\n    id\n    archived\n  }\n}\n"
  }
};
})();

(node as any).hash = "e96de6d2987fa181c58bc45eb58e774b";

export default node;
