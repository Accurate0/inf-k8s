/**
 * @generated SignedSource<<c08408e0506870832e7883775f2cf21f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type BlocksTabQuery$variables = {
  query?: string | null | undefined;
};
export type BlocksTabQuery$data = {
  readonly wafBlocks: {
    readonly blocks: ReadonlyArray<{
      readonly automatic: boolean;
      readonly cidr: string;
      readonly createdAt: string | null | undefined;
      readonly createdBy: string | null | undefined;
      readonly enforced: boolean;
      readonly expiresAt: string | null | undefined;
      readonly gateway: string;
      readonly id: string;
      readonly name: string;
      readonly reason: string | null | undefined;
      readonly strikes: number;
    }>;
    readonly conflicts: ReadonlyArray<{
      readonly message: string;
      readonly source: string;
    }>;
  } | null | undefined;
};
export type BlocksTabQuery = {
  response: BlocksTabQuery$data;
  variables: BlocksTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "query"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "query",
        "variableName": "query"
      }
    ],
    "concreteType": "WafBlocks",
    "kind": "LinkedField",
    "name": "wafBlocks",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "WafBlock",
        "kind": "LinkedField",
        "name": "blocks",
        "plural": true,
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
            "name": "name",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "cidr",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "gateway",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "reason",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "createdBy",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "automatic",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "createdAt",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "expiresAt",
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
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafConflict",
        "kind": "LinkedField",
        "name": "conflicts",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "source",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "message",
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
    "name": "BlocksTabQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "BlocksTabQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "9ce4c97e7dd13a1bc3db4fca1cece7fc",
    "id": null,
    "metadata": {},
    "name": "BlocksTabQuery",
    "operationKind": "query",
    "text": "query BlocksTabQuery(\n  $query: String\n) {\n  wafBlocks(query: $query) {\n    blocks {\n      id\n      name\n      cidr\n      gateway\n      reason\n      createdBy\n      automatic\n      createdAt\n      expiresAt\n      enforced\n      strikes\n    }\n    conflicts {\n      source\n      message\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1d6f74d424c43f9a971c1fa241fbfd79";

export default node;
