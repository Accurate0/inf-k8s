/**
 * @generated SignedSource<<f160d5b9faee97e9da5d0ade69db3b55>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type WafBlockChange = "CREATED" | "REMOVED" | "UPDATED" | "%future added value";
export type BlocksTabSubscription$variables = Record<PropertyKey, never>;
export type BlocksTabSubscription$data = {
  readonly wafBlocks: {
    readonly block: {
      readonly enforced: boolean;
      readonly expiresAt: string | null | undefined;
      readonly id: string;
      readonly strikes: number;
    };
    readonly change: WafBlockChange;
  };
};
export type BlocksTabSubscription = {
  response: BlocksTabSubscription$data;
  variables: BlocksTabSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "WafBlockEvent",
    "kind": "LinkedField",
    "name": "wafBlocks",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "change",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafBlock",
        "kind": "LinkedField",
        "name": "block",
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
            "name": "enforced",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "strikes",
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
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "BlocksTabSubscription",
    "selections": (v0/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "BlocksTabSubscription",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "5d5565d46313dc0e6dec08ce1f8174c6",
    "id": null,
    "metadata": {},
    "name": "BlocksTabSubscription",
    "operationKind": "subscription",
    "text": "subscription BlocksTabSubscription {\n  wafBlocks {\n    change\n    block {\n      id\n      enforced\n      strikes\n      expiresAt\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "55cd7ba699e66b74ae9b22309c8152ed";

export default node;
