/**
 * @generated SignedSource<<19453b86bf51355708bb9432345a876e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type wafAddAllowlistMutation$variables = {
  cidr: string;
  note?: string | null | undefined;
};
export type wafAddAllowlistMutation$data = {
  readonly wafAddAllowlist: {
    readonly manual: ReadonlyArray<{
      readonly id: string;
    }>;
  };
};
export type wafAddAllowlistMutation = {
  response: wafAddAllowlistMutation$data;
  variables: wafAddAllowlistMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "cidr"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "note"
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
      },
      {
        "kind": "Variable",
        "name": "note",
        "variableName": "note"
      }
    ],
    "concreteType": "WafAllowlist",
    "kind": "LinkedField",
    "name": "wafAddAllowlist",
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
    "name": "wafAddAllowlistMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "wafAddAllowlistMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "0ca5431c9f55dca6ce7e09ea556f58b3",
    "id": null,
    "metadata": {},
    "name": "wafAddAllowlistMutation",
    "operationKind": "mutation",
    "text": "mutation wafAddAllowlistMutation(\n  $cidr: String!\n  $note: String\n) {\n  wafAddAllowlist(cidr: $cidr, note: $note) {\n    manual {\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8cb1f109cbe944706278d475ef81c277";

export default node;
