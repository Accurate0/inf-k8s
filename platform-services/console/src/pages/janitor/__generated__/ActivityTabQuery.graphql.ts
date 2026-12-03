/**
 * @generated SignedSource<<f239f7231d3f149cdbf1cdee48d003a2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ActivityTabQuery$variables = Record<PropertyKey, never>;
export type ActivityTabQuery$data = {
  readonly janitorEvaluations: ReadonlyArray<{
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
  }> | null | undefined;
  readonly janitorHealth: ReadonlyArray<{
    readonly error: string | null | undefined;
    readonly healthy: boolean;
    readonly service: string;
  }> | null | undefined;
};
export type ActivityTabQuery = {
  response: ActivityTabQuery$data;
  variables: ActivityTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "concreteType": "JanitorServiceHealth",
  "kind": "LinkedField",
  "name": "janitorHealth",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "service",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "healthy",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "error",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "timestamp",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "eventKind",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "eventKey",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "elapsedMs",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "JanitorMatchedRule",
  "kind": "LinkedField",
  "name": "matchedRules",
  "plural": true,
  "selections": [
    (v5/*:: as any*/),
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
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v7/*:: as any*/)
  ],
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v7/*:: as any*/),
    (v10/*:: as any*/)
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ActivityTabQuery",
    "selections": [
      (v0/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "JanitorEvaluation",
        "kind": "LinkedField",
        "name": "janitorEvaluations",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v6/*:: as any*/),
          (v8/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequest",
            "plural": false,
            "selections": [
              (v9/*:: as any*/),
              (v8/*:: as any*/)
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
              (v5/*:: as any*/)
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
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ActivityTabQuery",
    "selections": [
      (v0/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "JanitorEvaluation",
        "kind": "LinkedField",
        "name": "janitorEvaluations",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v6/*:: as any*/),
          (v11/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoPullRequest",
            "kind": "LinkedField",
            "name": "pullRequest",
            "plural": false,
            "selections": [
              (v9/*:: as any*/),
              (v11/*:: as any*/),
              (v10/*:: as any*/)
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
              (v5/*:: as any*/),
              (v10/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "e093d9f880b158a43e463974bf75d5b6",
    "id": null,
    "metadata": {},
    "name": "ActivityTabQuery",
    "operationKind": "query",
    "text": "query ActivityTabQuery {\n  janitorHealth {\n    service\n    healthy\n    error\n  }\n  janitorEvaluations {\n    timestamp\n    eventKind\n    eventKey\n    elapsedMs\n    matchedRules {\n      name\n      dryRun\n      actions {\n        action\n        ran\n      }\n    }\n    repository {\n      fullName\n      id\n    }\n    pullRequest {\n      number\n      repository {\n        fullName\n        id\n      }\n      id\n    }\n    fluxApp {\n      name\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "3629456c20191b0e29ebc33a94b8770c";

export default node;
