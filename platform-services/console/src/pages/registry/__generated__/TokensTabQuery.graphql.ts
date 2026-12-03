/**
 * @generated SignedSource<<6a105b1e4d18a6cecfc48c324d1caa64>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TokensTabQuery$variables = Record<PropertyKey, never>;
export type TokensTabQuery$data = {
  readonly registryPackages: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
  readonly registryPublishTokens: ReadonlyArray<{
    readonly createdAt: string;
    readonly createdBy: string;
    readonly expiresAt: string | null | undefined;
    readonly id: string;
    readonly lastUsedAt: string | null | undefined;
    readonly name: string;
    readonly prefix: string;
    readonly revokedAt: string | null | undefined;
    readonly scopes: ReadonlyArray<{
      readonly ecosystem: string;
      readonly package: string;
    }>;
  }> | null | undefined;
};
export type TokensTabQuery = {
  response: TokensTabQuery$data;
  variables: TokensTabQuery$variables;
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
  "name": "name",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "concreteType": "RegistryPublishToken",
  "kind": "LinkedField",
  "name": "registryPublishTokens",
  "plural": true,
  "selections": [
    (v0/*:: as any*/),
    (v1/*:: as any*/),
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
      "concreteType": "RegistryScope",
      "kind": "LinkedField",
      "name": "scopes",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "ecosystem",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "package",
          "storageKey": null
        }
      ],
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
      "name": "createdAt",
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
      "name": "lastUsedAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "revokedAt",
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
    "name": "TokensTabQuery",
    "selections": [
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackages",
        "plural": true,
        "selections": [
          (v1/*:: as any*/)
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
    "name": "TokensTabQuery",
    "selections": [
      (v2/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackages",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          (v0/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "06476404110941e878d59586af462f5f",
    "id": null,
    "metadata": {},
    "name": "TokensTabQuery",
    "operationKind": "query",
    "text": "query TokensTabQuery {\n  registryPublishTokens {\n    id\n    name\n    prefix\n    scopes {\n      ecosystem\n      package\n    }\n    createdBy\n    createdAt\n    expiresAt\n    lastUsedAt\n    revokedAt\n  }\n  registryPackages {\n    name\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "72e831b8dfa4898a2e0ce5a41e0b9deb";

export default node;
