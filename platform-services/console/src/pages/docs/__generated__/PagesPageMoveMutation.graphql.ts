/**
 * @generated SignedSource<<3a45e6731362f418132f804678705bf9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PagesPageMoveMutation$variables = {
  after?: string | null | undefined;
  before?: string | null | undefined;
  page: string;
  parent?: string | null | undefined;
};
export type PagesPageMoveMutation$data = {
  readonly tasksMovePage: {
    readonly id: string;
    readonly parentId: string | null | undefined;
    readonly position: string;
  };
};
export type PagesPageMoveMutation = {
  response: PagesPageMoveMutation$data;
  variables: PagesPageMoveMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "after"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "before"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "page"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "parent"
},
v4 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "after",
        "variableName": "after"
      },
      {
        "kind": "Variable",
        "name": "before",
        "variableName": "before"
      },
      {
        "kind": "Variable",
        "name": "page",
        "variableName": "page"
      },
      {
        "kind": "Variable",
        "name": "parent",
        "variableName": "parent"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksMovePage",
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
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "PagesPageMoveMutation",
    "selections": (v4/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "PagesPageMoveMutation",
    "selections": (v4/*:: as any*/)
  },
  "params": {
    "cacheID": "79f1393872f2fe84eb6f26c2838aa61e",
    "id": null,
    "metadata": {},
    "name": "PagesPageMoveMutation",
    "operationKind": "mutation",
    "text": "mutation PagesPageMoveMutation(\n  $page: String!\n  $parent: String\n  $after: String\n  $before: String\n) {\n  tasksMovePage(page: $page, parent: $parent, after: $after, before: $before) {\n    id\n    parentId\n    position\n  }\n}\n"
  }
};
})();

(node as any).hash = "7d052ec7520bc4664fa861f7a10d99cb";

export default node;
