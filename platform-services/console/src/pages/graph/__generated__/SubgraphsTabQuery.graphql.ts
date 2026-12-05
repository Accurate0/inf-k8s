/**
 * @generated SignedSource<<27d5a5663e0e80f6e7dddddbe4210333>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SubgraphsTabQuery$variables = Record<PropertyKey, never>;
export type SubgraphsTabQuery$data = {
  readonly graphSupergraph: {
    readonly subgraphs: ReadonlyArray<{
      readonly fluxApp: {
        readonly name: string;
        readonly ready: boolean;
        readonly reconciling: boolean;
        readonly suspended: boolean;
      } | null | undefined;
      readonly name: string;
      readonly rootFields: ReadonlyArray<{
        readonly field: {
          readonly arguments: ReadonlyArray<{
            readonly name: string;
            readonly type: string;
          }>;
          readonly deprecationReason: string | null | undefined;
          readonly name: string;
          readonly scopes: ReadonlyArray<string>;
          readonly type: string;
        };
        readonly operation: string;
      }>;
      readonly scopes: ReadonlyArray<{
        readonly clients: ReadonlyArray<string>;
        readonly description: string | null | undefined;
        readonly groups: ReadonlyArray<string>;
        readonly name: string;
      }>;
      readonly traffic: {
        readonly errorsPerSecond: number | null | undefined;
        readonly p95Ms: number | null | undefined;
        readonly requestsPerSecond: number | null | undefined;
      } | null | undefined;
      readonly types: ReadonlyArray<string>;
      readonly url: string;
    }>;
  } | null | undefined;
};
export type SubgraphsTabQuery = {
  response: SubgraphsTabQuery$data;
  variables: SubgraphsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "types",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ready",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "reconciling",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "suspended",
  "storageKey": null
},
v6 = {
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
      "name": "errorsPerSecond",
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
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "GraphRootField",
  "kind": "LinkedField",
  "name": "rootFields",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "operation",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "GraphField",
      "kind": "LinkedField",
      "name": "field",
      "plural": false,
      "selections": [
        (v0/*:: as any*/),
        (v7/*:: as any*/),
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
            (v0/*:: as any*/),
            (v7/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "concreteType": "GraphScope",
  "kind": "LinkedField",
  "name": "scopes",
  "plural": true,
  "selections": [
    (v0/*:: as any*/),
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
      "name": "groups",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "clients",
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "SubgraphsTabQuery",
    "selections": [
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
            "selections": [
              (v0/*:: as any*/),
              (v1/*:: as any*/),
              (v2/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "FluxApp",
                "kind": "LinkedField",
                "name": "fluxApp",
                "plural": false,
                "selections": [
                  (v0/*:: as any*/),
                  (v3/*:: as any*/),
                  (v4/*:: as any*/),
                  (v5/*:: as any*/)
                ],
                "storageKey": null
              },
              (v6/*:: as any*/),
              (v8/*:: as any*/),
              (v9/*:: as any*/)
            ],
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
    "name": "SubgraphsTabQuery",
    "selections": [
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
            "selections": [
              (v0/*:: as any*/),
              (v1/*:: as any*/),
              (v2/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "FluxApp",
                "kind": "LinkedField",
                "name": "fluxApp",
                "plural": false,
                "selections": [
                  (v0/*:: as any*/),
                  (v3/*:: as any*/),
                  (v4/*:: as any*/),
                  (v5/*:: as any*/),
                  {
                    "alias": null,
                    "args": null,
                    "kind": "ScalarField",
                    "name": "id",
                    "storageKey": null
                  }
                ],
                "storageKey": null
              },
              (v6/*:: as any*/),
              (v8/*:: as any*/),
              (v9/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "31d84beca08096ffb259cfc3fd20957c",
    "id": null,
    "metadata": {},
    "name": "SubgraphsTabQuery",
    "operationKind": "query",
    "text": "query SubgraphsTabQuery {\n  graphSupergraph {\n    subgraphs {\n      name\n      url\n      types\n      fluxApp {\n        name\n        ready\n        reconciling\n        suspended\n        id\n      }\n      traffic {\n        requestsPerSecond\n        errorsPerSecond\n        p95Ms\n      }\n      rootFields {\n        operation\n        field {\n          name\n          type\n          scopes\n          deprecationReason\n          arguments {\n            name\n            type\n          }\n        }\n      }\n      scopes {\n        name\n        description\n        groups\n        clients\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "d669ff07296aa4dd4f68371ff78220ad";

export default node;
