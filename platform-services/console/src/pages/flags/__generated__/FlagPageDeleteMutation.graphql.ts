/**
 * @generated SignedSource<<c9703eed90ad1c512e1c950047448752>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FlagPageDeleteMutation$variables = {
  key: string;
};
export type FlagPageDeleteMutation$data = {
  readonly featureFlagsDeleteFlag: string;
};
export type FlagPageDeleteMutation = {
  response: FlagPageDeleteMutation$data;
  variables: FlagPageDeleteMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "key"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "key",
        "variableName": "key"
      }
    ],
    "kind": "ScalarField",
    "name": "featureFlagsDeleteFlag",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "FlagPageDeleteMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "FlagPageDeleteMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "4b5b7b46b99bfc3d9f3ba288475fc43e",
    "id": null,
    "metadata": {},
    "name": "FlagPageDeleteMutation",
    "operationKind": "mutation",
    "text": "mutation FlagPageDeleteMutation(\n  $key: String!\n) {\n  featureFlagsDeleteFlag(key: $key)\n}\n"
  }
};
})();

(node as any).hash = "a4baec3d6c6dcb24c528e5bb262fc040";

export default node;
