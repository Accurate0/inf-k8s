/**
 * @generated SignedSource<<0c9e0af1eff187d91f955b4f8264e051>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type OperationsTabQuery$variables = Record<PropertyKey, never>;
export type OperationsTabQuery$data = {
  readonly graphSupergraph: {
    readonly operations: ReadonlyArray<{
      readonly document: string | null | undefined;
      readonly id: string | null | undefined;
      readonly kind: string | null | undefined;
      readonly name: string | null | undefined;
      readonly persisted: boolean;
      readonly rootFields: ReadonlyArray<string>;
      readonly traffic: {
        readonly p95Ms: number | null | undefined;
        readonly requestsPerSecond: number | null | undefined;
      } | null | undefined;
    }>;
  } | null | undefined;
};
export type OperationsTabQuery = {
  response: OperationsTabQuery$data;
  variables: OperationsTabQuery$variables;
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
        "concreteType": "GraphOperation",
        "kind": "LinkedField",
        "name": "operations",
        "plural": true,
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
            "name": "name",
            "storageKey": null
          },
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
            "name": "document",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "rootFields",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "persisted",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "GraphTraffic",
            "kind": "LinkedField",
            "name": "traffic",
            "plural": false,
            "selections": [
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "requestsPerSecond",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "p95Ms",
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
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "OperationsTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "OperationsTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "f62d60a2ef13c12a079b76b822017cea",
    "id": null,
    "metadata": {},
    "name": "OperationsTabQuery",
    "operationKind": "query",
    "text": "query OperationsTabQuery {\n  graphSupergraph {\n    operations {\n      id\n      name\n      kind\n      document\n      rootFields\n      persisted\n      traffic {\n        requestsPerSecond\n        p95Ms\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "1a8c5a5adc0bea2265365b3ea85108d6";

export default node;
