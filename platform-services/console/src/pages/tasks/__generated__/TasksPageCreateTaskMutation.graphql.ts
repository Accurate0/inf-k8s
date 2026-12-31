/**
 * @generated SignedSource<<9e225bed49afa138a835518cf3db1d49>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksRelationKind = "BLOCKS" | "CAUSED_BY" | "CLONES" | "DUPLICATES" | "RELATES" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type TasksCreateTaskInput = {
  agent?: string | null | undefined;
  applications?: ReadonlyArray<string>;
  assignees?: ReadonlyArray<TasksAssigneeInput>;
  blockedBy?: ReadonlyArray<string>;
  board: string;
  body?: string;
  dueDate?: string | null | undefined;
  estimate?: number | null | undefined;
  labels?: ReadonlyArray<string>;
  parent?: string | null | undefined;
  priority?: TasksPriority;
  relations?: ReadonlyArray<TasksRelationInput>;
  status?: TasksStatus;
  title: string;
  type?: TasksType;
};
export type TasksAssigneeInput = {
  kind: TasksAssigneeKind;
  name: string;
};
export type TasksRelationInput = {
  kind: TasksRelationKind;
  other: string;
};
export type TasksPageCreateTaskMutation$variables = {
  input: TasksCreateTaskInput;
};
export type TasksPageCreateTaskMutation$data = {
  readonly tasksCreateTask: {
    readonly ref: string;
  };
};
export type TasksPageCreateTaskMutation = {
  response: TasksPageCreateTaskMutation$data;
  variables: TasksPageCreateTaskMutation$variables;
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
    "kind": "Variable",
    "name": "input",
    "variableName": "input"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "TasksPageCreateTaskMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksTask",
        "kind": "LinkedField",
        "name": "tasksCreateTask",
        "plural": false,
        "selections": [
          (v2/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TasksPageCreateTaskMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksTask",
        "kind": "LinkedField",
        "name": "tasksCreateTask",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    ]
  },
  "params": {
    "cacheID": "5f22eb86dbac4c000ac3b108a312d5ea",
    "id": null,
    "metadata": {},
    "name": "TasksPageCreateTaskMutation",
    "operationKind": "mutation",
    "text": "mutation TasksPageCreateTaskMutation(\n  $input: TasksCreateTaskInput!\n) {\n  tasksCreateTask(input: $input) {\n    ref\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "d73fe1c54281fbcba67a28c3e9a0ca6b";

export default node;
