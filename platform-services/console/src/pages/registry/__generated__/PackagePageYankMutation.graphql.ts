/**
 * @generated SignedSource<<be450e62f22e2c4c905fdc22075c414f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageYankMutation$variables = {
  id: string;
  reason?: string | null | undefined;
};
export type PackagePageYankMutation$data = {
  readonly registryYankVersion: {
    readonly id: string;
    readonly yanked: {
      readonly at: string;
      readonly by: string;
      readonly reason: string | null | undefined;
    } | null | undefined;
  };
};
export type PackagePageYankMutation = {
  response: PackagePageYankMutation$data;
  variables: PackagePageYankMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "reason"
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
      },
      {
        "kind": "Variable",
        "name": "reason",
        "variableName": "reason"
      }
    ],
    "concreteType": "RegistryVersion",
    "kind": "LinkedField",
    "name": "registryYankVersion",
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
    "name": "PackagePageYankMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageYankMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "4d88e5e46ebee655d87a5a6fd1253317",
    "id": null,
    "metadata": {},
    "name": "PackagePageYankMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageYankMutation(\n  $id: ID!\n  $reason: String\n) {\n  registryYankVersion(id: $id, reason: $reason) {\n    id\n    yanked {\n      at\n      by\n      reason\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "15fb055ae3bebf4b5c8513f7f04f0414";

export default node;
