/**
 * @generated SignedSource<<f27f365ccd772648482fb5565e1c219e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagePageRemovePublisherMutation$variables = {
  id: string;
};
export type PackagePageRemovePublisherMutation$data = {
  readonly registryDeleteTrustedPublisher: string;
};
export type PackagePageRemovePublisherMutation = {
  response: PackagePageRemovePublisherMutation$data;
  variables: PackagePageRemovePublisherMutation$variables;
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
    "kind": "ScalarField",
    "name": "registryDeleteTrustedPublisher",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PackagePageRemovePublisherMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageRemovePublisherMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "a81145e7e833f49e489834cbb3f0d1e5",
    "id": null,
    "metadata": {},
    "name": "PackagePageRemovePublisherMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageRemovePublisherMutation(\n  $id: ID!\n) {\n  registryDeleteTrustedPublisher(id: $id)\n}\n"
  }
};
})();

(node as any).hash = "26550a49600c35db3f3e26386b260020";

export default node;
