/**
 * @generated SignedSource<<091789185c683439e92fee68328efd4b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type PagesPageQuery$variables = {
  page: string;
};
export type PagesPageQuery$data = {
  readonly tasksPage: {
    readonly ancestors: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly title: string;
    }>;
    readonly applications: ReadonlyArray<{
      readonly deleted: boolean;
      readonly name: string;
    }>;
    readonly body: string;
    readonly children: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
    readonly createdAt: string;
    readonly createdBy: string;
    readonly id: string;
    readonly labels: ReadonlyArray<string>;
    readonly legacyRef: string | null | undefined;
    readonly path: string;
    readonly related: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
    readonly slug: string;
    readonly status: TasksPageStatus;
    readonly tasks: ReadonlyArray<{
      readonly id: string;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
    }>;
    readonly title: string;
    readonly updatedAt: string;
    readonly updatedBy: string;
    readonly version: number;
  } | null | undefined;
};
export type PagesPageQuery = {
  response: PagesPageQuery$data;
  variables: PagesPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "page"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "path",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v5 = [
  (v1/*:: as any*/),
  (v2/*:: as any*/),
  (v3/*:: as any*/),
  (v4/*:: as any*/)
],
v6 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "page",
        "variableName": "page"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksPage",
    "plural": false,
    "selections": [
      (v1/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "slug",
        "storageKey": null
      },
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "body",
        "storageKey": null
      },
      (v4/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "labels",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "version",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "legacyRef",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "createdBy",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "createdAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "updatedBy",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "updatedAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksApplication",
        "kind": "LinkedField",
        "name": "applications",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "name",
            "storageKey": null
          },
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
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "ancestors",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/)
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "children",
        "plural": true,
        "selections": (v5/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksTask",
        "kind": "LinkedField",
        "name": "tasks",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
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
          (v3/*:: as any*/),
          (v4/*:: as any*/)
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "related",
        "plural": true,
        "selections": (v5/*:: as any*/),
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
    "name": "PagesPageQuery",
    "selections": (v6/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageQuery",
    "selections": (v6/*:: as any*/)
  },
  "params": {
    "cacheID": "bd588e28ae6bf04ad84ad8632345ff30",
    "id": null,
    "metadata": {},
    "name": "PagesPageQuery",
    "operationKind": "query",
    "text": "query PagesPageQuery(\n  $page: String!\n) {\n  tasksPage(page: $page) {\n    id\n    slug\n    path\n    title\n    body\n    status\n    labels\n    version\n    legacyRef\n    createdBy\n    createdAt\n    updatedBy\n    updatedAt\n    applications {\n      name\n      deleted\n    }\n    ancestors {\n      id\n      path\n      title\n    }\n    children {\n      id\n      path\n      title\n      status\n    }\n    tasks {\n      id\n      ref\n      type\n      title\n      status\n    }\n    related {\n      id\n      path\n      title\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "f82a1fcbffd34c57fb26607843eba80b";

export default node;
