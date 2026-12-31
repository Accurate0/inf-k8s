/**
 * @generated SignedSource<<8988b9b12c6f1114e9739dd89366695f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ProseBoardsQuery$variables = Record<PropertyKey, never>;
export type ProseBoardsQuery$data = {
  readonly tasksBoards: ReadonlyArray<{
    readonly key: string;
  }> | null | undefined;
};
export type ProseBoardsQuery = {
  response: ProseBoardsQuery$data;
  variables: ProseBoardsQuery$variables;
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
    "name": "ProseBoardsQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksBoard",
        "kind": "LinkedField",
        "name": "tasksBoards",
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
    "name": "ProseBoardsQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksBoard",
        "kind": "LinkedField",
        "name": "tasksBoards",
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
    "cacheID": "bdaa79bf7a0337e168bc8da03980df50",
    "id": null,
    "metadata": {},
    "name": "ProseBoardsQuery",
    "operationKind": "query",
    "text": "query ProseBoardsQuery {\n  tasksBoards {\n    key\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "2f1028f28dcc88343f759d82dfdec42c";

export default node;
