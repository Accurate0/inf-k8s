/**
 * @generated SignedSource<<ed78958110cf022d1e68371ffd8e6f7c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryAuditTabSubscription$variables = Record<PropertyKey, never>;
export type RegistryAuditTabSubscription$data = {
  readonly registryAudit: {
    readonly action: string;
    readonly actor: string;
    readonly actorKind: string;
    readonly at: string;
    readonly detail: unknown;
    readonly id: string;
    readonly packageName: string | null | undefined;
    readonly version: string | null | undefined;
  };
};
export type RegistryAuditTabSubscription = {
  response: RegistryAuditTabSubscription$data;
  variables: RegistryAuditTabSubscription$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "RegistryAuditEntry",
    "kind": "LinkedField",
    "name": "registryAudit",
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
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "RegistryAuditTabSubscription",
    "selections": (v0/*:: as any*/),
    "type": "Subscription",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "RegistryAuditTabSubscription",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "1de6172ef658bd9067b71315f35555d0",
    "id": null,
    "metadata": {},
    "name": "RegistryAuditTabSubscription",
    "operationKind": "subscription",
    "text": "subscription RegistryAuditTabSubscription {\n  registryAudit {\n    id\n    at\n    actor\n    actorKind\n    action\n    packageName\n    version\n    detail\n  }\n}\n"
  }
};
})();

(node as any).hash = "1f7f0eb3b2346ab8200904435dc57923";

export default node;
