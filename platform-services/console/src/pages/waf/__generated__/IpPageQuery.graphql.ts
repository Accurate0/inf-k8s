/**
 * @generated SignedSource<<703af1f5e0c0f38a52a4dc1f545d805d>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type IpPageQuery$variables = {
  addr: string;
};
export type IpPageQuery$data = {
  readonly wafIp: {
    readonly audit: ReadonlyArray<{
      readonly action: string;
      readonly actor: string;
      readonly at: string;
      readonly detail: string | null | undefined;
      readonly target: string;
    }>;
    readonly block: {
      readonly automatic: boolean;
      readonly cidr: string;
      readonly createdBy: string | null | undefined;
      readonly enforced: boolean;
      readonly expiresAt: string | null | undefined;
      readonly gateway: string;
      readonly id: string;
      readonly name: string;
      readonly reason: string | null | undefined;
      readonly strikes: number;
    } | null | undefined;
    readonly cidr: string;
    readonly clientIp: string;
    readonly decisions: ReadonlyArray<{
      readonly at: string;
      readonly cidr: string;
      readonly detections: number;
      readonly mode: string;
      readonly outcome: string;
      readonly workflow: string;
    }>;
    readonly enrichment: {
      readonly asn: string | null | undefined;
      readonly country: string | null | undefined;
      readonly hostname: string | null | undefined;
      readonly org: string | null | undefined;
      readonly prefix: string | null | undefined;
    } | null | undefined;
    readonly lines: ReadonlyArray<string>;
    readonly protectedBy: string | null | undefined;
    readonly rules: ReadonlyArray<{
      readonly count: number;
      readonly ignored: boolean;
      readonly ruleId: string;
      readonly ruleMsg: string;
      readonly severity: string;
    }>;
    readonly strikes: number;
    readonly uris: ReadonlyArray<{
      readonly count: number;
      readonly uri: string;
    }>;
    readonly window: string;
  } | null | undefined;
};
export type IpPageQuery = {
  response: IpPageQuery$data;
  variables: IpPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "addr"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "addr",
    "variableName": "addr"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "clientIp",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cidr",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "window",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "strikes",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "protectedBy",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "concreteType": "WafEnrichment",
  "kind": "LinkedField",
  "name": "enrichment",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "hostname",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "asn",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "org",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "prefix",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "country",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "concreteType": "WafBlock",
  "kind": "LinkedField",
  "name": "block",
  "plural": false,
  "selections": [
    (v8/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    },
    (v3/*:: as any*/),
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
      "name": "reason",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "createdBy",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "automatic",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "expiresAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "enforced",
      "storageKey": null
    },
    (v5/*:: as any*/)
  ],
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "count",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "concreteType": "WafRuleHit",
  "kind": "LinkedField",
  "name": "rules",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "ruleId",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "ruleMsg",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "severity",
      "storageKey": null
    },
    (v10/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "ignored",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "concreteType": "WafUriHit",
  "kind": "LinkedField",
  "name": "uris",
  "plural": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "uri",
      "storageKey": null
    },
    (v10/*:: as any*/)
  ],
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "at",
  "storageKey": null
},
v14 = {
  "alias": null,
  "args": null,
  "concreteType": "WafDecision",
  "kind": "LinkedField",
  "name": "decisions",
  "plural": true,
  "selections": [
    (v13/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "workflow",
      "storageKey": null
    },
    (v3/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "detections",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "mode",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "outcome",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "concreteType": "WafAuditEntry",
  "kind": "LinkedField",
  "name": "audit",
  "plural": true,
  "selections": [
    (v13/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "actor",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "action",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "target",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "detail",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "lines",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "IpPageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "WafIpReport",
        "kind": "LinkedField",
        "name": "wafIp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v9/*:: as any*/),
          (v11/*:: as any*/),
          (v12/*:: as any*/),
          (v14/*:: as any*/),
          (v15/*:: as any*/),
          (v16/*:: as any*/)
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
    "name": "IpPageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "WafIpReport",
        "kind": "LinkedField",
        "name": "wafIp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v9/*:: as any*/),
          (v11/*:: as any*/),
          (v12/*:: as any*/),
          (v14/*:: as any*/),
          (v15/*:: as any*/),
          (v16/*:: as any*/),
          (v8/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "4a056fac39e5ade699729f770624f32c",
    "id": null,
    "metadata": {},
    "name": "IpPageQuery",
    "operationKind": "query",
    "text": "query IpPageQuery(\n  $addr: String!\n) {\n  wafIp(addr: $addr) {\n    clientIp\n    cidr\n    window\n    strikes\n    protectedBy\n    enrichment {\n      hostname\n      asn\n      org\n      prefix\n      country\n    }\n    block {\n      id\n      name\n      cidr\n      gateway\n      reason\n      createdBy\n      automatic\n      expiresAt\n      enforced\n      strikes\n    }\n    rules {\n      ruleId\n      ruleMsg\n      severity\n      count\n      ignored\n    }\n    uris {\n      uri\n      count\n    }\n    decisions {\n      at\n      workflow\n      cidr\n      detections\n      mode\n      outcome\n    }\n    audit {\n      at\n      actor\n      action\n      target\n      detail\n    }\n    lines\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "b0f4124cb5a65eed948e3b0e13ed90f1";

export default node;
