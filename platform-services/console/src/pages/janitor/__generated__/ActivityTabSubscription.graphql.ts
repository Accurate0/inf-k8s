/**
 * @generated SignedSource<<35ac47fc282cdae5ba767819b6b791c4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ActivityTabSubscription$variables = Record<PropertyKey, never>;
export type ActivityTabSubscription$data = {
  readonly janitorEvaluations: {
    readonly elapsedMs: number;
    readonly eventKey: string;
    readonly eventKind: string;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly matchedRules: ReadonlyArray<{
      readonly actions: ReadonlyArray<{
        readonly action: string;
        readonly ran: boolean;
      }>;
      readonly dryRun: boolean;
      readonly name: string;
    }>;
    readonly pullRequest: {
      readonly number: number;
      readonly repository: {
        readonly fullName: string;
      };
    } | null | undefined;
    readonly repository: {
      readonly fullName: string;
    } | null | undefined;
    readonly timestamp: string;
  };
};
export type ActivityTabSubscription = {
  response: ActivityTabSubscription$data;
  variables: ActivityTabSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "timestamp",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "eventKind",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "eventKey",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "elapsedMs",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "concreteType": "JanitorMatchedRule",
  "kind": "LinkedField",
  "name": "matchedRules",
  "plural": true,
  "selections": [
    (v4/*:: as any*/),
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
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v6/*:: as any*/)
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v6/*:: as any*/),
    (v9/*:: as any*/)
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ActivityTabSubscription",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "JanitorEvaluation",
        "kind": "LinkedField",
        "name": "janitorEvaluations",
        "plural": false,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v5/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequest",
            "plural": false,
            "selections": [
              (v8/*:: as any*/),
              (v7/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApp",
            "plural": false,
            "selections": [
              (v4/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ActivityTabSubscription",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "JanitorEvaluation",
        "kind": "LinkedField",
        "name": "janitorEvaluations",
        "plural": false,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v5/*:: as any*/),
          (v10/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequest",
            "plural": false,
            "selections": [
              (v8/*:: as any*/),
              (v10/*:: as any*/),
              (v9/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApp",
            "plural": false,
            "selections": [
              (v4/*:: as any*/),
              (v9/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "ba0b6aa6880e0a15b0f9202ea77c9545",
    "id": null,
    "metadata": {},
    "name": "ActivityTabSubscription",
    "operationKind": "subscription",
    "text": "subscription ActivityTabSubscription {\n  janitorEvaluations {\n    timestamp\n    eventKind\n    eventKey\n    elapsedMs\n    matchedRules {\n      name\n      dryRun\n      actions {\n        action\n        ran\n      }\n    }\n    repository {\n      fullName\n      id\n    }\n    pullRequest {\n      number\n      repository {\n        fullName\n        id\n      }\n      id\n    }\n    fluxApp {\n      name\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "bc989e3a55534bfe2cfbf78e86fb08ae";

export default node;
