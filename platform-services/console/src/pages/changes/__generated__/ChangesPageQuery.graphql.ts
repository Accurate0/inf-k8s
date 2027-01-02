/**
 * @generated SignedSource<<4fde08614c44f335f70323b2a65e1d5a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ChangesPageQuery$variables = Record<PropertyKey, never>;
export type ChangesPageQuery$data = {
  readonly fluxApps: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
};
export type ChangesPageQuery = {
  response: ChangesPageQuery$data;
  variables: ChangesPageQuery$variables;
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
    "name": "ChangesPageQuery",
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
    "name": "ChangesPageQuery",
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
    "cacheID": "e17b17d7b917597e317f296d84a9f4d1",
    "id": null,
    "metadata": {},
    "name": "ChangesPageQuery",
    "operationKind": "query",
    "text": "query ChangesPageQuery {\n  fluxApps {\n    name\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "0c332dc68e533468a0c18f068b6aed32";

export default node;
