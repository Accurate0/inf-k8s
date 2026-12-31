/**
 * @generated SignedSource<<128357fb95eec665af2ab695e2b86661>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksStatus = "ACTIVE" | "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "OBSOLETE" | "OUTDATED" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "REFERENCE" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type TaskPickerQuery$variables = {
  board: string;
  hasPrefer: boolean;
  prefer?: ReadonlyArray<TasksType> | null | undefined;
  search?: string | null | undefined;
};
export type TaskPickerQuery$data = {
  readonly preferred?: {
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
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "board"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "hasPrefer"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "prefer"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "search"
},
v4 = {
  "kind": "Variable",
  "name": "board",
  "variableName": "board"
},
v5 = {
  "kind": "Variable",
  "name": "search",
  "variableName": "search"
},
v6 = {
  "kind": "Literal",
  "name": "first",
  "value": 20
},
v7 = [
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
v8 = [
  {
    "condition": "hasPrefer",
    "kind": "Condition",
    "passingValue": true,
    "selections": [
      {
        "alias": "preferred",
        "args": [
          {
            "fields": [
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              {
                "kind": "Variable",
                "name": "type",
                "variableName": "prefer"
              }
            ],
            "kind": "ObjectValue",
            "name": "filter"
          },
          (v6/*:: as any*/)
        ],
        "concreteType": "TasksTaskConnection",
        "kind": "LinkedField",
        "name": "tasksTasks",
        "plural": false,
        "selections": (v7/*:: as any*/),
        "storageKey": null
      }
    ]
  },
  {
    "alias": null,
    "args": [
      {
        "fields": [
          (v4/*:: as any*/),
          (v5/*:: as any*/)
        ],
        "kind": "ObjectValue",
        "name": "filter"
      },
      (v6/*:: as any*/)
    ],
    "concreteType": "TasksTaskConnection",
    "kind": "LinkedField",
    "name": "tasksTasks",
    "plural": false,
    "selections": (v7/*:: as any*/),
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "TaskPickerQuery",
    "selections": (v8/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v3/*:: as any*/),
      (v2/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "TaskPickerQuery",
    "selections": (v8/*:: as any*/)
  },
  "params": {
    "cacheID": "697230bbbbd7723b04daeba512a81317",
    "id": null,
    "metadata": {},
    "name": "TaskPickerQuery",
    "operationKind": "query",
    "text": "query TaskPickerQuery(\n  $board: String!\n  $search: String\n  $prefer: [TasksType!]\n  $hasPrefer: Boolean!\n) {\n  preferred: tasksTasks(filter: {board: $board, search: $search, type: $prefer}, first: 20) @include(if: $hasPrefer) {\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n      }\n    }\n  }\n  tasksTasks(filter: {board: $board, search: $search}, first: 20) {\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c0297ff64b954f6e5b8e1f6dee831450";

export default node;
