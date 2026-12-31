/**
 * @generated SignedSource<<10764f6e3be6a88063dfeadc5b4f4df8>>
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
export type TasksAssigneeInput = {
  kind: TasksAssigneeKind;
  name: string;
};
export type TasksPageQuery$variables = {
  assignee?: TasksAssigneeInput | null | undefined;
  board: string;
  hasBoard: boolean;
  label?: string | null | undefined;
  search?: string | null | undefined;
  type?: ReadonlyArray<TasksType> | null | undefined;
};
export type TasksPageQuery$data = {
  readonly backlog?: {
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
  readonly cancelled?: {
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
  readonly done?: {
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
  readonly epics?: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly ref: string;
        readonly title: string;
        readonly type: TasksType;
      };
    }>;
  } | null | undefined;
  readonly inProgress?: {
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
  readonly review?: {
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
  readonly tasksUsers: ReadonlyArray<{
    readonly disabled: boolean;
    readonly displayName: string | null | undefined;
    readonly kind: TasksAssigneeKind;
    readonly lastSeenAt: string | null | undefined;
    readonly name: string;
  }> | null | undefined;
  readonly todo?: {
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
};
export type TasksPageQuery = {
  response: TasksPageQuery$data;
  variables: TasksPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "assignee"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "board"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "hasBoard"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "label"
},
v4 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "search"
},
v5 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "type"
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "kind",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v8 = {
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
    (v6/*:: as any*/),
    (v7/*:: as any*/),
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
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksBoard",
  "kind": "LinkedField",
  "name": "tasksBoards",
  "plural": true,
  "selections": [
    (v9/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "key",
      "storageKey": null
    },
    (v7/*:: as any*/),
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
v11 = [
  {
    "kind": "Variable",
    "name": "key",
    "variableName": "board"
  }
],
v12 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "labels",
  "storageKey": null
},
v13 = [
  (v6/*:: as any*/),
  (v7/*:: as any*/)
],
v14 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksUser",
  "kind": "LinkedField",
  "name": "assignees",
  "plural": true,
  "selections": (v13/*:: as any*/),
  "storageKey": null
},
v15 = {
  "kind": "Variable",
  "name": "board",
  "variableName": "board"
},
v16 = {
  "kind": "Literal",
  "name": "first",
  "value": 200
},
v17 = [
  {
    "fields": [
      (v15/*:: as any*/),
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
  (v16/*:: as any*/)
],
v18 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
},
v19 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v21 = [
  (v18/*:: as any*/),
  (v19/*:: as any*/),
  (v20/*:: as any*/)
],
v22 = {
  "kind": "Variable",
  "name": "assignee",
  "variableName": "assignee"
},
v23 = {
  "kind": "Variable",
  "name": "label",
  "variableName": "label"
},
v24 = {
  "kind": "Variable",
  "name": "search",
  "variableName": "search"
},
v25 = {
  "kind": "Variable",
  "name": "type",
  "variableName": "type"
},
v26 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "BACKLOG"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v27 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "totalCount",
  "storageKey": null
},
v28 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v29 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "priority",
  "storageKey": null
},
v30 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "rank",
  "storageKey": null
},
v31 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "estimate",
  "storageKey": null
},
v32 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "dueDate",
  "storageKey": null
},
v33 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "updatedAt",
  "storageKey": null
},
v34 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "blocked",
  "storageKey": null
},
v35 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksAssignee",
  "kind": "LinkedField",
  "name": "assignees",
  "plural": true,
  "selections": (v13/*:: as any*/),
  "storageKey": null
},
v36 = [
  (v27/*:: as any*/),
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
          (v9/*:: as any*/),
          (v18/*:: as any*/),
          (v20/*:: as any*/),
          (v19/*:: as any*/),
          (v28/*:: as any*/),
          (v29/*:: as any*/),
          (v12/*:: as any*/),
          (v30/*:: as any*/),
          (v31/*:: as any*/),
          (v32/*:: as any*/),
          (v33/*:: as any*/),
          (v34/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksTask",
            "kind": "LinkedField",
            "name": "parent",
            "plural": false,
            "selections": (v21/*:: as any*/),
            "storageKey": null
          },
          (v35/*:: as any*/),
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
v37 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "TODO"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v38 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "IN_PROGRESS"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v39 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "REVIEW"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v40 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "DONE"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v41 = [
  {
    "fields": [
      (v22/*:: as any*/),
      (v15/*:: as any*/),
      (v23/*:: as any*/),
      (v24/*:: as any*/),
      {
        "kind": "Literal",
        "name": "status",
        "value": [
          "CANCELLED"
        ]
      },
      (v25/*:: as any*/)
    ],
    "kind": "ObjectValue",
    "name": "filter"
  },
  (v16/*:: as any*/)
],
v42 = [
  (v18/*:: as any*/),
  (v19/*:: as any*/),
  (v20/*:: as any*/),
  (v9/*:: as any*/)
],
v43 = [
  (v27/*:: as any*/),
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
          (v9/*:: as any*/),
          (v18/*:: as any*/),
          (v20/*:: as any*/),
          (v19/*:: as any*/),
          (v28/*:: as any*/),
          (v29/*:: as any*/),
          (v12/*:: as any*/),
          (v30/*:: as any*/),
          (v31/*:: as any*/),
          (v32/*:: as any*/),
          (v33/*:: as any*/),
          (v34/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksTask",
            "kind": "LinkedField",
            "name": "parent",
            "plural": false,
            "selections": (v42/*:: as any*/),
            "storageKey": null
          },
          (v35/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksApplication",
            "kind": "LinkedField",
            "name": "applications",
            "plural": true,
            "selections": [
              (v7/*:: as any*/),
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
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/),
      (v5/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "TasksPageQuery",
    "selections": [
      (v8/*:: as any*/),
      (v10/*:: as any*/),
      {
        "condition": "hasBoard",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": (v11/*:: as any*/),
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "tasksBoard",
            "plural": false,
            "selections": [
              (v12/*:: as any*/),
              (v14/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": "epics",
            "args": (v17/*:: as any*/),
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
                    "selections": (v21/*:: as any*/),
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": "backlog",
            "args": (v26/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "todo",
            "args": (v37/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "inProgress",
            "args": (v38/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "review",
            "args": (v39/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "done",
            "args": (v40/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "cancelled",
            "args": (v41/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v36/*:: as any*/),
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
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v4/*:: as any*/),
      (v3/*:: as any*/),
      (v5/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "TasksPageQuery",
    "selections": [
      (v8/*:: as any*/),
      (v10/*:: as any*/),
      {
        "condition": "hasBoard",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": (v11/*:: as any*/),
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "tasksBoard",
            "plural": false,
            "selections": [
              (v12/*:: as any*/),
              (v14/*:: as any*/),
              (v9/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": "epics",
            "args": (v17/*:: as any*/),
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
                    "selections": (v42/*:: as any*/),
                    "storageKey": null
                  }
                ],
                "storageKey": null
              }
            ],
            "storageKey": null
          },
          {
            "alias": "backlog",
            "args": (v26/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "todo",
            "args": (v37/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "inProgress",
            "args": (v38/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "review",
            "args": (v39/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "done",
            "args": (v40/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "cancelled",
            "args": (v41/*:: as any*/),
            "concreteType": "TasksTaskConnection",
            "kind": "LinkedField",
            "name": "tasksTasks",
            "plural": false,
            "selections": (v43/*:: as any*/),
            "storageKey": null
          }
        ]
      }
    ]
  },
  "params": {
    "cacheID": "1be2c533dd4e6bf9f8e2751e841c04a1",
    "id": null,
    "metadata": {},
    "name": "TasksPageQuery",
    "operationKind": "query",
    "text": "query TasksPageQuery(\n  $board: String!\n  $hasBoard: Boolean!\n  $search: String\n  $label: String\n  $type: [TasksType!]\n  $assignee: TasksAssigneeInput\n) {\n  tasksUsers(includeDisabled: true) {\n    kind\n    name\n    displayName\n    disabled\n    lastSeenAt\n  }\n  tasksBoards {\n    id\n    key\n    name\n    repo\n  }\n  tasksBoard(key: $board) @include(if: $hasBoard) {\n    labels\n    assignees {\n      kind\n      name\n    }\n    id\n  }\n  epics: tasksTasks(filter: {board: $board, type: [EPIC]}, first: 200) @include(if: $hasBoard) {\n    edges {\n      node {\n        ref\n        title\n        type\n        id\n      }\n    }\n  }\n  backlog: tasksTasks(filter: {board: $board, status: [BACKLOG], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n  todo: tasksTasks(filter: {board: $board, status: [TODO], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n  inProgress: tasksTasks(filter: {board: $board, status: [IN_PROGRESS], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n  review: tasksTasks(filter: {board: $board, status: [REVIEW], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n  done: tasksTasks(filter: {board: $board, status: [DONE], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n  cancelled: tasksTasks(filter: {board: $board, status: [CANCELLED], search: $search, label: $label, type: $type, assignee: $assignee}, first: 200) @include(if: $hasBoard) {\n    totalCount\n    edges {\n      node {\n        id\n        ref\n        type\n        title\n        status\n        priority\n        labels\n        rank\n        estimate\n        dueDate\n        updatedAt\n        blocked\n        parent {\n          ref\n          title\n          type\n          id\n        }\n        assignees {\n          kind\n          name\n        }\n        ...task_card\n      }\n    }\n  }\n}\n\nfragment task_card on TasksTask {\n  id\n  ref\n  type\n  title\n  status\n  priority\n  labels\n  applications {\n    name\n    deleted\n  }\n  blocked\n  rank\n  dueDate\n  estimate\n  updatedAt\n  parent {\n    ref\n    title\n    type\n    id\n  }\n  assignees {\n    kind\n    name\n  }\n}\n"
  }
};
})();

(node as any).hash = "5e474c22fcf64f6a67330462f0c95017";

export default node;
