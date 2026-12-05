/**
 * @generated SignedSource<<b0d6a795578deccc7e7c5cf1b64b7534>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SchemaTabQuery$variables = Record<PropertyKey, never>;
export type SchemaTabQuery$data = {
  readonly graphSupergraph: {
    readonly subgraphs: ReadonlyArray<{
      readonly name: string;
    }>;
    readonly types: ReadonlyArray<{
      readonly fieldCount: number;
      readonly fields: ReadonlyArray<{
        readonly name: string;
      }>;
      readonly kind: string;
      readonly name: string;
      readonly subgraphs: ReadonlyArray<string>;
    }>;
  } | null | undefined;
};
export type SchemaTabQuery = {
  response: SchemaTabQuery$data;
  variables: SchemaTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v1 = [
  (v0/*:: as any*/)
],
v2 = [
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
        "concreteType": "GraphSubgraph",
        "kind": "LinkedField",
        "name": "subgraphs",
        "plural": true,
        "selections": (v1/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphType",
        "kind": "LinkedField",
        "name": "types",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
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
            "name": "subgraphs",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fieldCount",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "GraphField",
            "kind": "LinkedField",
            "name": "fields",
            "plural": true,
            "selections": (v1/*:: as any*/),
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
    "name": "SchemaTabQuery",
    "selections": (v2/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "SchemaTabQuery",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "fc73c6f06d95386909f43332f1becb03",
    "id": null,
    "metadata": {},
    "name": "SchemaTabQuery",
    "operationKind": "query",
    "text": "query SchemaTabQuery {\n  graphSupergraph {\n    subgraphs {\n      name\n    }\n    types {\n      name\n      kind\n      subgraphs\n      fieldCount\n      fields {\n        name\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "215357317e5297805b1bdefe423387a0";

export default node;
