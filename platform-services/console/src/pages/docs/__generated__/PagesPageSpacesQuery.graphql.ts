/**
 * @generated SignedSource<<46ab5ee4914d0b18c7eb81d9c8b510b0>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PagesPageSpacesQuery$variables = Record<PropertyKey, never>;
export type PagesPageSpacesQuery$data = {
  readonly tasksSpaces: ReadonlyArray<{
    readonly key: string;
  }> | null | undefined;
};
export type PagesPageSpacesQuery = {
  response: PagesPageSpacesQuery$data;
  variables: PagesPageSpacesQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "PagesPageSpacesQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpaces",
        "plural": true,
        "selections": [
          (v0/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "PagesPageSpacesQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksSpace",
        "kind": "LinkedField",
        "name": "tasksSpaces",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "0eebeac83af3951fa3ed0150c1a1a693",
    "id": null,
    "metadata": {},
    "name": "PagesPageSpacesQuery",
    "operationKind": "query",
    "text": "query PagesPageSpacesQuery {\n  tasksSpaces {\n    key\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "167587a263fb64c1c64a2e14088bcb58";

export default node;
