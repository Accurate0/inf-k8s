/**
 * @generated SignedSource<<043364a20f4cee33db3a1388c793860f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TokensTabRevokeMutation$variables = {
  id: string;
};
export type TokensTabRevokeMutation$data = {
  readonly registryRevokePublishToken: {
    readonly id: string;
    readonly revokedAt: string | null | undefined;
  };
};
export type TokensTabRevokeMutation = {
  response: TokensTabRevokeMutation$data;
  variables: TokensTabRevokeMutation$variables;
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
    "concreteType": "RegistryPublishToken",
    "kind": "LinkedField",
    "name": "registryRevokePublishToken",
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
        "name": "revokedAt",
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
    "name": "TokensTabRevokeMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TokensTabRevokeMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "9a8594ecb86c6fda9265f95c0dad0c7c",
    "id": null,
    "metadata": {},
    "name": "TokensTabRevokeMutation",
    "operationKind": "mutation",
    "text": "mutation TokensTabRevokeMutation(\n  $id: ID!\n) {\n  registryRevokePublishToken(id: $id) {\n    id\n    revokedAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "6df395a297a1542b947581e845af60fd";

export default node;
