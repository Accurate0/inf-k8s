/**
 * @generated SignedSource<<0efc41396bb8d3795a5926c9b7783e6d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ChangesTabQuery$variables = Record<PropertyKey, never>;
export type ChangesTabQuery$data = {
  readonly graphSupergraph: {
    readonly changes: ReadonlyArray<{
      readonly added: ReadonlyArray<string>;
      readonly changed: ReadonlyArray<string>;
      readonly commit: {
        readonly author: string | null | undefined;
        readonly committedAt: string | null | undefined;
        readonly sha: string;
        readonly title: string | null | undefined;
        readonly url: string;
      };
      readonly removed: ReadonlyArray<string>;
    }>;
  } | null | undefined;
};
export type ChangesTabQuery = {
  response: ChangesTabQuery$data;
  variables: ChangesTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "kind": "Literal",
    "name": "limit",
    "value": 15
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "added",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "removed",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "changed",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sha",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "author",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "committedAt",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ChangesTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphSupergraph",
        "kind": "LinkedField",
        "name": "graphSupergraph",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": (v0/*:: as any*/),
            "concreteType": "GraphSchemaChange",
            "kind": "LinkedField",
            "name": "changes",
            "plural": true,
            "selections": [
              (v1/*:: as any*/),
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "ForgejoCommit",
                "kind": "LinkedField",
                "name": "commit",
                "plural": false,
                "selections": [
                  (v4/*:: as any*/),
                  (v5/*:: as any*/),
                  (v6/*:: as any*/),
                  (v7/*:: as any*/),
                  (v8/*:: as any*/)
                ],
                "storageKey": null
              }
            ],
            "storageKey": "changes(limit:15)"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ChangesTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphSupergraph",
        "kind": "LinkedField",
        "name": "graphSupergraph",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": (v0/*:: as any*/),
            "concreteType": "GraphSchemaChange",
            "kind": "LinkedField",
            "name": "changes",
            "plural": true,
            "selections": [
              (v1/*:: as any*/),
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "ForgejoCommit",
                "kind": "LinkedField",
                "name": "commit",
                "plural": false,
                "selections": [
                  (v4/*:: as any*/),
                  (v5/*:: as any*/),
                  (v6/*:: as any*/),
                  (v7/*:: as any*/),
                  (v8/*:: as any*/),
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
            "storageKey": "changes(limit:15)"
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "3ad0f15373a840da7c9050d9b98f84a3",
    "id": null,
    "metadata": {},
    "name": "ChangesTabQuery",
    "operationKind": "query",
    "text": "query ChangesTabQuery {\n  graphSupergraph {\n    changes(limit: 15) {\n      added\n      removed\n      changed\n      commit {\n        sha\n        title\n        author\n        committedAt\n        url\n        id\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "678e52afa1ae704a1713723dcdf4773a";

export default node;
