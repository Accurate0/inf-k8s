/**
 * @generated SignedSource<<f169c0cacba186232a7baf55d70532d2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type wafRemoveAllowlistMutation$variables = {
  cidr: string;
};
export type wafRemoveAllowlistMutation$data = {
  readonly wafRemoveAllowlist: {
    readonly manual: ReadonlyArray<{
      readonly id: string;
    }>;
  };
};
export type wafRemoveAllowlistMutation = {
  response: wafRemoveAllowlistMutation$data;
  variables: wafRemoveAllowlistMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "cidr"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "cidr",
        "variableName": "cidr"
      }
    ],
    "concreteType": "WafAllowlist",
    "kind": "LinkedField",
    "name": "wafRemoveAllowlist",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "WafAllowlistEntry",
        "kind": "LinkedField",
        "name": "manual",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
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
    "name": "wafRemoveAllowlistMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "wafRemoveAllowlistMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "b185fe83cb80cf8e973a34835016f647",
    "id": null,
    "metadata": {},
    "name": "wafRemoveAllowlistMutation",
    "operationKind": "mutation",
    "text": "mutation wafRemoveAllowlistMutation(\n  $cidr: String!\n) {\n  wafRemoveAllowlist(cidr: $cidr) {\n    manual {\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "4776e1be61ffa6142791695f9222f91d";

export default node;
