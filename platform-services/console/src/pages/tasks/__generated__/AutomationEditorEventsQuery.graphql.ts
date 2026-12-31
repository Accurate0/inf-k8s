/**
 * @generated SignedSource<<f25b7417483d67dfca8b1ad9f07a7413>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationTrigger = "ALERT_FIRING" | "ALERT_RESOLVED" | "APP_LIVE" | "COMMIT_PUSHED" | "PR_CLOSED" | "PR_OPENED" | "RELEASE_CREATED" | "TASK_ASSIGNED" | "TASK_CREATED" | "TASK_LINKED" | "TASK_LIVE" | "TASK_RELATED" | "TASK_STATUS" | "TASK_TRANSITION" | "%future added value";
export type AutomationEditorEventsQuery$variables = {
  trigger?: TasksAutomationTrigger | null | undefined;
};
export type AutomationEditorEventsQuery$data = {
  readonly tasksAutomationEvents: ReadonlyArray<{
    readonly id: string;
    readonly payload: unknown;
    readonly receivedAt: string;
    readonly summary: string;
  }> | null | undefined;
};
export type AutomationEditorEventsQuery = {
  response: AutomationEditorEventsQuery$data;
  variables: AutomationEditorEventsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "trigger"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Literal",
        "name": "first",
        "value": 15
      },
      {
        "kind": "Variable",
        "name": "trigger",
        "variableName": "trigger"
      }
    ],
    "concreteType": "TasksAutomationEvent",
    "kind": "LinkedField",
    "name": "tasksAutomationEvents",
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
        "name": "summary",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "receivedAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "payload",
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
    "name": "AutomationEditorEventsQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationEditorEventsQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "48c47859bcc06890d2495aad78616a60",
    "id": null,
    "metadata": {},
    "name": "AutomationEditorEventsQuery",
    "operationKind": "query",
    "text": "query AutomationEditorEventsQuery(\n  $trigger: TasksAutomationTrigger\n) {\n  tasksAutomationEvents(trigger: $trigger, first: 15) {\n    id\n    summary\n    receivedAt\n    payload\n  }\n}\n"
  }
};
})();

(node as any).hash = "164778144ee1a5e3aadb5471b4402fa2";

export default node;
