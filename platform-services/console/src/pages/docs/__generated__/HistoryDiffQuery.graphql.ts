/**
 * @generated SignedSource<<228c3f42e9861f53e74ec096e774f8bd>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type HistoryDiffQuery$variables = {
  from: number;
  page: string;
  to: number;
};
export type HistoryDiffQuery$data = {
  readonly tasksPage: {
    readonly after: {
      readonly body: string;
      readonly title: string;
    } | null | undefined;
    readonly before: {
      readonly body: string;
      readonly title: string;
    } | null | undefined;
  } | null | undefined;
};
export type HistoryDiffQuery = {
  response: HistoryDiffQuery$data;
  variables: HistoryDiffQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "from"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "page"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "to"
},
v3 = [
  {
    "kind": "Variable",
    "name": "page",
    "variableName": "page"
  }
],
v4 = [
  {
    "kind": "Variable",
    "name": "version",
    "variableName": "from"
  }
],
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "body",
  "storageKey": null
},
v7 = [
  (v5/*:: as any*/),
  (v6/*:: as any*/)
],
v8 = [
  {
    "kind": "Variable",
    "name": "version",
    "variableName": "to"
  }
],
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v10 = [
  (v5/*:: as any*/),
  (v6/*:: as any*/),
  (v9/*:: as any*/)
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
    "name": "HistoryDiffQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "tasksPage",
        "plural": false,
        "selections": [
          {
            "alias": "before",
            "args": (v4/*:: as any*/),
            "concreteType": "TasksPageVersion",
            "kind": "LinkedField",
            "name": "pageVersion",
            "plural": false,
            "selections": (v7/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "after",
            "args": (v8/*:: as any*/),
            "concreteType": "TasksPageVersion",
            "kind": "LinkedField",
            "name": "pageVersion",
            "plural": false,
            "selections": (v7/*:: as any*/),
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
      (v0/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "HistoryDiffQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "tasksPage",
        "plural": false,
        "selections": [
          {
            "alias": "before",
            "args": (v4/*:: as any*/),
            "concreteType": "TasksPageVersion",
            "kind": "LinkedField",
            "name": "pageVersion",
            "plural": false,
            "selections": (v10/*:: as any*/),
            "storageKey": null
          },
          {
            "alias": "after",
            "args": (v8/*:: as any*/),
            "concreteType": "TasksPageVersion",
            "kind": "LinkedField",
            "name": "pageVersion",
            "plural": false,
            "selections": (v10/*:: as any*/),
            "storageKey": null
          },
          (v9/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "6e4dc1d5bdbe6c0cb8cc49848a380415",
    "id": null,
    "metadata": {},
    "name": "HistoryDiffQuery",
    "operationKind": "query",
    "text": "query HistoryDiffQuery(\n  $page: String!\n  $from: Int!\n  $to: Int!\n) {\n  tasksPage(page: $page) {\n    before: pageVersion(version: $from) {\n      title\n      body\n      id\n    }\n    after: pageVersion(version: $to) {\n      title\n      body\n      id\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "1be7d556796e0a9bc43e4f36a98f74ca";

export default node;
