/**
 * @generated SignedSource<<663a38d14031783fe3c9c23e3ab9a8b8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksStatus = "ACTIVE" | "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "OBSOLETE" | "OUTDATED" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "REFERENCE" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type TasksFilter = {
  agent?: string | null | undefined;
  application?: string | null | undefined;
  assignee?: TasksAssigneeInput | null | undefined;
  blocked?: boolean | null | undefined;
  board?: string | null | undefined;
  label?: string | null | undefined;
  mine?: boolean | null | undefined;
  parent?: string | null | undefined;
  search?: string | null | undefined;
  status?: ReadonlyArray<TasksStatus> | null | undefined;
  type?: ReadonlyArray<TasksType> | null | undefined;
};
export type TasksAssigneeInput = {
  kind: TasksAssigneeKind;
  name: string;
};
export type TasksPageQuery$variables = {
  board: string;
  filter: TasksFilter;
  hasBoard: boolean;
};
export type TasksPageQuery$data = {
  readonly epics?: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly ref: string;
        readonly title: string;
        readonly type: TasksType;
      };
    }>;
  } | null | undefined;
  readonly tasksBoard?: {
    readonly assignees: ReadonlyArray<{
      readonly kind: TasksAssigneeKind;
      readonly name: string;
    }>;
    readonly labels: ReadonlyArray<string>;
  } | null | undefined;
  readonly tasksBoards: ReadonlyArray<{
    readonly id: string;
    readonly key: string;
    readonly name: string;
    readonly repo: string | null | undefined;
  }> | null | undefined;
  readonly tasksTasks?: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly assignees: ReadonlyArray<{
          readonly kind: TasksAssigneeKind;
          readonly name: string;
        }>;
        readonly blocked: boolean;
        readonly dueDate: string | null | undefined;
        readonly estimate: number | null | undefined;
        readonly id: string;
        readonly labels: ReadonlyArray<string>;
        readonly parent: {
          readonly ref: string;
          readonly title: string;
          readonly type: TasksType;
        } | null | undefined;
        readonly priority: TasksPriority;
        readonly rank: string;
        readonly ref: string;
        readonly status: TasksStatus;
        readonly title: string;
        readonly type: TasksType;
        readonly updatedAt: string;
        readonly " $fragmentSpreads": FragmentRefs<"task_card">;
      };
    }>;
    readonly totalCount: number;
  } | null | undefined;
  readonly tasksUsers: ReadonlyArray<{
    readonly disabled: boolean;
    readonly displayName: string | null | undefined;
    readonly kind: TasksAssigneeKind;
    readonly lastSeenAt: string | null | undefined;
    readonly name: string;
  }> | null | undefined;
};
export type TasksPageQuery = {
  response: TasksPageQuery$data;
  variables: TasksPageQuery$variables;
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
  "name": "filter"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "hasBoard"
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "kind",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": [
    {
      "kind": "Literal",
      "name": "includeDisabled",
      "value": true
    }
  ],
  "concreteType": "TasksUser",
  "kind": "LinkedField",
  "name": "tasksUsers",
  "plural": true,
  "selections": [
    (v3/*:: as any*/),
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "displayName",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "disabled",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "lastSeenAt",
      "storageKey": null
    }
  ],
  "storageKey": "tasksUsers(includeDisabled:true)"
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksBoard",
  "kind": "LinkedField",
  "name": "tasksBoards",
  "plural": true,
  "selections": [
    (v6/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "key",
      "storageKey": null
    },
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "repo",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = [
  {
    "kind": "Variable",
    "name": "key",
    "variableName": "board"
  }
],
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "labels",
  "storageKey": null
},
v10 = [
  (v3/*:: as any*/),
  (v4/*:: as any*/)
],
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksUser",
  "kind": "LinkedField",
  "name": "assignees",
  "plural": true,
  "selections": (v10/*:: as any*/),
  "storageKey": null
},
v12 = {
  "kind": "Literal",
  "name": "first",
  "value": 500
},
v13 = [
  {
    "fields": [
      {
        "kind": "Variable",
        "name": "board",
        "variableName": "board"
      },
      {
        "kind": "Literal",
        "name": "type",
        "value": [
          "EPIC"
        ]
      }
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v12/*:: as any*/)
],
v14 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v17 = [
  (v14/*:: as any*/),
  (v15/*:: as any*/),
  (v16/*:: as any*/)
],
v18 = [
  {
    "kind": "Variable",
    "name": "filter",
    "variableName": "filter"
  },
  (v12/*:: as any*/)
],
v19 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "totalCount",
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v21 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "priority",
  "storageKey": null
},
v22 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "rank",
  "storageKey": null
},
v23 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "estimate",
  "storageKey": null
},
v24 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "dueDate",
  "storageKey": null
},
v25 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "updatedAt",
  "storageKey": null
},
v26 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "blocked",
  "storageKey": null
},
v27 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksAssignee",
  "kind": "LinkedField",
  "name": "assignees",
  "plural": true,
  "selections": (v10/*:: as any*/),
  "storageKey": null
},
v28 = [
  (v14/*:: as any*/),
  (v15/*:: as any*/),
  (v16/*:: as any*/),
  (v6/*:: as any*/)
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
    "name": "TasksPageQuery",
    "selections": [
      (v5/*:: as any*/),
      (v7/*:: as any*/),
      {
        "condition": "hasBoard",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": (v8/*:: as any*/),
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "tasksBoard",
            "plural": false,
            "selections": [
              (v9/*:: as any*/),
              (v11/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": "epics",
            "args": (v13/*:: as any*/),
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
                    "selections": (v17/*:: as any*/),
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": (v18/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": [
              (v19/*:: as any*/),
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
                      (v6/*:: as any*/),
                      (v14/*:: as any*/),
                      (v16/*:: as any*/),
                      (v15/*:: as any*/),
                      (v20/*:: as any*/),
                      (v21/*:: as any*/),
                      (v9/*:: as any*/),
                      (v22/*:: as any*/),
                      (v23/*:: as any*/),
                      (v24/*:: as any*/),
                      (v25/*:: as any*/),
                      (v26/*:: as any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": "TasksTask",
                        "kind": "LinkedField",
                        "name": "parent",
                        "plural": false,
                        "selections": (v17/*:: as any*/),
                        "storageKey": null
                      },
                      (v27/*:: as any*/),
                      {
                        "args": null,
                        "kind": "FragmentSpread",
                        "name": "task_card"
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
        ]
      }
    ],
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
    "name": "TasksPageQuery",
    "selections": [
      (v5/*:: as any*/),
      (v7/*:: as any*/),
      {
        "condition": "hasBoard",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": (v8/*:: as any*/),
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "tasksBoard",
            "plural": false,
            "selections": [
              (v9/*:: as any*/),
              (v11/*:: as any*/),
              (v6/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": "epics",
            "args": (v13/*:: as any*/),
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
                    "selections": (v28/*:: as any*/),
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": (v18/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": [
              (v19/*:: as any*/),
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
                      (v6/*:: as any*/),
                      (v14/*:: as any*/),
                      (v16/*:: as any*/),
                      (v15/*:: as any*/),
                      (v20/*:: as any*/),
                      (v21/*:: as any*/),
                      (v9/*:: as any*/),
                      (v22/*:: as any*/),
                      (v23/*:: as any*/),
                      (v24/*:: as any*/),
                      (v25/*:: as any*/),
                      (v26/*:: as any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": "TasksTask",
                        "kind": "LinkedField",
                        "name": "parent",
                        "plural": false,
                        "selections": (v28/*:: as any*/),
                        "storageKey": null
                      },
                      (v27/*:: as any*/),
                      {
                        "alias": null,
                        "args": null,
                        "concreteType": "TasksApplication",
                        "kind": "LinkedField",
                        "name": "applications",
                        "plural": true,
                        "selections": [
                          (v4/*:: as any*/),
                          {
                            "alias": null,
                            "args": null,
                            "kind": "ScalarField",
                            "name": "deleted",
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
            ],
            "storageKey": null
          }
        ]
      }
    ]
  },
  "params": {
    "cacheID": "a2a943908ecf5d7e75922826c33817e1",
    "id": null,
    "metadata": {},
    "name": "TasksPageQuery",
    "operationKind": "query",
    "text": "query TasksPageQuery(\n  $board: String!\n  $hasBoard: Boolean!\n  $filter: TasksFilter!\n) {\n  tasksUsers(includeDisabled: true) {\n    kind\n    name\n    displayName\n    disabled\n    lastSeenAt\n  }\n  tasksBoards {\n    id\n    key\n    name\n    repo\n  }\n  tasksBoard(key: $board) @include(if: $hasBoard) {\n    labels\n    assignees {\n      kind\n      name\n    }\n    id\n  }\n  epics: tasksTasks(filter: {board: $board, type: [EPIC]}, first: 500) @include(if: $hasBoard) {\n    edges {\n      node {\n        ref\n        title\n        type\n        id\n      }\n    }\n  }\n  tasksTasks(filter: $filter, first: 500) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n}\n\nfragment task_card on TasksTask {\n  id\n  ref\n  type\n  title\n  status\n  priority\n  labels\n  applications {\n    name\n    deleted\n  }\n  blocked\n  rank\n  dueDate\n  estimate\n  updatedAt\n  parent {\n    ref\n    title\n    type\n    id\n  }\n  assignees {\n    kind\n    name\n  }\n}\n"
  }
};
})();

(node as any).hash = "73e7c5f0490f68bb1477f0cc7ae25c92";

export default node;
