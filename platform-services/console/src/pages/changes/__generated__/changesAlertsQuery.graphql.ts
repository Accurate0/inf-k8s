/**
 * @generated SignedSource<<711c92fda66275e504d800657574f60e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type changesAlertsQuery$variables = {
  app?: string | null | undefined;
  since: string;
  until: string;
};
export type changesAlertsQuery$data = {
  readonly fluxAppAlertHistory: ReadonlyArray<{
    readonly firedAt: string | null | undefined;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly name: string;
    readonly namespace: string | null | undefined;
    readonly resolvedAt: string | null | undefined;
    readonly severity: string | null | undefined;
  }> | null | undefined;
};
export type changesAlertsQuery = {
  response: changesAlertsQuery$data;
  variables: changesAlertsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "app"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "since"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "until"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "app",
    "variableName": "app"
  },
  {
    "kind": "Variable",
    "name": "since",
    "variableName": "since"
  },
  {
    "kind": "Variable",
    "name": "until",
    "variableName": "until"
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
  "name": "severity",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "namespace",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "firedAt",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "resolvedAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "changesAlertsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxAppAlertPeriod",
        "kind": "LinkedField",
        "name": "fluxAppAlertHistory",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          {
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
          (v5/*:: as any*/),
          (v6/*:: as any*/)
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
    "name": "changesAlertsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxAppAlertPeriod",
        "kind": "LinkedField",
        "name": "fluxAppAlertHistory",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          {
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
          },
          (v5/*:: as any*/),
          (v6/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "032f0615b5b399be064e03d23f2e31cb",
    "id": null,
    "metadata": {},
    "name": "changesAlertsQuery",
    "operationKind": "query",
    "text": "query changesAlertsQuery(\n  $app: String\n  $since: DateTime!\n  $until: DateTime!\n) {\n  fluxAppAlertHistory(app: $app, since: $since, until: $until) {\n    name\n    severity\n    namespace\n    fluxApp {\n      name\n      id\n    }\n    firedAt\n    resolvedAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "48256824641b51b41a8ae937e6122f7f";

export default node;
