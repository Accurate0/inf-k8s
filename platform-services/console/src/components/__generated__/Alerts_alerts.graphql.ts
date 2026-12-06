/**
 * @generated SignedSource<<e03d0e6e74d587ea797055c09bb9df0d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FluxAppAlertSource = "LOKI" | "PROMETHEUS" | "%future added value";
export type FluxAppAlertState = "FIRING" | "INACTIVE" | "PENDING" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type Alerts_alerts$data = ReadonlyArray<{
  readonly declared: boolean;
  readonly description: string | null | undefined;
  readonly fluxApp: {
    readonly name: string;
  } | null | undefined;
  readonly forSeconds: number;
  readonly healthy: boolean;
  readonly instances: ReadonlyArray<{
    readonly activeAt: string | null | undefined;
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly labels: ReadonlyArray<{
      readonly name: string;
      readonly value: string;
    }>;
    readonly namespace: string | null | undefined;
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
  readonly " $fragmentType": "Alerts_alerts";
}>;
export type Alerts_alerts$key = ReadonlyArray<{
  readonly " $data"?: Alerts_alerts$data;
  readonly " $fragmentSpreads": FragmentRefs<"Alerts_alerts">;
}>;

const node: ReaderFragment = (function(){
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
  "name": "state",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxApp",
  "kind": "LinkedField",
  "name": "fluxApp",
  "plural": false,
  "selections": [
    (v0/*:: as any*/)
  ],
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "value",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": {
    "plural": true
  },
  "name": "Alerts_alerts",
  "selections": [
    (v0/*:: as any*/),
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
    (v1/*:: as any*/),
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
    (v2/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxAppAlertInstance",
      "kind": "LinkedField",
      "name": "instances",
      "plural": true,
      "selections": [
        (v1/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "activeAt",
          "storageKey": null
        },
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "namespace",
          "storageKey": null
        },
        (v2/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "FluxAppAlertLabel",
          "kind": "LinkedField",
          "name": "labels",
          "plural": true,
          "selections": [
            (v0/*:: as any*/),
            (v3/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "FluxAppAlert",
  "abstractKey": null
};
})();

(node as any).hash = "76c8ab1ca4f0f7a049de5e5613ba6751";

export default node;
