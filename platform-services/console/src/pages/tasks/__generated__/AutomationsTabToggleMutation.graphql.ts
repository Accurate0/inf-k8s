/**
 * @generated SignedSource<<cf80097e59ff140bda45834a22f37e8d>>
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
export type AutomationsTabToggleMutation$variables = {
  input: TasksUpdateAutomationInput;
};
export type AutomationsTabToggleMutation$data = {
  readonly tasksUpdateAutomation: {
    readonly enabled: boolean;
    readonly id: string;
  };
};
export type AutomationsTabToggleMutation = {
  response: AutomationsTabToggleMutation$data;
  variables: AutomationsTabToggleMutation$variables;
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
        "name": "enabled",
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
    "name": "AutomationsTabToggleMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationsTabToggleMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "2c6bc09c85cdd9192f1df64c01c3bf91",
    "id": null,
    "metadata": {},
    "name": "AutomationsTabToggleMutation",
    "operationKind": "mutation",
    "text": "mutation AutomationsTabToggleMutation(\n  $input: TasksUpdateAutomationInput!\n) {\n  tasksUpdateAutomation(input: $input) {\n    id\n    enabled\n  }\n}\n"
  }
};
})();

(node as any).hash = "bcb1963ccb6f68493c2f939d3f6e79d8";

export default node;
