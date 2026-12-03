/**
 * @generated SignedSource<<75486dbfb9ae0f525730199ea15d1344>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type HistoryTabQuery$variables = {
  name: string;
};
export type HistoryTabQuery$data = {
  readonly fluxApp: {
    readonly history: ReadonlyArray<{
      readonly author: string | null | undefined;
      readonly committedAt: string | null | undefined;
      readonly kind: string;
      readonly live: boolean | null | undefined;
      readonly sha: string;
      readonly title: string;
      readonly url: string;
    }> | null | undefined;
    readonly janitorEvaluations: ReadonlyArray<{
      readonly eventKey: string;
      readonly eventKind: string;
      readonly matchedRules: ReadonlyArray<{
        readonly dryRun: boolean;
        readonly name: string;
      }>;
      readonly timestamp: string;
    }>;
  } | null | undefined;
};
export type HistoryTabQuery = {
  response: HistoryTabQuery$data;
  variables: HistoryTabQuery$variables;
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
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v2 = {
  "alias": null,
  "args": [
    {
      "kind": "Literal",
      "name": "limit",
      "value": 40
    }
  ],
  "concreteType": "FluxAppChange",
  "kind": "LinkedField",
  "name": "history",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "sha",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "title",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "author",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "committedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "url",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "kind",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "live",
      "storageKey": null
    }
  ],
  "storageKey": "history(limit:40)"
},
v3 = {
  "alias": null,
  "args": null,
  "concreteType": "JanitorEvaluation",
  "kind": "LinkedField",
  "name": "janitorEvaluations",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "timestamp",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "eventKind",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "eventKey",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "JanitorMatchedRule",
      "kind": "LinkedField",
      "name": "matchedRules",
      "plural": true,
      "selections": [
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
          "name": "dryRun",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "HistoryTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "HistoryTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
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
    ]
  },
  "params": {
    "cacheID": "7171dcc0dd75e6df5d4160c702259068",
    "id": null,
    "metadata": {},
    "name": "HistoryTabQuery",
    "operationKind": "query",
    "text": "query HistoryTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    history(limit: 40) {\n      sha\n      title\n      author\n      committedAt\n      url\n      kind\n      live\n    }\n    janitorEvaluations {\n      timestamp\n      eventKind\n      eventKey\n      matchedRules {\n        name\n        dryRun\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "af02a45ebfae4f5b005ecfff7a5e6b5f";

export default node;
