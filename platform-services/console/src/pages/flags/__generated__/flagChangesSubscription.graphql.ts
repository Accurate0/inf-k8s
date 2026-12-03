/**
 * @generated SignedSource<<2cf754caa188b79db2e425bf9e7e625a>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsEventType = "CONFIGURATION_CHANGED" | "READY" | "RESYNC" | "UNSPECIFIED" | "%future added value";
export type flagChangesSubscription$variables = Record<PropertyKey, never>;
export type flagChangesSubscription$data = {
  readonly featureFlagsChanges: {
    readonly configVersion: number;
    readonly eventType: FeatureFlagsEventType;
  };
};
export type flagChangesSubscription = {
  response: flagChangesSubscription$data;
  variables: flagChangesSubscription$variables;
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
    "name": "flagChangesSubscription",
    "selections": (v0/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "flagChangesSubscription",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "eab2b8f2f1572abd42ce72362048d72f",
    "id": null,
    "metadata": {},
    "name": "flagChangesSubscription",
    "operationKind": "subscription",
    "text": "subscription flagChangesSubscription {\n  featureFlagsChanges {\n    eventType\n    configVersion\n  }\n}\n"
  }
};
})();

(node as any).hash = "e8e5fd100a86d61fd4af39b8c9a2a373";

export default node;
