/**
 * @generated SignedSource<<a20c0ce7ac563eba7b368f4a5661682b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type PagesPageStatusMutation$variables = {
  page: string;
  status: TasksPageStatus;
};
export type PagesPageStatusMutation$data = {
  readonly tasksSetPageStatus: {
    readonly id: string;
    readonly status: TasksPageStatus;
    readonly updatedAt: string;
    readonly updatedBy: string;
  };
};
export type PagesPageStatusMutation = {
  response: PagesPageStatusMutation$data;
  variables: PagesPageStatusMutation$variables;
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
    "name": "status"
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
      },
      {
        "kind": "Variable",
        "name": "status",
        "variableName": "status"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksSetPageStatus",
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
        "name": "status",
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
    "name": "PagesPageStatusMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageStatusMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "faef366255517df490b02fff98286da9",
    "id": null,
    "metadata": {},
    "name": "PagesPageStatusMutation",
    "operationKind": "mutation",
    "text": "mutation PagesPageStatusMutation(\n  $page: String!\n  $status: TasksPageStatus!\n) {\n  tasksSetPageStatus(page: $page, status: $status) {\n    id\n    status\n    updatedBy\n    updatedAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "6eee8410bbaf7c9226640914ba6c3501";

export default node;
