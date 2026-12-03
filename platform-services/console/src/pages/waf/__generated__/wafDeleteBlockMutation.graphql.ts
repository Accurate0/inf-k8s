/**
 * @generated SignedSource<<766b0d876f94c5cb6d702b728fddaa3e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type wafDeleteBlockMutation$variables = {
  name: string;
};
export type wafDeleteBlockMutation$data = {
  readonly wafDeleteBlock: string;
};
export type wafDeleteBlockMutation = {
  response: wafDeleteBlockMutation$data;
  variables: wafDeleteBlockMutation$variables;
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
    "kind": "ScalarField",
    "name": "wafDeleteBlock",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "wafDeleteBlockMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "wafDeleteBlockMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "836e5d170488cf5bbb99110b60337e1f",
    "id": null,
    "metadata": {},
    "name": "wafDeleteBlockMutation",
    "operationKind": "mutation",
    "text": "mutation wafDeleteBlockMutation(\n  $name: String!\n) {\n  wafDeleteBlock(name: $name)\n}\n"
  }
};
})();

(node as any).hash = "cbb74b4142661b2f0b5631d75a0b5df9";

export default node;
