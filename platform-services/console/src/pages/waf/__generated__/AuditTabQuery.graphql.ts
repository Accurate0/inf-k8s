/**
 * @generated SignedSource<<d7dbbce96b0cd3f3f8bd708eada933ed>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AuditTabQuery$variables = {
  limit: number;
  offset: number;
};
export type AuditTabQuery$data = {
  readonly wafAudit: {
    readonly entries: ReadonlyArray<{
      readonly action: string;
      readonly actor: string;
      readonly at: string;
      readonly detail: string | null | undefined;
      readonly target: string;
    }>;
    readonly total: number;
  } | null | undefined;
};
export type AuditTabQuery = {
  response: AuditTabQuery$data;
  variables: AuditTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "limit"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "offset"
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "limit",
        "variableName": "limit"
      },
      {
        "kind": "Variable",
        "name": "offset",
        "variableName": "offset"
      }
    ],
    "concreteType": "WafAuditPage",
    "kind": "LinkedField",
    "name": "wafAudit",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "total",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafAuditEntry",
        "kind": "LinkedField",
        "name": "entries",
        "plural": true,
        "selections": [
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
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "AuditTabQuery",
    "selections": (v2/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "AuditTabQuery",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "13df88707e67b7fd08451a293c18a919",
    "id": null,
    "metadata": {},
    "name": "AuditTabQuery",
    "operationKind": "query",
    "text": "query AuditTabQuery(\n  $offset: Int!\n  $limit: Int!\n) {\n  wafAudit(offset: $offset, limit: $limit) {\n    total\n    entries {\n      at\n      actor\n      action\n      target\n      detail\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "14bacea25a833bd7f5b8abb6932fcbd1";

export default node;
