/**
 * @generated SignedSource<<1952270b5163461715d10498d695a98e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PublishersTabQuery$variables = Record<PropertyKey, never>;
export type PublishersTabQuery$data = {
  readonly registryTrustedPublishers: ReadonlyArray<{
    readonly createdAt: string;
    readonly createdBy: string;
    readonly ecosystem: string;
    readonly id: string;
    readonly package: {
      readonly name: string;
    } | null | undefined;
    readonly provider: string;
    readonly refPattern: string | null | undefined;
    readonly repository: {
      readonly fullName: string;
    };
    readonly workflow: string | null | undefined;
  }> | null | undefined;
};
export type PublishersTabQuery = {
  response: PublishersTabQuery$data;
  variables: PublishersTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ecosystem",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "provider",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "refPattern",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "workflow",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdBy",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "PublishersTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryTrustedPublisher",
        "kind": "LinkedField",
        "name": "registryTrustedPublishers",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryPackage",
            "kind": "LinkedField",
            "name": "package",
            "plural": false,
            "selections": [
              (v7/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoRepository",
            "kind": "LinkedField",
            "name": "repository",
            "plural": false,
            "selections": [
              (v8/*:: as any*/)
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
    "name": "PublishersTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryTrustedPublisher",
        "kind": "LinkedField",
        "name": "registryTrustedPublishers",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryPackage",
            "kind": "LinkedField",
            "name": "package",
            "plural": false,
            "selections": [
              (v7/*:: as any*/),
              (v0/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "ForgejoRepository",
            "kind": "LinkedField",
            "name": "repository",
            "plural": false,
            "selections": [
              (v8/*:: as any*/),
              (v0/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "2bf3e8c5681bf28d2e59725ee3b1e3fe",
    "id": null,
    "metadata": {},
    "name": "PublishersTabQuery",
    "operationKind": "query",
    "text": "query PublishersTabQuery {\n  registryTrustedPublishers {\n    id\n    ecosystem\n    provider\n    refPattern\n    workflow\n    createdBy\n    createdAt\n    package {\n      name\n      id\n    }\n    repository {\n      fullName\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "f2f08dce0e35fd0f49e68c3aca31bc51";

export default node;
