/**
 * @generated SignedSource<<099c5544cb24a800ccf350472c86bac4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationRunStatus = "APPLIED" | "FAILED" | "SKIPPED" | "%future added value";
export type TasksAutomationTrigger = "ALERT_FIRING" | "ALERT_RESOLVED" | "APP_LIVE" | "COMMIT_PUSHED" | "PR_CLOSED" | "PR_OPENED" | "RELEASE_CREATED" | "TASK_ASSIGNED" | "TASK_CREATED" | "TASK_LINKED" | "TASK_LIVE" | "TASK_RELATED" | "TASK_STATUS" | "TASK_TRANSITION" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksTestAutomationInput = {
  actions?: unknown | null | undefined;
  board?: string | null | undefined;
  conditions?: unknown | null | undefined;
  event?: string | null | undefined;
  id?: string | null | undefined;
  key?: string | null | undefined;
  ref?: string | null | undefined;
  to?: TasksStatus | null | undefined;
  trigger?: TasksAutomationTrigger | null | undefined;
};
export type AutomationEditorTestMutation$variables = {
  input: TasksTestAutomationInput;
};
export type AutomationEditorTestMutation$data = {
  readonly tasksTestAutomation: {
    readonly actions: unknown;
    readonly error: string | null | undefined;
    readonly matched: boolean;
    readonly status: TasksAutomationRunStatus;
  };
};
export type AutomationEditorTestMutation = {
  response: AutomationEditorTestMutation$data;
  variables: AutomationEditorTestMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "TasksAutomationTest",
    "kind": "LinkedField",
    "name": "tasksTestAutomation",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "matched",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "status",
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
        "name": "error",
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
    "name": "AutomationEditorTestMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationEditorTestMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "8f96352cbd0c15b74892c2d49e38b687",
    "id": null,
    "metadata": {},
    "name": "AutomationEditorTestMutation",
    "operationKind": "mutation",
    "text": "mutation AutomationEditorTestMutation(\n  $input: TasksTestAutomationInput!\n) {\n  tasksTestAutomation(input: $input) {\n    matched\n    status\n    actions\n    error\n  }\n}\n"
  }
};
})();

(node as any).hash = "0e2d6ec72a108ad742cb913f397ade37";

export default node;
