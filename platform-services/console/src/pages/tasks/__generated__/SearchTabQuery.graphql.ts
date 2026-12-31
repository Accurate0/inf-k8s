/**
 * @generated SignedSource<<be933d4f3ed55d1f8be3a6c4242e7112>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksSearchField = "BODY" | "COMMENT" | "REF" | "TITLE" | "%future added value";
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
        readonly id: string;
        readonly ref: string;
        readonly status: TasksStatus;
        readonly title: string;
        readonly type: TasksType;
        readonly updatedAt: string;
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
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = [
  {
    "alias": null,
    "args": [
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
    "concreteType": "TasksSearchConnection",
    "kind": "LinkedField",
    "name": "tasksSearch",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "totalCount",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksSearchEdge",
        "kind": "LinkedField",
        "name": "edges",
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
                  (v2/*:: as any*/),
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
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksTask",
            "kind": "LinkedField",
            "name": "node",
            "plural": false,
            "selections": [
              (v2/*:: as any*/),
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
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "updatedAt",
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
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "SearchTabQuery",
    "selections": (v3/*:: as any*/),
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
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "28b26f344f0728f34bb34ae626f44633",
    "id": null,
    "metadata": {},
    "name": "SearchTabQuery",
    "operationKind": "query",
    "text": "query SearchTabQuery(\n  $query: String!\n  $filter: TasksFilter!\n) {\n  tasksSearch(query: $query, filter: $filter, first: 50) {\n    totalCount\n    edges {\n      score\n      matches {\n        field\n        snippet\n        highlights {\n          start\n          length\n        }\n        comment {\n          id\n          author\n          agent\n          createdAt\n        }\n      }\n      node {\n        id\n        ref\n        type\n        title\n        status\n        updatedAt\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "950609077ed4dcb22f28e7f7d9c852c1";

export default node;
