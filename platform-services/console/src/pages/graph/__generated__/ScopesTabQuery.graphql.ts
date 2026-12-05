/**
 * @generated SignedSource<<eb2557de73a50e1f691cff22bf015406>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ScopesTabQuery$variables = Record<PropertyKey, never>;
export type ScopesTabQuery$data = {
  readonly graphSupergraph: {
    readonly scopes: ReadonlyArray<{
      readonly clients: ReadonlyArray<string>;
      readonly description: string | null | undefined;
      readonly fields: ReadonlyArray<string>;
      readonly groups: ReadonlyArray<string>;
      readonly name: string;
      readonly subgraph: string;
    }>;
  } | null | undefined;
};
export type ScopesTabQuery = {
  response: ScopesTabQuery$data;
  variables: ScopesTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "GraphSupergraph",
    "kind": "LinkedField",
    "name": "graphSupergraph",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphScope",
        "kind": "LinkedField",
        "name": "scopes",
        "plural": true,
        "selections": [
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
            "name": "description",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "subgraph",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "groups",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "clients",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fields",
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
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "ScopesTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ScopesTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "e4d9ba179bc7197b0ffb3daf29e5bbbf",
    "id": null,
    "metadata": {},
    "name": "ScopesTabQuery",
    "operationKind": "query",
    "text": "query ScopesTabQuery {\n  graphSupergraph {\n    scopes {\n      name\n      description\n      subgraph\n      groups\n      clients\n      fields\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "d954e5ccc703a241ee1366d7293b1da4";

export default node;
