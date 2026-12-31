/**
 * @generated SignedSource<<58e3de6a1934e3c08a3bbac9b988b457>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationTrigger = "ALERT_FIRING" | "ALERT_RESOLVED" | "APP_LIVE" | "COMMIT_PUSHED" | "PR_CLOSED" | "PR_OPENED" | "RELEASE_CREATED" | "TASK_ASSIGNED" | "TASK_CREATED" | "TASK_LINKED" | "TASK_LIVE" | "TASK_RELATED" | "TASK_STATUS" | "TASK_TRANSITION" | "%future added value";
export type AutomationsTabQuery$variables = {
  board: string;
};
export type AutomationsTabQuery$data = {
  readonly tasksAutomationTriggers: ReadonlyArray<{
    readonly description: string;
    readonly fields: ReadonlyArray<{
      readonly description: string;
      readonly example: string;
      readonly path: string;
      readonly values: ReadonlyArray<string> | null | undefined;
    }>;
    readonly trigger: TasksAutomationTrigger;
  }> | null | undefined;
  readonly tasksAutomations: ReadonlyArray<{
    readonly actions: unknown;
    readonly conditions: unknown;
    readonly createdBy: string;
    readonly enabled: boolean;
    readonly id: string;
    readonly key: string | null | undefined;
    readonly lastRunAt: string | null | undefined;
    readonly name: string;
    readonly runCount: number;
    readonly slug: string;
    readonly trigger: TasksAutomationTrigger;
  }> | null | undefined;
};
export type AutomationsTabQuery = {
  response: AutomationsTabQuery$data;
  variables: AutomationsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "board"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "trigger",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "description",
  "storageKey": null
},
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "board",
        "variableName": "board"
      }
    ],
    "concreteType": "TasksAutomation",
    "kind": "LinkedField",
    "name": "tasksAutomations",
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
        "name": "slug",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "enabled",
        "storageKey": null
      },
      (v1/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "key",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "conditions",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "actions",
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
        "name": "lastRunAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "runCount",
        "storageKey": null
      }
    ],
    "storageKey": null
  },
  {
    "alias": null,
    "args": null,
    "concreteType": "TasksAutomationTriggerInfo",
    "kind": "LinkedField",
    "name": "tasksAutomationTriggers",
    "plural": true,
    "selections": [
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksAutomationField",
        "kind": "LinkedField",
        "name": "fields",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "path",
            "storageKey": null
          },
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "example",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "values",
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
    "name": "AutomationsTabQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationsTabQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "ab5fcddf16b19523c2223c588b15bf46",
    "id": null,
    "metadata": {},
    "name": "AutomationsTabQuery",
    "operationKind": "query",
    "text": "query AutomationsTabQuery(\n  $board: String!\n) {\n  tasksAutomations(board: $board) {\n    id\n    name\n    slug\n    enabled\n    trigger\n    key\n    conditions\n    actions\n    createdBy\n    lastRunAt\n    runCount\n  }\n  tasksAutomationTriggers {\n    trigger\n    description\n    fields {\n      path\n      description\n      example\n      values\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "ba8d863dd39ec8edb8e905571b894bf1";

export default node;
