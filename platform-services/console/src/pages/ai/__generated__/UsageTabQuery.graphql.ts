/**
 * @generated SignedSource<<1d1f8e817d569d62ac1f9b982282f54b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UsageTabQuery$variables = {
  since: string;
};
export type UsageTabQuery$data = {
  readonly aiGatewayUsage: ReadonlyArray<{
    readonly cacheHits: number;
    readonly costUsd: number;
    readonly inputTokens: number;
    readonly keyName: string;
    readonly model: string;
    readonly outputTokens: number;
    readonly requests: number;
  }> | null | undefined;
  readonly aiGatewayUsageEvents: ReadonlyArray<{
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
  }> | null | undefined;
};
export type UsageTabQuery = {
  response: UsageTabQuery$data;
  variables: UsageTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "since"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "keyName",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "inputTokens",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "outputTokens",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "costUsd",
  "storageKey": null
},
v5 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "since",
        "variableName": "since"
      }
    ],
    "concreteType": "AiGatewayUsageSummary",
    "kind": "LinkedField",
    "name": "aiGatewayUsage",
    "plural": true,
    "selections": [
      (v1/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "model",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "requests",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "cacheHits",
        "storageKey": null
      },
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/)
    ],
    "storageKey": null
  },
  {
    "alias": null,
    "args": [
      {
        "kind": "Literal",
        "name": "limit",
        "value": 50
      }
    ],
    "concreteType": "AiGatewayUsageEvent",
    "kind": "LinkedField",
    "name": "aiGatewayUsageEvents",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
      (v1/*:: as any*/),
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
      (v2/*:: as any*/),
      (v3/*:: as any*/),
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
      (v4/*:: as any*/),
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
    "storageKey": "aiGatewayUsageEvents(limit:50)"
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "UsageTabQuery",
    "selections": (v5/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "UsageTabQuery",
    "selections": (v5/*:: as any*/)
  },
  "params": {
    "cacheID": "cbd145a6fba3616674920a2ed3d54eb3",
    "id": null,
    "metadata": {},
    "name": "UsageTabQuery",
    "operationKind": "query",
    "text": "query UsageTabQuery(\n  $since: String!\n) {\n  aiGatewayUsage(since: $since) {\n    keyName\n    model\n    requests\n    cacheHits\n    inputTokens\n    outputTokens\n    costUsd\n  }\n  aiGatewayUsageEvents(limit: 50) {\n    id\n    keyName\n    requestedModel\n    resolvedModel\n    inputTokens\n    outputTokens\n    latencyMs\n    status\n    costUsd\n    cacheHit\n    createdAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "e2e2c1cea277938c191abda98e43eaa0";

export default node;
