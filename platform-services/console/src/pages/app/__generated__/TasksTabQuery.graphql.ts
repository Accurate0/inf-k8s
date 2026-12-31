/**
 * @generated SignedSource<<28ad528250e383c4818c08ede7aab22a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksStatus = "ACTIVE" | "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "OBSOLETE" | "OUTDATED" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "REFERENCE" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
export type TasksTabQuery$variables = {
  includeClosed: boolean;
  name: string;
};
export type TasksTabQuery$data = {
  readonly fluxApp: {
    readonly tasks: ReadonlyArray<{
      readonly assignees: ReadonlyArray<{
        readonly kind: TasksAssigneeKind;
        readonly name: string;
      }>;
      readonly id: string;
      readonly priority: TasksPriority;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
      readonly updatedAt: string;
    }>;
  } | null | undefined;
};
export type TasksTabQuery = {
  response: TasksTabQuery$data;
  variables: TasksTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "includeClosed"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "name"
},
v2 = [
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": [
    {
      "kind": "Variable",
      "name": "includeClosed",
      "variableName": "includeClosed"
    }
  ],
  "concreteType": "TasksTask",
  "kind": "LinkedField",
  "name": "tasks",
  "plural": true,
  "selections": [
    (v3/*:: as any*/),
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
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "priority",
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
      "args": null,
      "concreteType": "TasksAssignee",
      "kind": "LinkedField",
      "name": "assignees",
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
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "TasksTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v2/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v4/*:: as any*/)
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
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "TasksTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v2/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v4/*:: as any*/),
          (v3/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "84d9afa24e5fee000245fb99ea4d4a4f",
    "id": null,
    "metadata": {},
    "name": "TasksTabQuery",
    "operationKind": "query",
    "text": "query TasksTabQuery(\n  $name: String!\n  $includeClosed: Boolean!\n) {\n  fluxApp(name: $name) {\n    tasks(includeClosed: $includeClosed) {\n      id\n      ref\n      type\n      title\n      status\n      priority\n      updatedAt\n      assignees {\n        kind\n        name\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "5a44da45eb569b91b66d2be0599b8448";

export default node;
