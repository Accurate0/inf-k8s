/**
 * @generated SignedSource<<6c278c8088f258ea0853196ddaad73b5>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type PagesPageTreeQuery$variables = {
  space: string;
};
export type PagesPageTreeQuery$data = {
  readonly tasksSpace: {
    readonly board: {
      readonly key: string;
    } | null | undefined;
    readonly id: string;
    readonly key: string;
    readonly name: string;
    readonly pages: ReadonlyArray<{
      readonly id: string;
      readonly parentId: string | null | undefined;
      readonly path: string;
      readonly position: string;
      readonly slug: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
  } | null | undefined;
  readonly tasksSpaces: ReadonlyArray<{
    readonly key: string;
    readonly name: string;
  }> | null | undefined;
};
export type PagesPageTreeQuery = {
  response: PagesPageTreeQuery$data;
  variables: PagesPageTreeQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "space"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v3 = [
  {
    "kind": "Variable",
    "name": "key",
    "variableName": "space"
  }
],
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksPage",
  "kind": "LinkedField",
  "name": "pages",
  "plural": true,
  "selections": [
    (v4/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "slug",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "path",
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
      "name": "parentId",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "position",
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PagesPageTreeQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpaces",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/)
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpace",
        "plural": false,
        "selections": [
          (v4/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "board",
            "plural": false,
            "selections": [
              (v1/*:: as any*/)
            ],
            "storageKey": null
          },
          (v5/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageTreeQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpaces",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v4/*:: as any*/)
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpace",
        "plural": false,
        "selections": [
          (v4/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksBoard",
            "kind": "LinkedField",
            "name": "board",
            "plural": false,
            "selections": [
              (v1/*:: as any*/),
              (v4/*:: as any*/)
            ],
            "storageKey": null
          },
          (v5/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "9be07b42298516ad1468d838962af3d3",
    "id": null,
    "metadata": {},
    "name": "PagesPageTreeQuery",
    "operationKind": "query",
    "text": "query PagesPageTreeQuery(\n  $space: String!\n) {\n  tasksSpaces {\n    key\n    name\n    id\n  }\n  tasksSpace(key: $space) {\n    id\n    key\n    name\n    board {\n      key\n      id\n    }\n    pages {\n      id\n      slug\n      path\n      title\n      status\n      parentId\n      position\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "33cbedff8141c0fc5b7de6bb19af47aa";

export default node;
