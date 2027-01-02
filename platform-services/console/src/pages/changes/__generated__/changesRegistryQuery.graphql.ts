/**
 * @generated SignedSource<<17ac66efd0457c9b05637b48c20d0be8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type changesRegistryQuery$variables = {
  limit: number;
  since: string;
  until: string;
};
export type changesRegistryQuery$data = {
  readonly registryAudit: ReadonlyArray<{
    readonly action: string;
    readonly actor: string;
    readonly at: string;
    readonly packageName: string | null | undefined;
    readonly version: string | null | undefined;
  }> | null | undefined;
};
export type changesRegistryQuery = {
  response: changesRegistryQuery$data;
  variables: changesRegistryQuery$variables;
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
    "kind": "Literal",
    "name": "credentials",
    "value": false
  },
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
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "at",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "actor",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "action",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "packageName",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "version",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "changesRegistryQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "RegistryAuditEntry",
        "kind": "LinkedField",
        "name": "registryAudit",
        "plural": true,
        "selections": [
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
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
    "name": "changesRegistryQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "RegistryAuditEntry",
        "kind": "LinkedField",
        "name": "registryAudit",
        "plural": true,
        "selections": [
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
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
    ]
  },
  "params": {
    "cacheID": "926c22fd0c1b1da2de33f64c6a9d16f1",
    "id": null,
    "metadata": {},
    "name": "changesRegistryQuery",
    "operationKind": "query",
    "text": "query changesRegistryQuery(\n  $since: DateTime!\n  $until: DateTime!\n  $limit: Int!\n) {\n  registryAudit(since: $since, until: $until, credentials: false, limit: $limit) {\n    at\n    actor\n    action\n    packageName\n    version\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "633d8196efe696b18a4d2324b5ca725f";

export default node;
