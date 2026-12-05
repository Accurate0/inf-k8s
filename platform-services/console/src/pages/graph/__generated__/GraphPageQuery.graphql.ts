/**
 * @generated SignedSource<<6f0f3eec6a14228320211e3cfdb9db09>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GraphPageQuery$variables = Record<PropertyKey, never>;
export type GraphPageQuery$data = {
  readonly graphSupergraph: {
    readonly buildFailures: number | null | undefined;
    readonly errors: ReadonlyArray<{
      readonly code: string;
      readonly perSecond: number;
    }>;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly rateLimitedPerSecond: number | null | undefined;
    readonly subgraphs: ReadonlyArray<{
      readonly name: string;
    }>;
    readonly traffic: {
      readonly p95Ms: number | null | undefined;
      readonly requestsPerSecond: number | null | undefined;
    } | null | undefined;
    readonly types: ReadonlyArray<{
      readonly name: string;
    }>;
  } | null | undefined;
};
export type GraphPageQuery = {
  response: GraphPageQuery$data;
  variables: GraphPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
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
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "rateLimitedPerSecond",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "buildFailures",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "concreteType": "GraphErrorRate",
  "kind": "LinkedField",
  "name": "errors",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "code",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "perSecond",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v5 = [
  (v4/*:: as any*/)
],
v6 = {
  "alias": null,
  "args": null,
  "concreteType": "GraphSubgraph",
  "kind": "LinkedField",
  "name": "subgraphs",
  "plural": true,
  "selections": (v5/*:: as any*/),
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "GraphType",
  "kind": "LinkedField",
  "name": "types",
  "plural": true,
  "selections": (v5/*:: as any*/),
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "GraphPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphSupergraph",
        "kind": "LinkedField",
        "name": "graphSupergraph",
        "plural": false,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApp",
            "plural": false,
            "selections": (v5/*:: as any*/),
            "storageKey": null
          }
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
    "name": "GraphPageQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GraphSupergraph",
        "kind": "LinkedField",
        "name": "graphSupergraph",
        "plural": false,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxApp",
            "kind": "LinkedField",
            "name": "fluxApp",
            "plural": false,
            "selections": [
              (v4/*:: as any*/),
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
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "3164730d5709a88af67e618579a8de50",
    "id": null,
    "metadata": {},
    "name": "GraphPageQuery",
    "operationKind": "query",
    "text": "query GraphPageQuery {\n  graphSupergraph {\n    traffic {\n      requestsPerSecond\n      p95Ms\n    }\n    rateLimitedPerSecond\n    buildFailures\n    errors {\n      code\n      perSecond\n    }\n    subgraphs {\n      name\n    }\n    types {\n      name\n    }\n    fluxApp {\n      name\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "b94740fcd0d1d7a843c57261265bfb02";

export default node;
