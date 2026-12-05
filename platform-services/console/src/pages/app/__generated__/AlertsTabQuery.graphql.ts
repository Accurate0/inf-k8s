/**
 * @generated SignedSource<<39f7b2d77eacdc42866cb220a20857c4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FluxAppAlertSource = "LOKI" | "PROMETHEUS" | "%future added value";
export type FluxAppAlertState = "FIRING" | "INACTIVE" | "PENDING" | "%future added value";
export type AlertsTabQuery$variables = {
  name: string;
};
export type AlertsTabQuery$data = {
  readonly fluxApp: {
    readonly alerts: ReadonlyArray<{
      readonly declared: boolean;
      readonly description: string | null | undefined;
      readonly forSeconds: number;
      readonly healthy: boolean;
      readonly instances: ReadonlyArray<{
        readonly activeAt: string | null | undefined;
        readonly labels: ReadonlyArray<{
          readonly name: string;
          readonly value: string;
        }>;
        readonly state: FluxAppAlertState;
        readonly value: string | null | undefined;
      }>;
      readonly lastError: string | null | undefined;
      readonly lastEvaluatedAt: string | null | undefined;
      readonly name: string;
      readonly query: string;
      readonly severity: string | null | undefined;
      readonly source: FluxAppAlertSource;
      readonly state: FluxAppAlertState;
      readonly summary: string | null | undefined;
    }> | null | undefined;
  } | null | undefined;
};
export type AlertsTabQuery = {
  response: AlertsTabQuery$data;
  variables: AlertsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "name"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "state",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "value",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxAppAlert",
  "kind": "LinkedField",
  "name": "alerts",
  "plural": true,
  "selections": [
    (v2/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "source",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "declared",
      "storageKey": null
    },
    (v3/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "severity",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "summary",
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
      "name": "query",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "forSeconds",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "healthy",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "lastError",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "lastEvaluatedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxAppAlertInstance",
      "kind": "LinkedField",
      "name": "instances",
      "plural": true,
      "selections": [
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "activeAt",
          "storageKey": null
        },
        (v4/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "FluxAppAlertLabel",
          "kind": "LinkedField",
          "name": "labels",
          "plural": true,
          "selections": [
            (v2/*:: as any*/),
            (v4/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "AlertsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v5/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AlertsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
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
      }
    ]
  },
  "params": {
    "cacheID": "8265044f3355621b45fc8e4e70819830",
    "id": null,
    "metadata": {},
    "name": "AlertsTabQuery",
    "operationKind": "query",
    "text": "query AlertsTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    alerts {\n      name\n      source\n      declared\n      state\n      severity\n      summary\n      description\n      query\n      forSeconds\n      healthy\n      lastError\n      lastEvaluatedAt\n      instances {\n        state\n        activeAt\n        value\n        labels {\n          name\n          value\n        }\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ba6c8ba836b41bcb7e0da2b0afd9de8e";

export default node;
