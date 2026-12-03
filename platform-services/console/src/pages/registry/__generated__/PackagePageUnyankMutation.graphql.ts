/**
 * @generated SignedSource<<cd0de1e065dd88e207acf0a84f2fd45f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageUnyankMutation$variables = {
  id: string;
};
export type PackagePageUnyankMutation$data = {
  readonly registryUnyankVersion: {
    readonly id: string;
    readonly yanked: {
      readonly at: string;
      readonly by: string;
      readonly reason: string | null | undefined;
    } | null | undefined;
  };
};
export type PackagePageUnyankMutation = {
  response: PackagePageUnyankMutation$data;
  variables: PackagePageUnyankMutation$variables;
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
    "concreteType": "RegistryVersion",
    "kind": "LinkedField",
    "name": "registryUnyankVersion",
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
        "concreteType": "RegistryYanked",
        "kind": "LinkedField",
        "name": "yanked",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "at",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "by",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "reason",
            "storageKey": null
          }
        ],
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
    "name": "PackagePageUnyankMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageUnyankMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "4807cf88ddd98d227e6034807714632d",
    "id": null,
    "metadata": {},
    "name": "PackagePageUnyankMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageUnyankMutation(\n  $id: ID!\n) {\n  registryUnyankVersion(id: $id) {\n    id\n    yanked {\n      at\n      by\n      reason\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "34878596087642183bbddccc4cf42f51";

export default node;
