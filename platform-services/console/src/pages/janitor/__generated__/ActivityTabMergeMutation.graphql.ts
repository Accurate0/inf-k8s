/**
 * @generated SignedSource<<ab0d8aaa731c6b6226d623ce0ddb1946>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ActivityTabMergeMutation$variables = Record<PropertyKey, never>;
export type ActivityTabMergeMutation$data = {
  readonly janitorMergeQueued: boolean;
};
export type ActivityTabMergeMutation = {
  response: ActivityTabMergeMutation$data;
  variables: ActivityTabMergeMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "janitorMergeQueued",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ActivityTabMergeMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ActivityTabMergeMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "c68c8660c312a2ecbd7792c2c5a28835",
    "id": null,
    "metadata": {},
    "name": "ActivityTabMergeMutation",
    "operationKind": "mutation",
    "text": "mutation ActivityTabMergeMutation {\n  janitorMergeQueued\n}\n"
  }
};
})();

(node as any).hash = "6550646cf865172d555a9a9b57dd06f4";

export default node;
