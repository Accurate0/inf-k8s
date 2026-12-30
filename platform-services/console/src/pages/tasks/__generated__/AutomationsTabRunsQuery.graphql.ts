/**
 * @generated SignedSource<<bbdf7b907af0e4ff7359e0d1a8aef98c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationRunStatus = "APPLIED" | "FAILED" | "SKIPPED" | "%future added value";
export type AutomationsTabRunsQuery$variables = {
  id: string;
};
export type AutomationsTabRunsQuery$data = {
  readonly tasksAutomation: {
    readonly runs: ReadonlyArray<{
      readonly actions: unknown;
      readonly createdAt: string;
      readonly error: string | null | undefined;
      readonly event: {
        readonly summary: string;
      } | null | undefined;
      readonly id: string;
      readonly status: TasksAutomationRunStatus;
      readonly tasks: ReadonlyArray<{
        readonly ref: string;
        readonly title: string;
      }>;
    }>;
  } | null | undefined;
};
export type AutomationsTabRunsQuery = {
  response: AutomationsTabRunsQuery$data;
  variables: AutomationsTabRunsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "id"
  }
],
v2 = [
  {
    "kind": "Literal",
    "name": "first",
    "value": 20
  }
],
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "error",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "actions",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "summary",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "AutomationsTabRunsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksAutomation",
        "kind": "LinkedField",
        "name": "tasksAutomation",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": (v2/*:: as any*/),
            "concreteType": "TasksAutomationRun",
            "kind": "LinkedField",
            "name": "runs",
            "plural": true,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "TasksTask",
                "kind": "LinkedField",
                "name": "tasks",
                "plural": true,
                "selections": [
                  (v8/*:: as any*/),
                  (v9/*:: as any*/)
                ],
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "concreteType": "TasksAutomationEvent",
                "kind": "LinkedField",
                "name": "event",
                "plural": false,
                "selections": [
                  (v10/*:: as any*/)
                ],
                "storageKey": null
              }
            ],
            "storageKey": "runs(first:20)"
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
    "name": "AutomationsTabRunsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksAutomation",
        "kind": "LinkedField",
        "name": "tasksAutomation",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": (v2/*:: as any*/),
            "concreteType": "TasksAutomationRun",
            "kind": "LinkedField",
            "name": "runs",
            "plural": true,
            "selections": [
              (v3/*:: as any*/),
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "TasksTask",
                "kind": "LinkedField",
                "name": "tasks",
                "plural": true,
                "selections": [
                  (v8/*:: as any*/),
                  (v9/*:: as any*/),
                  (v3/*:: as any*/)
                ],
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "concreteType": "TasksAutomationEvent",
                "kind": "LinkedField",
                "name": "event",
                "plural": false,
                "selections": [
                  (v10/*:: as any*/),
                  (v3/*:: as any*/)
                ],
                "storageKey": null
              }
            ],
            "storageKey": "runs(first:20)"
          },
          (v3/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "a37a35ae8499d672c043085fe94c7b71",
    "id": null,
    "metadata": {},
    "name": "AutomationsTabRunsQuery",
    "operationKind": "query",
    "text": "query AutomationsTabRunsQuery(\n  $id: ID!\n) {\n  tasksAutomation(id: $id) {\n    runs(first: 20) {\n      id\n      status\n      error\n      actions\n      createdAt\n      tasks {\n        ref\n        title\n        id\n      }\n      event {\n        summary\n        id\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "2cc333c4909827ea4df0457679f2e5a6";

export default node;
