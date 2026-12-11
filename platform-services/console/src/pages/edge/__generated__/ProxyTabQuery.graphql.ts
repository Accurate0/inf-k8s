/**
 * @generated SignedSource<<adcc2573211993c5b64316ad3e2df5f9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GatewayProxyRejectionReason = "CONCURRENCY" | "NOT_SSH" | "NOT_TLS" | "RATE_LIMIT" | "SNI_NOT_ALLOWED" | "%future added value";
export type ProxyTabQuery$variables = Record<PropertyKey, never>;
export type ProxyTabQuery$data = {
  readonly gatewayProxy: {
    readonly backends: ReadonlyArray<{
      readonly name: string;
      readonly servers: ReadonlyArray<{
        readonly check: string | null | undefined;
        readonly connectionErrorsLastDay: number | null | undefined;
        readonly name: string;
        readonly sessions: number | null | undefined;
        readonly sinceChangeSeconds: number | null | undefined;
        readonly status: string | null | undefined;
      }>;
      readonly status: string | null | undefined;
    }>;
    readonly connectionHistory: ReadonlyArray<{
      readonly at: string;
      readonly value: number;
    }>;
    readonly connections: number | null | undefined;
    readonly deniedHistory: ReadonlyArray<{
      readonly at: string;
      readonly value: number;
    }>;
    readonly frontends: ReadonlyArray<{
      readonly bytesInPerSecond: number | null | undefined;
      readonly bytesOutPerSecond: number | null | undefined;
      readonly connectionsPerSecond: number | null | undefined;
      readonly deniedLastDay: number | null | undefined;
      readonly errorsLastDay: number | null | undefined;
      readonly name: string;
      readonly sessionLimit: number | null | undefined;
      readonly sessions: number | null | undefined;
      readonly status: string | null | undefined;
    }>;
    readonly maxConnections: number | null | undefined;
    readonly node: string | null | undefined;
    readonly rejections: ReadonlyArray<{
      readonly clientIp: string;
      readonly count: number;
      readonly frontend: string;
      readonly reason: GatewayProxyRejectionReason;
      readonly sni: string | null | undefined;
    }> | null | undefined;
    readonly up: boolean;
    readonly uptimeSeconds: number | null | undefined;
    readonly version: string | null | undefined;
  } | null | undefined;
};
export type ProxyTabQuery = {
  response: ProxyTabQuery$data;
  variables: ProxyTabQuery$variables;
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
  "name": "status",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sessions",
  "storageKey": null
},
v3 = [
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "at",
    "storageKey": null
  },
  {
    "alias": null,
    "args": null,
    "kind": "ScalarField",
    "name": "value",
    "storageKey": null
  }
],
v4 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "GatewayProxy",
    "kind": "LinkedField",
    "name": "gatewayProxy",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "up",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "node",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "version",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "uptimeSeconds",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "connections",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "maxConnections",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "GatewayProxyFrontend",
        "kind": "LinkedField",
        "name": "frontends",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "sessionLimit",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "connectionsPerSecond",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "bytesInPerSecond",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "bytesOutPerSecond",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "deniedLastDay",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "errorsLastDay",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "GatewayProxyBackend",
        "kind": "LinkedField",
        "name": "backends",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "GatewayProxyServer",
            "kind": "LinkedField",
            "name": "servers",
            "plural": true,
            "selections": [
              (v0/*:: as any*/),
              (v1/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "check",
                "storageKey": null
              },
              (v2/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "sinceChangeSeconds",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "connectionErrorsLastDay",
                "storageKey": null
              }
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesUsagePoint",
        "kind": "LinkedField",
        "name": "connectionHistory",
        "plural": true,
        "selections": (v3/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "KubernetesUsagePoint",
        "kind": "LinkedField",
        "name": "deniedHistory",
        "plural": true,
        "selections": (v3/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "GatewayProxyRejection",
        "kind": "LinkedField",
        "name": "rejections",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "reason",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "clientIp",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "sni",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "frontend",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "count",
            "storageKey": null
          }
        ],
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
    "name": "ProxyTabQuery",
    "selections": (v4/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ProxyTabQuery",
    "selections": (v4/*:: as any*/)
  },
  "params": {
    "cacheID": "422a4c40ed6ba8b3c89dd6cfec74a31f",
    "id": null,
    "metadata": {},
    "name": "ProxyTabQuery",
    "operationKind": "query",
    "text": "query ProxyTabQuery {\n  gatewayProxy {\n    up\n    node\n    version\n    uptimeSeconds\n    connections\n    maxConnections\n    frontends {\n      name\n      status\n      sessions\n      sessionLimit\n      connectionsPerSecond\n      bytesInPerSecond\n      bytesOutPerSecond\n      deniedLastDay\n      errorsLastDay\n    }\n    backends {\n      name\n      status\n      servers {\n        name\n        status\n        check\n        sessions\n        sinceChangeSeconds\n        connectionErrorsLastDay\n      }\n    }\n    connectionHistory {\n      at\n      value\n    }\n    deniedHistory {\n      at\n      value\n    }\n    rejections {\n      reason\n      clientIp\n      sni\n      frontend\n      count\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "6a66c631b87d072627102740fe132b43";

export default node;
