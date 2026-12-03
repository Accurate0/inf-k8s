/**
 * @generated SignedSource<<81230cd913ac76b5b936245e15d74e6f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UsageTabSubscription$variables = Record<PropertyKey, never>;
export type UsageTabSubscription$data = {
  readonly aiGatewayUsage: {
    readonly cacheHit: boolean;
    readonly costUsd: number;
    readonly createdAt: string;
    readonly id: string;
    readonly inputTokens: number;
    readonly keyName: string;
    readonly latencyMs: number;
    readonly outputTokens: number;
    readonly requestedModel: string;
    readonly resolvedModel: string;
    readonly status: number;
  };
};
export type UsageTabSubscription = {
  response: UsageTabSubscription$data;
  variables: UsageTabSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "AiGatewayUsageEvent",
    "kind": "LinkedField",
    "name": "aiGatewayUsage",
    "plural": false,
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
        "name": "keyName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "requestedModel",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "resolvedModel",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "inputTokens",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "outputTokens",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "latencyMs",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "status",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "costUsd",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "cacheHit",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "createdAt",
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
    "name": "UsageTabSubscription",
    "selections": (v0/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "UsageTabSubscription",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "1e341f478c6d48a786c9e3d9f0cf6874",
    "id": null,
    "metadata": {},
    "name": "UsageTabSubscription",
    "operationKind": "subscription",
    "text": "subscription UsageTabSubscription {\n  aiGatewayUsage {\n    id\n    keyName\n    requestedModel\n    resolvedModel\n    inputTokens\n    outputTokens\n    latencyMs\n    status\n    costUsd\n    cacheHit\n    createdAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "fad05802bb6e41322ddcf4c3b9e47a61";

export default node;
