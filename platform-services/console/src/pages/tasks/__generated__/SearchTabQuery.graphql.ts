/**
 * @generated SignedSource<<506ce88552fae00f02065181f7f78496>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type TasksSearchField = "BODY" | "COMMENT" | "REF" | "TITLE" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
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
export type SearchTabQuery$variables = {
  filter: TasksFilter;
  query: string;
};
export type SearchTabQuery$data = {
  readonly tasksSearch: {
    readonly edges: ReadonlyArray<{
      readonly matches: ReadonlyArray<{
        readonly comment: {
          readonly agent: string | null | undefined;
          readonly author: string;
          readonly createdAt: string;
          readonly id: string;
        } | null | undefined;
        readonly field: TasksSearchField;
        readonly highlights: ReadonlyArray<{
          readonly length: number;
          readonly start: number;
        }>;
        readonly snippet: string;
      }>;
      readonly node: {
        readonly __typename: "TasksPage";
        readonly id: string;
        readonly pageStatus: TasksPageStatus;
        readonly path: string;
        readonly title: string;
        readonly updatedAt: string;
      } | {
        readonly __typename: "TasksTask";
        readonly id: string;
        readonly ref: string;
        readonly status: TasksStatus;
        readonly title: string;
        readonly type: TasksType;
        readonly updatedAt: string;
      } | {
        // This will never be '%other', but we need some
        // value in case none of the concrete values match.
        readonly __typename: "%other";
      };
      readonly score: number;
    }>;
    readonly totalCount: number;
  } | null | undefined;
};
export type SearchTabQuery = {
  response: SearchTabQuery$data;
  variables: SearchTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "filter"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "query"
},
v2 = [
  {
    "kind": "Variable",
    "name": "filter",
    "variableName": "filter"
  },
  {
    "kind": "Literal",
    "name": "first",
    "value": 50
  },
  {
    "kind": "Variable",
    "name": "query",
    "variableName": "query"
  }
],
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "totalCount",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "score",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksSearchMatch",
  "kind": "LinkedField",
  "name": "matches",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "field",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "snippet",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksRange",
      "kind": "LinkedField",
      "name": "highlights",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "start",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "length",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksComment",
      "kind": "LinkedField",
      "name": "comment",
      "plural": false,
      "selections": [
        (v5/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "author",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "agent",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "createdAt",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "__typename",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "updatedAt",
  "storageKey": null
},
v10 = {
  "kind": "InlineFragment",
  "selections": [
    (v5/*:: as any*/),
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
    (v8/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "status",
      "storageKey": null
    },
    (v9/*:: as any*/)
  ],
  "type": "TasksTask",
  "abstractKey": null
},
v11 = {
  "kind": "InlineFragment",
  "selections": [
    (v5/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "path",
      "storageKey": null
    },
    (v8/*:: as any*/),
    {
      "alias": "pageStatus",
      "args": null,
      "kind": "ScalarField",
      "name": "status",
      "storageKey": null
    },
    (v9/*:: as any*/)
  ],
  "type": "TasksPage",
  "abstractKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "SearchTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v2/*:: as any*/),
        "concreteType": "TasksSearchConnection",
        "kind": "LinkedField",
        "name": "tasksSearch",
        "plural": false,
        "selections": [
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksSearchEdge",
            "kind": "LinkedField",
            "name": "edges",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v6/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": null,
                "kind": "LinkedField",
                "name": "node",
                "plural": false,
                "selections": [
                  (v7/*:: as any*/),
                  (v10/*:: as any*/),
                  (v11/*:: as any*/)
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
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "SearchTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v2/*:: as any*/),
        "concreteType": "TasksSearchConnection",
        "kind": "LinkedField",
        "name": "tasksSearch",
        "plural": false,
        "selections": [
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksSearchEdge",
            "kind": "LinkedField",
            "name": "edges",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v6/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": null,
                "kind": "LinkedField",
                "name": "node",
                "plural": false,
                "selections": [
                  (v7/*:: as any*/),
                  (v10/*:: as any*/),
                  (v11/*:: as any*/),
                  {
                    "kind": "InlineFragment",
                    "selections": [
                      (v5/*:: as any*/)
                    ],
                    "type": "Node",
                    "abstractKey": "__isNode"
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
  },
  "params": {
    "cacheID": "499f35c9c17f3d00314b9f547705d6aa",
    "id": null,
    "metadata": {},
    "name": "SearchTabQuery",
    "operationKind": "query",
    "text": "query SearchTabQuery(\n  $query: String!\n  $filter: TasksFilter!\n) {\n  tasksSearch(query: $query, filter: $filter, first: 50) {\n    totalCount\n    edges {\n      score\n      matches {\n        field\n        snippet\n        highlights {\n          start\n          length\n        }\n        comment {\n          id\n          author\n          agent\n          createdAt\n        }\n      }\n      node {\n        __typename\n        ... on TasksTask {\n          id\n          ref\n          type\n          title\n          status\n          updatedAt\n        }\n        ... on TasksPage {\n          id\n          path\n          title\n          pageStatus: status\n          updatedAt\n        }\n        ... on Node {\n          __isNode: __typename\n          id\n        }\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "3dfb6138f25da2524292d1dfefaaa014";

export default node;
