/**
 * @generated SignedSource<<0395febc63ff4049c47304f707879a3f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "USER" | "%future added value";
export type TasksCreateAgentInput = {
  displayName?: string | null | undefined;
  name: string;
};
export type TasksPageCreateAgentMutation$variables = {
  input: TasksCreateAgentInput;
};
export type TasksPageCreateAgentMutation$data = {
  readonly tasksCreateAgent: {
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  };
};
export type TasksPageCreateAgentMutation = {
  response: TasksPageCreateAgentMutation$data;
  variables: TasksPageCreateAgentMutation$variables;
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
    "concreteType": "TasksUser",
    "kind": "LinkedField",
    "name": "tasksCreateAgent",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "kind",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "name",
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
    "name": "TasksPageCreateAgentMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TasksPageCreateAgentMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "b7e2c0b4181650973a9b3bf261785ce0",
    "id": null,
    "metadata": {},
    "name": "TasksPageCreateAgentMutation",
    "operationKind": "mutation",
    "text": "mutation TasksPageCreateAgentMutation(\n  $input: TasksCreateAgentInput!\n) {\n  tasksCreateAgent(input: $input) {\n    kind\n    name\n  }\n}\n"
  }
};
})();

(node as any).hash = "3d614baaf26021e330849419e28fa899";

export default node;
