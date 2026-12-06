/**
 * @generated SignedSource<<a09f59f8ab90db6cae3296f03c193e8e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FluxAppAlertSource = "LOKI" | "PROMETHEUS" | "%future added value";
export type FluxAppAlertState = "FIRING" | "INACTIVE" | "PENDING" | "%future added value";
export type AlertsPageQuery$variables = {
  active: boolean;
};
export type AlertsPageQuery$data = {
  readonly fluxAppAlerts: ReadonlyArray<{
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly instances: ReadonlyArray<{
      readonly fluxApp: {
        readonly name: string;
      } | null | undefined;
      readonly labels: ReadonlyArray<{
        readonly name: string;
        readonly value: string;
      }>;
      readonly namespace: string | null | undefined;
      readonly state: FluxAppAlertState;
    }>;
    readonly name: string;
    readonly severity: string | null | undefined;
    readonly source: FluxAppAlertSource;
    readonly state: FluxAppAlertState;
    readonly summary: string | null | undefined;
    readonly " $fragmentSpreads": FragmentRefs<"Alerts_alerts">;
  }> | null | undefined;
};
export type AlertsPageQuery = {
  response: AlertsPageQuery$data;
  variables: AlertsPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "active"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "active",
    "variableName": "active"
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
  "name": "source",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "state",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "severity",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "summary",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxApp",
  "kind": "LinkedField",
  "name": "fluxApp",
  "plural": false,
  "selections": [
    (v2/*:: as any*/)
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "namespace",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "value",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxAppAlertLabel",
  "kind": "LinkedField",
  "name": "labels",
  "plural": true,
  "selections": [
    (v2/*:: as any*/),
    (v9/*:: as any*/)
  ],
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxApp",
  "kind": "LinkedField",
  "name": "fluxApp",
  "plural": false,
  "selections": [
    (v2/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "id",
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
    "name": "AlertsPageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxAppAlert",
        "kind": "LinkedField",
        "name": "fluxAppAlerts",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxAppAlertInstance",
            "kind": "LinkedField",
            "name": "instances",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v8/*:: as any*/),
              (v7/*:: as any*/),
              (v10/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "Alerts_alerts"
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AlertsPageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxAppAlert",
        "kind": "LinkedField",
        "name": "fluxAppAlerts",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v11/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "FluxAppAlertInstance",
            "kind": "LinkedField",
            "name": "instances",
            "plural": true,
            "selections": [
              (v4/*:: as any*/),
              (v8/*:: as any*/),
              (v11/*:: as any*/),
              (v10/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "activeAt",
                "storageKey": null
              },
              (v9/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "declared",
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
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "a752e5cd22b789fdf8db519242bc7778",
    "id": null,
    "metadata": {},
    "name": "AlertsPageQuery",
    "operationKind": "query",
    "text": "query AlertsPageQuery(\n  $active: Boolean!\n) {\n  fluxAppAlerts(active: $active) {\n    name\n    source\n    state\n    severity\n    summary\n    fluxApp {\n      name\n      id\n    }\n    instances {\n      state\n      namespace\n      fluxApp {\n        name\n        id\n      }\n      labels {\n        name\n        value\n      }\n    }\n    ...Alerts_alerts\n  }\n}\n\nfragment Alerts_alerts on FluxAppAlert {\n  name\n  source\n  declared\n  state\n  severity\n  summary\n  description\n  query\n  forSeconds\n  healthy\n  lastError\n  lastEvaluatedAt\n  fluxApp {\n    name\n    id\n  }\n  instances {\n    state\n    activeAt\n    value\n    namespace\n    fluxApp {\n      name\n      id\n    }\n    labels {\n      name\n      value\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "0d669fbaf7bd853e750e74916d14b817";

export default node;
