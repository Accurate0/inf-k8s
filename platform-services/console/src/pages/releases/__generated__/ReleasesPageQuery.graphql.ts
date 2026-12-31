/**
 * @generated SignedSource<<7ea8f2c81f8fd4497b1762b0e95b5e9d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ReleasesPageQuery$variables = {
  app?: string | null | undefined;
  first: number;
};
export type ReleasesPageQuery$data = {
  readonly tasksApplications: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
  readonly tasksReleases: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly app: {
          readonly name: string;
        };
        readonly commitCount: number;
        readonly createdAt: string;
        readonly id: string;
        readonly name: string;
        readonly taskCount: number;
        readonly truncated: boolean;
      };
    }>;
    readonly pageInfo: {
      readonly hasNextPage: boolean;
    };
    readonly totalCount: number;
  } | null | undefined;
};
export type ReleasesPageQuery = {
  response: ReleasesPageQuery$data;
  variables: ReleasesPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "app"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "first"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v2 = [
  (v1/*:: as any*/)
],
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Literal",
        "name": "includeDeleted",
        "value": true
      }
    ],
    "concreteType": "TasksApplication",
    "kind": "LinkedField",
    "name": "tasksApplications",
    "plural": true,
    "selections": (v2/*:: as any*/),
    "storageKey": "tasksApplications(includeDeleted:true)"
  },
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "app",
        "variableName": "app"
      },
      {
        "kind": "Variable",
        "name": "first",
        "variableName": "first"
      }
    ],
    "concreteType": "TasksReleaseConnection",
    "kind": "LinkedField",
    "name": "tasksReleases",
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
        "concreteType": "PageInfo",
        "kind": "LinkedField",
        "name": "pageInfo",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "hasNextPage",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksReleaseEdge",
        "kind": "LinkedField",
        "name": "edges",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksRelease",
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
              (v1/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "TasksApplication",
                "kind": "LinkedField",
                "name": "app",
                "plural": false,
                "selections": (v2/*:: as any*/),
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "taskCount",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "commitCount",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "truncated",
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
    "name": "ReleasesPageQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ReleasesPageQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "3386ae78fdd7e39c188df9aa24eb868a",
    "id": null,
    "metadata": {},
    "name": "ReleasesPageQuery",
    "operationKind": "query",
    "text": "query ReleasesPageQuery(\n  $app: String\n  $first: Int!\n) {\n  tasksApplications(includeDeleted: true) {\n    name\n  }\n  tasksReleases(app: $app, first: $first) {\n    totalCount\n    pageInfo {\n      hasNextPage\n    }\n    edges {\n      node {\n        id\n        name\n        app {\n          name\n        }\n        taskCount\n        commitCount\n        truncated\n        createdAt\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "3a33da3383a2d7bc427b3afc70a9b795";

export default node;
