/**
 * @generated SignedSource<<2049f3b956972e4258deb71b036963c9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type wafMakePermanentMutation$variables = {
  name: string;
};
export type wafMakePermanentMutation$data = {
  readonly wafMakeBlockPermanent: {
    readonly expiresAt: string | null | undefined;
    readonly id: string;
  };
};
export type wafMakePermanentMutation = {
  response: wafMakePermanentMutation$data;
  variables: wafMakePermanentMutation$variables;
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
    "concreteType": "WafBlock",
    "kind": "LinkedField",
    "name": "wafMakeBlockPermanent",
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
        "name": "expiresAt",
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
    "name": "wafMakePermanentMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "wafMakePermanentMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "e28aca96bc656540d2baa4ba64b866c5",
    "id": null,
    "metadata": {},
    "name": "wafMakePermanentMutation",
    "operationKind": "mutation",
    "text": "mutation wafMakePermanentMutation(\n  $name: String!\n) {\n  wafMakeBlockPermanent(name: $name) {\n    id\n    expiresAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "1769c77bbfed4f0f4240a2fdeec24ea9";

export default node;
