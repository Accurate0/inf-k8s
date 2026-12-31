/**
 * @generated SignedSource<<fdae0b88b1a577515cabe3d2742c8625>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type TasksSpaceEventKind = "CREATED" | "DELETED" | "EDITED" | "LINKED" | "MOVED" | "STATUS" | "%future added value";
export type PagesPageSpaceEventsSubscription$variables = {
  space: string;
};
export type PagesPageSpaceEventsSubscription$data = {
  readonly tasksSpaceEvents: {
    readonly actor: string;
    readonly kind: TasksSpaceEventKind;
    readonly page: {
      readonly id: string;
      readonly parentId: string | null | undefined;
      readonly path: string;
      readonly position: string;
      readonly slug: string;
      readonly status: TasksPageStatus;
      readonly title: string;
      readonly updatedAt: string;
      readonly updatedBy: string;
      readonly version: number;
    } | null | undefined;
    readonly pageId: string;
  };
};
export type PagesPageSpaceEventsSubscription = {
  response: PagesPageSpaceEventsSubscription$data;
  variables: PagesPageSpaceEventsSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "space"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "space",
        "variableName": "space"
      }
    ],
    "concreteType": "TasksSpaceEvent",
    "kind": "LinkedField",
    "name": "tasksSpaceEvents",
    "plural": false,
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
        "name": "actor",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "pageId",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPage",
        "kind": "LinkedField",
        "name": "page",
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
            "name": "status",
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
            "name": "parentId",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "position",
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
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PagesPageSpaceEventsSubscription",
    "selections": (v1/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageSpaceEventsSubscription",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "a6b52f4a28c6690ca7851ae31789dfac",
    "id": null,
    "metadata": {},
    "name": "PagesPageSpaceEventsSubscription",
    "operationKind": "subscription",
    "text": "subscription PagesPageSpaceEventsSubscription(\n  $space: String!\n) {\n  tasksSpaceEvents(space: $space) {\n    kind\n    actor\n    pageId\n    page {\n      id\n      slug\n      path\n      title\n      status\n      version\n      parentId\n      position\n      updatedBy\n      updatedAt\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "5b2f4a8eb9994fe0d6520612cfca41bb";

export default node;
