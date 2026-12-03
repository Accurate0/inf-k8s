/**
 * @generated SignedSource<<9a6d28b15c7c69c77dde78b502887a84>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageUnarchiveMutation$variables = {
  name: string;
};
export type PackagePageUnarchiveMutation$data = {
  readonly registryUnarchivePackage: {
    readonly archived: boolean;
    readonly id: string;
  };
};
export type PackagePageUnarchiveMutation = {
  response: PackagePageUnarchiveMutation$data;
  variables: PackagePageUnarchiveMutation$variables;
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
    "name": "registryUnarchivePackage",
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
    "name": "PackagePageUnarchiveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageUnarchiveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "842831626043394bbaf2f2716f8c9dd9",
    "id": null,
    "metadata": {},
    "name": "PackagePageUnarchiveMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageUnarchiveMutation(\n  $name: String!\n) {\n  registryUnarchivePackage(name: $name) {\n    id\n    archived\n  }\n}\n"
  }
};
})();

(node as any).hash = "1eaacb1a9bc62d8398bc11f8b04cd75b";

export default node;
