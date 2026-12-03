/**
 * @generated SignedSource<<b3df5a477ad757c36e5f54c00e7e17b4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryAuditTabQuery$variables = Record<PropertyKey, never>;
export type RegistryAuditTabQuery$data = {
  readonly registryAudit: ReadonlyArray<{
    readonly action: string;
    readonly actor: string;
    readonly actorKind: string;
    readonly at: string;
    readonly detail: unknown;
    readonly id: string;
    readonly packageName: string | null | undefined;
    readonly version: string | null | undefined;
  }> | null | undefined;
};
export type RegistryAuditTabQuery = {
  response: RegistryAuditTabQuery$data;
  variables: RegistryAuditTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Literal",
        "name": "limit",
        "value": 200
      }
    ],
    "concreteType": "RegistryAuditEntry",
    "kind": "LinkedField",
    "name": "registryAudit",
    "plural": true,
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
        "name": "actorKind",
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
        "name": "packageName",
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
        "name": "detail",
        "storageKey": null
      }
    ],
    "storageKey": "registryAudit(limit:200)"
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "RegistryAuditTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "RegistryAuditTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "72f3c9aab6d41a5c74bbf32e85441f50",
    "id": null,
    "metadata": {},
    "name": "RegistryAuditTabQuery",
    "operationKind": "query",
    "text": "query RegistryAuditTabQuery {\n  registryAudit(limit: 200) {\n    id\n    at\n    actor\n    actorKind\n    action\n    packageName\n    version\n    detail\n  }\n}\n"
  }
};
})();

(node as any).hash = "7d6e9a8a64ef8e592cfaa7d073cc9000";

export default node;
