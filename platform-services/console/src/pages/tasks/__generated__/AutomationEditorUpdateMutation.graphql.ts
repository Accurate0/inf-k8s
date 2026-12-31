/**
 * @generated SignedSource<<c4a9d280363f14f15388bf8051091fd5>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAutomationTrigger = "ALERT_FIRING" | "ALERT_RESOLVED" | "APP_LIVE" | "COMMIT_PUSHED" | "PR_CLOSED" | "PR_OPENED" | "RELEASE_CREATED" | "TASK_ASSIGNED" | "TASK_CREATED" | "TASK_LINKED" | "TASK_LIVE" | "TASK_RELATED" | "TASK_STATUS" | "TASK_TRANSITION" | "%future added value";
export type TasksUpdateAutomationInput = {
  actions?: unknown | null | undefined;
  conditions?: unknown | null | undefined;
  enabled?: boolean | null | undefined;
  id: string;
  key?: string | null | undefined;
  name?: string | null | undefined;
  trigger?: TasksAutomationTrigger | null | undefined;
};
export type AutomationEditorUpdateMutation$variables = {
  input: TasksUpdateAutomationInput;
};
export type AutomationEditorUpdateMutation$data = {
  readonly tasksUpdateAutomation: {
    readonly actions: unknown;
    readonly conditions: unknown;
    readonly enabled: boolean;
    readonly id: string;
    readonly key: string | null | undefined;
    readonly name: string;
    readonly trigger: TasksAutomationTrigger;
  };
};
export type AutomationEditorUpdateMutation = {
  response: AutomationEditorUpdateMutation$data;
  variables: AutomationEditorUpdateMutation$variables;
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
    "name": "tasksUpdateAutomation",
    "plural": false,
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
        "name": "enabled",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "trigger",
        "storageKey": null
      },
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
    "name": "AutomationEditorUpdateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationEditorUpdateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "7467038674387e7f60284f12552cf28d",
    "id": null,
    "metadata": {},
    "name": "AutomationEditorUpdateMutation",
    "operationKind": "mutation",
    "text": "mutation AutomationEditorUpdateMutation(\n  $input: TasksUpdateAutomationInput!\n) {\n  tasksUpdateAutomation(input: $input) {\n    id\n    name\n    enabled\n    trigger\n    key\n    conditions\n    actions\n  }\n}\n"
  }
};
})();

(node as any).hash = "a1990b999c1ea058e68e5cb3139fd82f";

export default node;
