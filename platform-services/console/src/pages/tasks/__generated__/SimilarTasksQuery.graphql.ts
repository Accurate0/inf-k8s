/**
 * @generated SignedSource<<9c930a97ff6f0fe903a353b88a311a9f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type SimilarTasksQuery$variables = {
  board: string;
  body: string;
  title: string;
};
export type SimilarTasksQuery$data = {
  readonly tasksSimilar: ReadonlyArray<{
    readonly score: number;
    readonly task: {
      readonly id: string;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
    };
  }> | null | undefined;
};
export type SimilarTasksQuery = {
  response: SimilarTasksQuery$data;
  variables: SimilarTasksQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "board"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "body"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "title"
},
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "board",
        "variableName": "board"
      },
      {
        "kind": "Variable",
        "name": "body",
        "variableName": "body"
      },
      {
        "kind": "Literal",
        "name": "first",
        "value": 5
      },
      {
        "kind": "Variable",
        "name": "title",
        "variableName": "title"
      }
    ],
    "concreteType": "TasksSimilarTask",
    "kind": "LinkedField",
    "name": "tasksSimilar",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "score",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksTask",
        "kind": "LinkedField",
        "name": "task",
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
            "name": "ref",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "type",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "title",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "status",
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
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "SimilarTasksQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v2/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "SimilarTasksQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "d4e0199d0be6b61ea480125b432fa057",
    "id": null,
    "metadata": {},
    "name": "SimilarTasksQuery",
    "operationKind": "query",
    "text": "query SimilarTasksQuery(\n  $board: String!\n  $title: String!\n  $body: String!\n) {\n  tasksSimilar(board: $board, title: $title, body: $body, first: 5) {\n    score\n    task {\n      id\n      ref\n      type\n      title\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c8a88fd4e2010dcbee28ac3aa6630a73";

export default node;
