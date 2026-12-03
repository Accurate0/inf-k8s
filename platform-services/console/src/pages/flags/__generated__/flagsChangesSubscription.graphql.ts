/**
 * @generated SignedSource<<e2d6aaaf4380d5f3d9197f111007a850>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsEventType = "CONFIGURATION_CHANGED" | "READY" | "RESYNC" | "UNSPECIFIED" | "%future added value";
export type flagsChangesSubscription$variables = Record<PropertyKey, never>;
export type flagsChangesSubscription$data = {
  readonly featureFlagsChanges: {
    readonly configVersion: number;
    readonly eventType: FeatureFlagsEventType;
  };
};
export type flagsChangesSubscription = {
  response: flagsChangesSubscription$data;
  variables: flagsChangesSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "FeatureFlagsConfigEvent",
    "kind": "LinkedField",
    "name": "featureFlagsChanges",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "eventType",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "configVersion",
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
    "name": "flagsChangesSubscription",
    "selections": (v0/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "flagsChangesSubscription",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "c0b632f411a5449ad94eb5837e994abb",
    "id": null,
    "metadata": {},
    "name": "flagsChangesSubscription",
    "operationKind": "subscription",
    "text": "subscription flagsChangesSubscription {\n  featureFlagsChanges {\n    eventType\n    configVersion\n  }\n}\n"
  }
};
})();

(node as any).hash = "4e8b2dc6c95240610ee083af5d3576ef";

export default node;
