/**
 * @generated SignedSource<<69a5b779d53ea1a4f134bf9201ed8ec8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksCreateBoardInput = {
  key: string;
  name: string;
  repo?: string | null | undefined;
};
export type TasksPageCreateBoardMutation$variables = {
  input: TasksCreateBoardInput;
};
export type TasksPageCreateBoardMutation$data = {
  readonly tasksCreateBoard: {
    readonly key: string;
  };
};
export type TasksPageCreateBoardMutation = {
  response: TasksPageCreateBoardMutation$data;
  variables: TasksPageCreateBoardMutation$variables;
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
  "name": "key",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "TasksPageCreateBoardMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksBoard",
        "kind": "LinkedField",
        "name": "tasksCreateBoard",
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
    "name": "TasksPageCreateBoardMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksBoard",
        "kind": "LinkedField",
        "name": "tasksCreateBoard",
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
    "cacheID": "31fd4c2eaccf12405dcb3289c6b38e13",
    "id": null,
    "metadata": {},
    "name": "TasksPageCreateBoardMutation",
    "operationKind": "mutation",
    "text": "mutation TasksPageCreateBoardMutation(\n  $input: TasksCreateBoardInput!\n) {\n  tasksCreateBoard(input: $input) {\n    key\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "98949bf0d3d0a6708344a7f3e96a85a7";

export default node;
