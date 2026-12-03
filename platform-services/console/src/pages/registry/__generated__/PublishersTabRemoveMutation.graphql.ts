/**
 * @generated SignedSource<<5371032cee80dc0c4cd0e5d9324b0c94>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublishersTabRemoveMutation$variables = {
  id: string;
};
export type PublishersTabRemoveMutation$data = {
  readonly registryDeleteTrustedPublisher: string;
};
export type PublishersTabRemoveMutation = {
  response: PublishersTabRemoveMutation$data;
  variables: PublishersTabRemoveMutation$variables;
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
    "name": "PublishersTabRemoveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PublishersTabRemoveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "2757430e6f8635effd3d5e3e6f1625b7",
    "id": null,
    "metadata": {},
    "name": "PublishersTabRemoveMutation",
    "operationKind": "mutation",
    "text": "mutation PublishersTabRemoveMutation(\n  $id: ID!\n) {\n  registryDeleteTrustedPublisher(id: $id)\n}\n"
  }
};
})();

(node as any).hash = "c63f52cff2b414cad0eb8191a6d3b941";

export default node;
