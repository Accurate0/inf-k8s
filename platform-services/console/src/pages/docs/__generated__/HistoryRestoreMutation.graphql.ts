/**
 * @generated SignedSource<<bcec475b3b51eb655915baed0331bb66>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type HistoryRestoreMutation$variables = {
  baseVersion: number;
  page: string;
  version: number;
};
export type HistoryRestoreMutation$data = {
  readonly tasksRestorePageVersion: {
    readonly body: string;
    readonly id: string;
    readonly title: string;
    readonly updatedAt: string;
    readonly updatedBy: string;
    readonly version: number;
    readonly versions: ReadonlyArray<{
      readonly author: string;
      readonly createdAt: string;
      readonly id: string;
      readonly message: string | null | undefined;
      readonly size: number;
      readonly title: string;
      readonly version: number;
    }>;
  };
};
export type HistoryRestoreMutation = {
  response: HistoryRestoreMutation$data;
  variables: HistoryRestoreMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "baseVersion"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "page"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "version"
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "version",
  "storageKey": null
},
v6 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "baseVersion",
        "variableName": "baseVersion"
      },
      {
        "kind": "Variable",
        "name": "page",
        "variableName": "page"
      },
      {
        "kind": "Variable",
        "name": "version",
        "variableName": "version"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksRestorePageVersion",
    "plural": false,
    "selections": [
      (v3/*:: as any*/),
      (v4/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "body",
        "storageKey": null
      },
      (v5/*:: as any*/),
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
        "args": [
          {
            "kind": "Literal",
            "name": "first",
            "value": 100
          }
        ],
        "concreteType": "TasksPageVersion",
        "kind": "LinkedField",
        "name": "versions",
        "plural": true,
        "selections": [
          (v3/*:: as any*/),
          (v5/*:: as any*/),
          (v4/*:: as any*/),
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
            "name": "message",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "size",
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
        "storageKey": "versions(first:100)"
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
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "HistoryRestoreMutation",
    "selections": (v6/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "HistoryRestoreMutation",
    "selections": (v6/*:: as any*/)
  },
  "params": {
    "cacheID": "7346a93329c30ff924bc667b5fc8b785",
    "id": null,
    "metadata": {},
    "name": "HistoryRestoreMutation",
    "operationKind": "mutation",
    "text": "mutation HistoryRestoreMutation(\n  $page: String!\n  $version: Int!\n  $baseVersion: Int!\n) {\n  tasksRestorePageVersion(page: $page, version: $version, baseVersion: $baseVersion) {\n    id\n    title\n    body\n    version\n    updatedBy\n    updatedAt\n    versions(first: 100) {\n      id\n      version\n      title\n      author\n      message\n      size\n      createdAt\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "16b9da70d12fb0e74b4abd69be1c8b24";

export default node;
