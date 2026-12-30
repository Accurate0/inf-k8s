/**
 * @generated SignedSource<<3e35469f22d41aff4010f3dea67e1e41>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TaskPageAppsQuery$variables = Record<PropertyKey, never>;
export type TaskPageAppsQuery$data = {
  readonly fluxApps: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
};
export type TaskPageAppsQuery = {
  response: TaskPageAppsQuery$data;
  variables: TaskPageAppsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "TaskPageAppsQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApps",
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
    "name": "TaskPageAppsQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApps",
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
    "cacheID": "572983c08a2360521d245bc99ebb5a80",
    "id": null,
    "metadata": {},
    "name": "TaskPageAppsQuery",
    "operationKind": "query",
    "text": "query TaskPageAppsQuery {\n  fluxApps {\n    name\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ecd1db3d8bf778b05f2ffd09d9d4e67d";

export default node;
