/**
 * @generated SignedSource<<f3899b648decf5607423576bc10882c2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type TaskPickerQuery$variables = {
  board: string;
};
export type TaskPickerQuery$data = {
  readonly tasksTasks: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly id: string;
        readonly ref: string;
        readonly status: TasksStatus;
        readonly title: string;
        readonly type: TasksType;
      };
    }>;
  } | null | undefined;
};
export type TaskPickerQuery = {
  response: TaskPickerQuery$data;
  variables: TaskPickerQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "board"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "fields": [
          {
            "kind": "Variable",
            "name": "board",
            "variableName": "board"
          }
        ],
        "kind": "ObjectValue",
        "name": "filter"
      },
      {
        "kind": "Literal",
        "name": "first",
        "value": 200
      }
    ],
    "concreteType": "TasksTaskConnection",
    "kind": "LinkedField",
    "name": "tasksTasks",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksTaskEdge",
        "kind": "LinkedField",
        "name": "edges",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksTask",
            "kind": "LinkedField",
            "name": "node",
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
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "TaskPickerQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TaskPickerQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "7ebd6c300b74c026ec6da1e37f1f5802",
    "id": null,
    "metadata": {},
    "name": "TaskPickerQuery",
    "operationKind": "query",
    "text": "query TaskPickerQuery(\n  $board: String!\n) {\n  tasksTasks(filter: {board: $board}, first: 200) {\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8da684a2edae419261d299f3d7fcf904";

export default node;
