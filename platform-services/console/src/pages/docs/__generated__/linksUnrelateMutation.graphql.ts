/**
 * @generated SignedSource<<a8b42d96ae690d0225900bb52ba7b372>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type linksUnrelateMutation$variables = {
  page: string;
  related: string;
};
export type linksUnrelateMutation$data = {
  readonly tasksUnrelatePages: {
    readonly id: string;
    readonly related: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
  };
};
export type linksUnrelateMutation = {
  response: linksUnrelateMutation$data;
  variables: linksUnrelateMutation$variables;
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
    "name": "tasksUnrelatePages",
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
    "name": "linksUnrelateMutation",
    "selections": (v2/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "linksUnrelateMutation",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "96a6119b383f09be54bb20a4a1ec8137",
    "id": null,
    "metadata": {},
    "name": "linksUnrelateMutation",
    "operationKind": "mutation",
    "text": "mutation linksUnrelateMutation(\n  $page: String!\n  $related: String!\n) {\n  tasksUnrelatePages(page: $page, related: $related) {\n    id\n    related {\n      id\n      path\n      title\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "68768926521a29243c7a05beed26755c";

export default node;
