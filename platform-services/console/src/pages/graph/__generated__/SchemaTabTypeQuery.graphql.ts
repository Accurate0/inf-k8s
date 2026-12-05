/**
 * @generated SignedSource<<630def12ce4bb7267837e02f32d7f4aa>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SchemaTabTypeQuery$variables = {
  name: string;
};
export type SchemaTabTypeQuery$data = {
  readonly graphSupergraph: {
    readonly type: {
      readonly description: string | null | undefined;
      readonly fields: ReadonlyArray<{
        readonly arguments: ReadonlyArray<{
          readonly defaultValue: string | null | undefined;
          readonly description: string | null | undefined;
          readonly name: string;
          readonly type: string;
        }>;
        readonly deprecationReason: string | null | undefined;
        readonly description: string | null | undefined;
        readonly name: string;
        readonly scopes: ReadonlyArray<string>;
        readonly subgraphs: ReadonlyArray<string>;
        readonly type: string;
      }>;
      readonly keys: ReadonlyArray<string>;
      readonly kind: string;
      readonly members: ReadonlyArray<string>;
      readonly name: string;
      readonly subgraphs: ReadonlyArray<string>;
      readonly values: ReadonlyArray<string>;
    } | null | undefined;
  } | null | undefined;
};
export type SchemaTabTypeQuery = {
  response: SchemaTabTypeQuery$data;
  variables: SchemaTabTypeQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "name"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "description",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "subgraphs",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v5 = [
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
        "args": [
          {
            "kind": "Variable",
            "name": "name",
            "variableName": "name"
          }
        ],
        "concreteType": "GraphType",
        "kind": "LinkedField",
        "name": "type",
        "plural": false,
        "selections": [
          (v1/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "kind",
            "storageKey": null
          },
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "keys",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "values",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "members",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "GraphField",
            "kind": "LinkedField",
            "name": "fields",
            "plural": true,
            "selections": [
              (v1/*:: as any*/),
              (v4/*:: as any*/),
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "scopes",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "deprecationReason",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "concreteType": "GraphArgument",
                "kind": "LinkedField",
                "name": "arguments",
                "plural": true,
                "selections": [
                  (v1/*:: as any*/),
                  (v4/*:: as any*/),
                  {
                    "alias": null,
                    "args": null,
                    "kind": "ScalarField",
                    "name": "defaultValue",
                    "storageKey": null
                  },
                  (v2/*:: as any*/)
                ],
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
    "name": "SchemaTabTypeQuery",
    "selections": (v5/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "SchemaTabTypeQuery",
    "selections": (v5/*:: as any*/)
  },
  "params": {
    "cacheID": "36b0af38fad00891e16637f3e096d37f",
    "id": null,
    "metadata": {},
    "name": "SchemaTabTypeQuery",
    "operationKind": "query",
    "text": "query SchemaTabTypeQuery(\n  $name: String!\n) {\n  graphSupergraph {\n    type(name: $name) {\n      name\n      kind\n      description\n      subgraphs\n      keys\n      values\n      members\n      fields {\n        name\n        type\n        description\n        subgraphs\n        scopes\n        deprecationReason\n        arguments {\n          name\n          type\n          defaultValue\n          description\n        }\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c70ced67a130a1e985cfba60612d9735";

export default node;
