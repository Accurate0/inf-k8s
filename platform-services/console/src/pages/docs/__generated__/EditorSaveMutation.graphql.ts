/**
 * @generated SignedSource<<6f41d5ffee8332adfcea4e4a789aa6f7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksUpdatePageInput = {
  agent?: string | null | undefined;
  baseVersion: number;
  body?: string | null | undefined;
  message?: string | null | undefined;
  page: string;
  slug?: string | null | undefined;
  title?: string | null | undefined;
};
export type EditorSaveMutation$variables = {
  input: TasksUpdatePageInput;
};
export type EditorSaveMutation$data = {
  readonly tasksUpdatePage: {
    readonly body: string;
    readonly id: string;
    readonly path: string;
    readonly slug: string;
    readonly title: string;
    readonly updatedAt: string;
    readonly updatedBy: string;
    readonly version: number;
  };
};
export type EditorSaveMutation = {
  response: EditorSaveMutation$data;
  variables: EditorSaveMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksUpdatePage",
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
    "name": "EditorSaveMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EditorSaveMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "7113310f22b12efa243ade65c8aeaeb8",
    "id": null,
    "metadata": {},
    "name": "EditorSaveMutation",
    "operationKind": "mutation",
    "text": "mutation EditorSaveMutation(\n  $input: TasksUpdatePageInput!\n) {\n  tasksUpdatePage(input: $input) {\n    id\n    slug\n    path\n    title\n    body\n    version\n    updatedBy\n    updatedAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "942749e3c3f0107aa07ecad561b44223";

export default node;
