/**
 * @generated SignedSource<<1fddaaff7a32dc17c1b1554eb4b67b2c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type linksRelateMutation$variables = {
  page: string;
  related: string;
};
export type linksRelateMutation$data = {
  readonly tasksRelatePages: {
    readonly id: string;
    readonly related: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
  };
};
export type linksRelateMutation = {
  response: linksRelateMutation$data;
  variables: linksRelateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "page"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "related"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "page",
        "variableName": "page"
      },
      {
        "kind": "Variable",
        "name": "related",
        "variableName": "related"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksRelatePages",
    "plural": false,
    "selections": [
      (v1/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "related",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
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
    "name": "linksRelateMutation",
    "selections": (v2/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "linksRelateMutation",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "d055190f19629e494c0ae57ebaf28ade",
    "id": null,
    "metadata": {},
    "name": "linksRelateMutation",
    "operationKind": "mutation",
    "text": "mutation linksRelateMutation(\n  $page: String!\n  $related: String!\n) {\n  tasksRelatePages(page: $page, related: $related) {\n    id\n    related {\n      id\n      path\n      title\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "b4419a29706e4da73302193baffc79d7";

export default node;
