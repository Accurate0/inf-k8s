/**
 * @generated SignedSource<<cf1939157e8a12c01d9a6a247b763593>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TaskPageUsersQuery$variables = Record<PropertyKey, never>;
export type TaskPageUsersQuery$data = {
  readonly tasksUsers: ReadonlyArray<{
    readonly displayName: string | null | undefined;
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  }> | null | undefined;
};
export type TaskPageUsersQuery = {
  response: TaskPageUsersQuery$data;
  variables: TaskPageUsersQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "TasksUser",
    "kind": "LinkedField",
    "name": "tasksUsers",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "kind",
        "storageKey": null
      },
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
        "name": "displayName",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "TaskPageUsersQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "TaskPageUsersQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "09c611b81c3bda5a91a4f672cbaefc24",
    "id": null,
    "metadata": {},
    "name": "TaskPageUsersQuery",
    "operationKind": "query",
    "text": "query TaskPageUsersQuery {\n  tasksUsers {\n    kind\n    name\n    displayName\n  }\n}\n"
  }
};
})();

(node as any).hash = "bf15811bf3e44e1f67b7d4667b12b2d3";

export default node;
