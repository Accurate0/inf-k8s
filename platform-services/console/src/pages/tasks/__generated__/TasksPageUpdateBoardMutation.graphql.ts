/**
 * @generated SignedSource<<296d604587a6844cf665ade3e81fcc03>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksUpdateBoardInput = {
  key: string;
  name?: string | null | undefined;
  repo?: string | null | undefined;
};
export type TasksPageUpdateBoardMutation$variables = {
  input: TasksUpdateBoardInput;
};
export type TasksPageUpdateBoardMutation$data = {
  readonly tasksUpdateBoard: {
    readonly id: string;
    readonly key: string;
    readonly name: string;
    readonly repo: string | null | undefined;
  };
};
export type TasksPageUpdateBoardMutation = {
  response: TasksPageUpdateBoardMutation$data;
  variables: TasksPageUpdateBoardMutation$variables;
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
    "concreteType": "TasksBoard",
    "kind": "LinkedField",
    "name": "tasksUpdateBoard",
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
        "name": "key",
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
        "name": "repo",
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
    "name": "TasksPageUpdateBoardMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TasksPageUpdateBoardMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "68839c5d1f8b05b26d87e7b86b0640e5",
    "id": null,
    "metadata": {},
    "name": "TasksPageUpdateBoardMutation",
    "operationKind": "mutation",
    "text": "mutation TasksPageUpdateBoardMutation(\n  $input: TasksUpdateBoardInput!\n) {\n  tasksUpdateBoard(input: $input) {\n    id\n    key\n    name\n    repo\n  }\n}\n"
  }
};
})();

(node as any).hash = "56c520dc6dfc49a3444a2f3f321a3e0c";

export default node;
