/**
 * @generated SignedSource<<25338af0bdb7d7d95ffef5530fcf4efa>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PullsTabQuery$variables = {
  name: string;
};
export type PullsTabQuery$data = {
  readonly fluxApp: {
    readonly pullRequests: ReadonlyArray<{
      readonly author: string | null | undefined;
      readonly headRef: string | null | undefined;
      readonly id: string;
      readonly janitorEvaluations: ReadonlyArray<{
        readonly matchedRules: ReadonlyArray<{
          readonly actions: ReadonlyArray<{
            readonly action: string;
            readonly ran: boolean;
          }>;
          readonly dryRun: boolean;
          readonly name: string;
        }>;
        readonly timestamp: string;
      }>;
      readonly labels: ReadonlyArray<string>;
      readonly number: number;
      readonly repository: {
        readonly fullName: string;
      };
      readonly statuses: ReadonlyArray<{
        readonly context: string;
        readonly description: string | null | undefined;
        readonly state: string;
        readonly url: string | null | undefined;
      }> | null | undefined;
      readonly title: string;
      readonly url: string;
    }> | null | undefined;
  } | null | undefined;
};
export type PullsTabQuery = {
  response: PullsTabQuery$data;
  variables: PullsTabQuery$variables;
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
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "author",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "headRef",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "labels",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoCommitStatus",
  "kind": "LinkedField",
  "name": "statuses",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "context",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "state",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "description",
      "storageKey": null
    },
    (v6/*:: as any*/)
  ],
  "storageKey": null
},
v11 = {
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
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "JanitorRuleAction",
          "kind": "LinkedField",
          "name": "actions",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "action",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "ran",
              "storageKey": null
            }
          ],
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
    "name": "PullsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequests",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              (v8/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "ForgejoRepository",
                "kind": "LinkedField",
                "name": "repository",
                "plural": false,
                "selections": [
                  (v9/*:: as any*/)
                ],
                "storageKey": null
              },
              (v10/*:: as any*/),
              (v11/*:: as any*/)
            ],
            "storageKey": null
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PullsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequests",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              (v8/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "ForgejoRepository",
                "kind": "LinkedField",
                "name": "repository",
                "plural": false,
                "selections": [
                  (v9/*:: as any*/),
                  (v2/*:: as any*/)
                ],
                "storageKey": null
              },
              (v10/*:: as any*/),
              (v11/*:: as any*/)
            ],
            "storageKey": null
          },
          (v2/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "5b915a9c76733d73bba9e788e4eb6900",
    "id": null,
    "metadata": {},
    "name": "PullsTabQuery",
    "operationKind": "query",
    "text": "query PullsTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    pullRequests {\n      id\n      number\n      title\n      author\n      url\n      headRef\n      labels\n      repository {\n        fullName\n        id\n      }\n      statuses {\n        context\n        state\n        description\n        url\n      }\n      janitorEvaluations {\n        timestamp\n        matchedRules {\n          name\n          dryRun\n          actions {\n            action\n            ran\n          }\n        }\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "c9262594ba766d1fcb3f0a9489211ce3";

export default node;
