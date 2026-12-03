/**
 * @generated SignedSource<<6ea79bcf126db4dfc9c29f6f28620eae>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ActivityTabCronMutation$variables = Record<PropertyKey, never>;
export type ActivityTabCronMutation$data = {
  readonly janitorRunCron: boolean;
};
export type ActivityTabCronMutation = {
  response: ActivityTabCronMutation$data;
  variables: ActivityTabCronMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "janitorRunCron",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ActivityTabCronMutation",
    "selections": (v0/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ActivityTabCronMutation",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "a481f496fe226cc0fae6f99121ddbd2a",
    "id": null,
    "metadata": {},
    "name": "ActivityTabCronMutation",
    "operationKind": "mutation",
    "text": "mutation ActivityTabCronMutation {\n  janitorRunCron\n}\n"
  }
};
})();

(node as any).hash = "7a874b0881e0f191af04b023ead4ca84";

export default node;
