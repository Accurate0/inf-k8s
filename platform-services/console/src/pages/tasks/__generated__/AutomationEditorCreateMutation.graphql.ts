/**
 * @generated SignedSource<<b5b9dfaf805adbc010bbf9b5c32254b7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationTrigger = "ALERT_FIRING" | "ALERT_RESOLVED" | "APP_LIVE" | "COMMIT_PUSHED" | "PR_CLOSED" | "PR_OPENED" | "RELEASE_CREATED" | "TASK_ASSIGNED" | "TASK_CREATED" | "TASK_LINKED" | "TASK_LIVE" | "TASK_RELATED" | "TASK_STATUS" | "TASK_TRANSITION" | "%future added value";
export type TasksCreateAutomationInput = {
  actions: unknown;
  board: string;
  conditions?: unknown | null | undefined;
  enabled?: boolean;
  key?: string | null | undefined;
  name: string;
  trigger: TasksAutomationTrigger;
};
export type AutomationEditorCreateMutation$variables = {
  input: TasksCreateAutomationInput;
};
export type AutomationEditorCreateMutation$data = {
  readonly tasksCreateAutomation: {
    readonly id: string;
  };
};
export type AutomationEditorCreateMutation = {
  response: AutomationEditorCreateMutation$data;
  variables: AutomationEditorCreateMutation$variables;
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
    "concreteType": "TasksAutomation",
    "kind": "LinkedField",
    "name": "tasksCreateAutomation",
    "plural": false,
    "selections": [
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
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "AutomationEditorCreateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationEditorCreateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "87cc125f61c3b0f98df8d2e95f87c8ed",
    "id": null,
    "metadata": {},
    "name": "AutomationEditorCreateMutation",
    "operationKind": "mutation",
    "text": "mutation AutomationEditorCreateMutation(\n  $input: TasksCreateAutomationInput!\n) {\n  tasksCreateAutomation(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "362e7bf74b04c59f7f740eda81e41939";

export default node;
