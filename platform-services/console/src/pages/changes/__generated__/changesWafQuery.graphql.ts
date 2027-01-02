/**
 * @generated SignedSource<<3a7f1ea8ecd3636d4a7392bda3d54b53>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type changesWafQuery$variables = {
  limit: number;
  since: string;
  until: string;
};
export type changesWafQuery$data = {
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
export type changesWafQuery = {
  response: changesWafQuery$data;
  variables: changesWafQuery$variables;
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
  "name": "since"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "until"
},
v3 = [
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
        "name": "since",
        "variableName": "since"
      },
      {
        "kind": "Variable",
        "name": "until",
        "variableName": "until"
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
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "changesWafQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "changesWafQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "dc203399fd030b383e6af5f3631ef75d",
    "id": null,
    "metadata": {},
    "name": "changesWafQuery",
    "operationKind": "query",
    "text": "query changesWafQuery(\n  $since: DateTime!\n  $until: DateTime!\n  $limit: Int!\n) {\n  wafAudit(since: $since, until: $until, limit: $limit) {\n    total\n    entries {\n      at\n      actor\n      action\n      target\n      detail\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "4103f716658bc3e1934277ec5ddb5768";

export default node;
