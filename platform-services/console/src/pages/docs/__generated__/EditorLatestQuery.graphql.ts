/**
 * @generated SignedSource<<9d727ced4f87a4c631d19cc09a38f53b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type EditorLatestQuery$variables = {
  page: string;
};
export type EditorLatestQuery$data = {
  readonly tasksPage: {
    readonly body: string;
    readonly id: string;
    readonly title: string;
    readonly updatedAt: string;
    readonly updatedBy: string;
    readonly version: number;
  } | null | undefined;
};
export type EditorLatestQuery = {
  response: EditorLatestQuery$data;
  variables: EditorLatestQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "page"
  }
],
v1 = [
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
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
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
        "name": "body",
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
        "name": "updatedBy",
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
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "EditorLatestQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EditorLatestQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "e3a328b9d146a67294090f6955ac1e1d",
    "id": null,
    "metadata": {},
    "name": "EditorLatestQuery",
    "operationKind": "query",
    "text": "query EditorLatestQuery(\n  $page: String!\n) {\n  tasksPage(page: $page) {\n    id\n    title\n    body\n    version\n    updatedBy\n    updatedAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "b9ef34fb60db7105ae0216b2cae067f9";

export default node;
