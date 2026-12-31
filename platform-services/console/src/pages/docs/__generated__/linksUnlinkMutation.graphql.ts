/**
 * @generated SignedSource<<70ca3918035a91c7fd6e0a66164aa50a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type linksUnlinkMutation$variables = {
  page: string;
  ref: string;
};
export type linksUnlinkMutation$data = {
  readonly tasksUnlinkPage: {
    readonly id: string;
    readonly tasks: ReadonlyArray<{
      readonly id: string;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
    }>;
  };
};
export type linksUnlinkMutation = {
  response: linksUnlinkMutation$data;
  variables: linksUnlinkMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "page"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "ref"
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = [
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
        "name": "ref",
        "variableName": "ref"
      }
    ],
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksUnlinkPage",
    "plural": false,
    "selections": [
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksTask",
        "kind": "LinkedField",
        "name": "tasks",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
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
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "linksUnlinkMutation",
    "selections": (v3/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "linksUnlinkMutation",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "f768518b5d26f6877db06bde6d414dc8",
    "id": null,
    "metadata": {},
    "name": "linksUnlinkMutation",
    "operationKind": "mutation",
    "text": "mutation linksUnlinkMutation(\n  $ref: String!\n  $page: String!\n) {\n  tasksUnlinkPage(ref: $ref, page: $page) {\n    id\n    tasks {\n      id\n      ref\n      type\n      title\n      status\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1ef13c3dda699d24c8bbe5d5f9ffeaad";

export default node;
