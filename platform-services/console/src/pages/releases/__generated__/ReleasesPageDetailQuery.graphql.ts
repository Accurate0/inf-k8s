/**
 * @generated SignedSource<<c6ac8e150253b9daabd00e30751e85aa>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksReleaseHeadRole = "IMAGE" | "REVISION" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type ReleasesPageDetailQuery$variables = {
  id: string;
};
export type ReleasesPageDetailQuery$data = {
  readonly tasksRelease: {
    readonly app: {
      readonly deleted: boolean;
      readonly name: string;
    };
    readonly commits: ReadonlyArray<{
      readonly author: string;
      readonly committedAt: string | null | undefined;
      readonly repository: string;
      readonly sha: string;
      readonly title: string;
      readonly url: string | null | undefined;
    }>;
    readonly createdAt: string;
    readonly heads: ReadonlyArray<{
      readonly image: string | null | undefined;
      readonly previousSha: string | null | undefined;
      readonly previousUrl: string | null | undefined;
      readonly repository: string;
      readonly role: TasksReleaseHeadRole;
      readonly sha: string;
      readonly url: string | null | undefined;
    }>;
    readonly id: string;
    readonly name: string;
    readonly page: {
      readonly body: string;
      readonly path: string;
      readonly title: string;
    } | null | undefined;
    readonly previousRevision: {
      readonly sha: string;
      readonly url: string | null | undefined;
    };
    readonly revision: {
      readonly repository: string;
      readonly sha: string;
      readonly url: string | null | undefined;
    };
    readonly tasks: ReadonlyArray<{
      readonly id: string;
      readonly priority: TasksPriority;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
    }>;
    readonly truncated: boolean;
  } | null | undefined;
};
export type ReleasesPageDetailQuery = {
  response: ReleasesPageDetailQuery$data;
  variables: ReleasesPageDetailQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "id"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "truncated",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksApplication",
  "kind": "LinkedField",
  "name": "app",
  "plural": false,
  "selections": [
    (v3/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "deleted",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "repository",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sha",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksReleaseHead",
  "kind": "LinkedField",
  "name": "revision",
  "plural": false,
  "selections": [
    (v7/*:: as any*/),
    (v8/*:: as any*/),
    (v9/*:: as any*/)
  ],
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksReleaseHead",
  "kind": "LinkedField",
  "name": "previousRevision",
  "plural": false,
  "selections": [
    (v8/*:: as any*/),
    (v9/*:: as any*/)
  ],
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksReleaseHead",
  "kind": "LinkedField",
  "name": "heads",
  "plural": true,
  "selections": [
    (v7/*:: as any*/),
    (v8/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "role",
      "storageKey": null
    },
    (v9/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "image",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "previousSha",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "previousUrl",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v14 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksTask",
  "kind": "LinkedField",
  "name": "tasks",
  "plural": true,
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
    (v13/*:: as any*/),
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
      "name": "priority",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksReleaseCommit",
  "kind": "LinkedField",
  "name": "commits",
  "plural": true,
  "selections": [
    (v7/*:: as any*/),
    (v8/*:: as any*/),
    (v13/*:: as any*/),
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
      "name": "committedAt",
      "storageKey": null
    },
    (v9/*:: as any*/)
  ],
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "path",
  "storageKey": null
},
v17 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "body",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "ReleasesPageDetailQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksRelease",
        "kind": "LinkedField",
        "name": "tasksRelease",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v10/*:: as any*/),
          (v11/*:: as any*/),
          (v12/*:: as any*/),
          (v14/*:: as any*/),
          (v15/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksPage",
            "kind": "LinkedField",
            "name": "page",
            "plural": false,
            "selections": [
              (v16/*:: as any*/),
              (v13/*:: as any*/),
              (v17/*:: as any*/)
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ReleasesPageDetailQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "TasksRelease",
        "kind": "LinkedField",
        "name": "tasksRelease",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v10/*:: as any*/),
          (v11/*:: as any*/),
          (v12/*:: as any*/),
          (v14/*:: as any*/),
          (v15/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksPage",
            "kind": "LinkedField",
            "name": "page",
            "plural": false,
            "selections": [
              (v16/*:: as any*/),
              (v13/*:: as any*/),
              (v17/*:: as any*/),
              (v2/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "28a99f89af21dcc1a8c1d33dccc39284",
    "id": null,
    "metadata": {},
    "name": "ReleasesPageDetailQuery",
    "operationKind": "query",
    "text": "query ReleasesPageDetailQuery(\n  $id: ID!\n) {\n  tasksRelease(id: $id) {\n    id\n    name\n    createdAt\n    truncated\n    app {\n      name\n      deleted\n    }\n    revision {\n      repository\n      sha\n      url\n    }\n    previousRevision {\n      sha\n      url\n    }\n    heads {\n      repository\n      sha\n      role\n      url\n      image\n      previousSha\n      previousUrl\n    }\n    tasks {\n      id\n      ref\n      type\n      title\n      status\n      priority\n    }\n    commits {\n      repository\n      sha\n      title\n      author\n      committedAt\n      url\n    }\n    page {\n      path\n      title\n      body\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "96ae3418966153a071506d53be03b03c";

export default node;
