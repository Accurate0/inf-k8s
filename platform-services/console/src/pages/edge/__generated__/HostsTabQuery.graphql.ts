/**
 * @generated SignedSource<<33308f32f8fb95398a873932f8ba5acb>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type GatewayDnsStatus = "MATCH" | "MISMATCH" | "PROXIED" | "UNMANAGED" | "UNRESOLVED" | "%future added value";
export type GatewayPolicyTarget = "GATEWAY" | "ROUTE" | "%future added value";
export type HostsTabQuery$variables = Record<PropertyKey, never>;
export type HostsTabQuery$data = {
  readonly gatewayHosts: ReadonlyArray<{
    readonly dns: {
      readonly addresses: ReadonlyArray<string>;
      readonly expected: ReadonlyArray<string>;
      readonly provider: string | null | undefined;
      readonly proxied: boolean | null | undefined;
      readonly status: GatewayDnsStatus;
      readonly target: string | null | undefined;
    };
    readonly gateways: ReadonlyArray<{
      readonly addresses: ReadonlyArray<string>;
      readonly certificate: {
        readonly issuer: string | null | undefined;
        readonly message: string | null | undefined;
        readonly name: string;
        readonly namespace: string;
        readonly notAfter: string | null | undefined;
        readonly ready: boolean;
        readonly renewalTime: string | null | undefined;
      } | null | undefined;
      readonly gateway: string;
      readonly listener: string | null | undefined;
    }>;
    readonly hostname: string;
    readonly routes: ReadonlyArray<{
      readonly accepted: boolean;
      readonly backends: ReadonlyArray<string>;
      readonly fluxApp: {
        readonly name: string;
      } | null | undefined;
      readonly gateways: ReadonlyArray<string>;
      readonly message: string | null | undefined;
      readonly name: string;
      readonly namespace: string;
      readonly paths: ReadonlyArray<string>;
      readonly policies: ReadonlyArray<{
        readonly kinds: ReadonlyArray<string>;
        readonly name: string;
        readonly namespace: string;
        readonly target: GatewayPolicyTarget;
      }>;
      readonly traffic: {
        readonly errorsPerSecond: number | null | undefined;
        readonly p95Ms: number | null | undefined;
        readonly requestsPerSecond: number | null | undefined;
      } | null | undefined;
    }>;
  }> | null | undefined;
};
export type HostsTabQuery = {
  response: HostsTabQuery$data;
  variables: HostsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "hostname",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "addresses",
  "storageKey": null
},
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
  "name": "namespace",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "message",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "concreteType": "GatewayHostGateway",
  "kind": "LinkedField",
  "name": "gateways",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "gateway",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "listener",
      "storageKey": null
    },
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "CertManagerCertificate",
      "kind": "LinkedField",
      "name": "certificate",
      "plural": false,
      "selections": [
        (v2/*:: as any*/),
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "issuer",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "ready",
          "storageKey": null
        },
        (v4/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "notAfter",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "renewalTime",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "target",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "GatewayDns",
  "kind": "LinkedField",
  "name": "dns",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "provider",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "proxied",
      "storageKey": null
    },
    (v6/*:: as any*/),
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "expected",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "status",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "gateways",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "paths",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "backends",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "accepted",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "GatewayPolicy",
  "kind": "LinkedField",
  "name": "policies",
  "plural": true,
  "selections": [
    (v2/*:: as any*/),
    (v3/*:: as any*/),
    (v6/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "kinds",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "concreteType": "GatewayTraffic",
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
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "HostsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GatewayHost",
        "kind": "LinkedField",
        "name": "gatewayHosts",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v5/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "GatewayRoute",
            "kind": "LinkedField",
            "name": "routes",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              (v8/*:: as any*/),
              (v9/*:: as any*/),
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v4/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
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
              }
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
    "name": "HostsTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "GatewayHost",
        "kind": "LinkedField",
        "name": "gatewayHosts",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v5/*:: as any*/),
          (v7/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "GatewayRoute",
            "kind": "LinkedField",
            "name": "routes",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v3/*:: as any*/),
              (v8/*:: as any*/),
              (v9/*:: as any*/),
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v4/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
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
              }
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "c69ba0709cfc6b00c52c4948bda7cc20",
    "id": null,
    "metadata": {},
    "name": "HostsTabQuery",
    "operationKind": "query",
    "text": "query HostsTabQuery {\n  gatewayHosts {\n    hostname\n    gateways {\n      gateway\n      listener\n      addresses\n      certificate {\n        name\n        namespace\n        issuer\n        ready\n        message\n        notAfter\n        renewalTime\n      }\n    }\n    dns {\n      provider\n      proxied\n      target\n      addresses\n      expected\n      status\n    }\n    routes {\n      name\n      namespace\n      gateways\n      paths\n      backends\n      accepted\n      message\n      policies {\n        name\n        namespace\n        target\n        kinds\n      }\n      traffic {\n        requestsPerSecond\n        errorsPerSecond\n        p95Ms\n      }\n      fluxApp {\n        name\n        id\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "761b89bdab557b2e616bb0c90ef4ed31";

export default node;
