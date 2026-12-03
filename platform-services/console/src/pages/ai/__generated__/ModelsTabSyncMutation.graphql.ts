/**
 * @generated SignedSource<<a096b0d4ca2ccdd278ae1d865f249de2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ModelsTabSyncMutation$variables = Record<PropertyKey, never>;
export type ModelsTabSyncMutation$data = {
  readonly aiGatewaySyncPrices: number;
};
export type ModelsTabSyncMutation = {
  response: ModelsTabSyncMutation$data;
  variables: ModelsTabSyncMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "aiGatewaySyncPrices",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ModelsTabSyncMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ModelsTabSyncMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "62ec9443d91d554be69db19ab8d36a02",
    "id": null,
    "metadata": {},
    "name": "ModelsTabSyncMutation",
    "operationKind": "mutation",
    "text": "mutation ModelsTabSyncMutation {\n  aiGatewaySyncPrices\n}\n"
  }
};
})();

(node as any).hash = "bb26ae148c85d7279e0b7ace74dc9207";

export default node;
