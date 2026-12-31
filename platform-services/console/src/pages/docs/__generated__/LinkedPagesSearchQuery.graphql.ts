/**
 * @generated SignedSource<<3974acac34999156e890d46d1202278e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type LinkedPagesSearchQuery$variables = {
  query: string;
  space?: string | null | undefined;
};
export type LinkedPagesSearchQuery$data = {
  readonly tasksPageSearch: {
    readonly edges: ReadonlyArray<{
      readonly node: {
        readonly id: string;
        readonly path: string;
        readonly status: TasksPageStatus;
        readonly title: string;
      };
    }>;
  } | null | undefined;
};
export type LinkedPagesSearchQuery = {
  response: LinkedPagesSearchQuery$data;
  variables: LinkedPagesSearchQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "query"
  },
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
        "fields": [
          {
            "kind": "Variable",
            "name": "space",
            "variableName": "space"
          }
        ],
        "kind": "ObjectValue",
        "name": "filter"
      },
      {
        "kind": "Literal",
        "name": "first",
        "value": 8
      },
      {
        "kind": "Variable",
        "name": "query",
        "variableName": "query"
      }
    ],
    "concreteType": "TasksPageSearchConnection",
    "kind": "LinkedField",
    "name": "tasksPageSearch",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksPageSearchEdge",
        "kind": "LinkedField",
        "name": "edges",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksPage",
            "kind": "LinkedField",
            "name": "node",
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
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "LinkedPagesSearchQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "LinkedPagesSearchQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "996df610beef7fbcf1199322b6e875ac",
    "id": null,
    "metadata": {},
    "name": "LinkedPagesSearchQuery",
    "operationKind": "query",
    "text": "query LinkedPagesSearchQuery(\n  $query: String!\n  $space: String\n) {\n  tasksPageSearch(query: $query, filter: {space: $space}, first: 8) {\n    edges {\n      node {\n        id\n        path\n        title\n        status\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "ff2b2a073edadbab2bd4bd713f4f74e0";

export default node;
