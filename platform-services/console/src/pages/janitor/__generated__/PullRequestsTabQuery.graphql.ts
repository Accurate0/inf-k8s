/**
 * @generated SignedSource<<aab7454a70e2b089f34a8a6a45f65b28>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PullRequestsTabQuery$variables = Record<PropertyKey, never>;
export type PullRequestsTabQuery$data = {
  readonly janitorRepositories: ReadonlyArray<{
    readonly fullName: string;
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
      readonly statuses: ReadonlyArray<{
        readonly context: string;
        readonly description: string | null | undefined;
        readonly state: string;
        readonly url: string | null | undefined;
      }> | null | undefined;
      readonly title: string;
      readonly url: string;
    }> | null | undefined;
    readonly url: string;
  }> | null | undefined;
};
export type PullRequestsTabQuery = {
  response: PullRequestsTabQuery$data;
  variables: PullRequestsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": [
    {
      "kind": "Literal",
      "name": "limit",
      "value": 50
    },
    {
      "kind": "Literal",
      "name": "state",
      "value": "OPEN"
    }
  ],
  "concreteType": "ForgejoPullRequest",
  "kind": "LinkedField",
  "name": "pullRequests",
  "plural": true,
  "selections": [
    (v2/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "number",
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
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "headRef",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "labels",
      "storageKey": null
    },
    {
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
        (v1/*:: as any*/)
      ],
      "storageKey": null
    },
    {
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
    }
  ],
  "storageKey": "pullRequests(limit:50,state:\"OPEN\")"
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "PullRequestsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "ForgejoRepository",
        "kind": "LinkedField",
        "name": "janitorRepositories",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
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
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "PullRequestsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "ForgejoRepository",
        "kind": "LinkedField",
        "name": "janitorRepositories",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v3/*:: as any*/),
          (v2/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "8f52f9fab8dbfe4c795c45fccfa3aa59",
    "id": null,
    "metadata": {},
    "name": "PullRequestsTabQuery",
    "operationKind": "query",
    "text": "query PullRequestsTabQuery {\n  janitorRepositories {\n    fullName\n    url\n    pullRequests(state: OPEN, limit: 50) {\n      id\n      number\n      title\n      author\n      url\n      headRef\n      labels\n      statuses {\n        context\n        state\n        description\n        url\n      }\n      janitorEvaluations {\n        timestamp\n        matchedRules {\n          name\n          dryRun\n          actions {\n            action\n            ran\n          }\n        }\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "4b86b07f8f2f0f05eb6d72a4cd869ced";

export default node;
