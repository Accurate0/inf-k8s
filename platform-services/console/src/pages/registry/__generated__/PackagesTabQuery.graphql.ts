/**
 * @generated SignedSource<<2acf42de5f85b3542afc4c3dc9d57e58>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PackagesTabQuery$variables = Record<PropertyKey, never>;
export type PackagesTabQuery$data = {
  readonly registryPackages: ReadonlyArray<{
    readonly binaryName: string;
    readonly description: string;
    readonly id: string;
    readonly latestVersion: {
      readonly publishedAt: string | null | undefined;
      readonly publishedBy: string | null | undefined;
      readonly signed: boolean;
      readonly version: string;
      readonly yanked: {
        readonly at: string;
      } | null | undefined;
    } | null | undefined;
    readonly name: string;
  }> | null | undefined;
};
export type PackagesTabQuery = {
  response: PackagesTabQuery$data;
  variables: PackagesTabQuery$variables;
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
  "kind": "ScalarField",
  "name": "description",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "binaryName",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "version",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "signed",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publishedAt",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publishedBy",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "RegistryYanked",
  "kind": "LinkedField",
  "name": "yanked",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "at",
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
    "name": "PackagesTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackages",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryVersion",
            "kind": "LinkedField",
            "name": "latestVersion",
            "plural": false,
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
    "name": "PackagesTabQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackages",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryVersion",
            "kind": "LinkedField",
            "name": "latestVersion",
            "plural": false,
            "selections": [
              (v4/*:: as any*/),
              (v5/*:: as any*/),
              (v6/*:: as any*/),
              (v7/*:: as any*/),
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
    "cacheID": "0a4026c346b01a28f6835d95fa4d5b22",
    "id": null,
    "metadata": {},
    "name": "PackagesTabQuery",
    "operationKind": "query",
    "text": "query PackagesTabQuery {\n  registryPackages {\n    id\n    name\n    description\n    binaryName\n    latestVersion {\n      version\n      signed\n      publishedAt\n      publishedBy\n      yanked {\n        at\n      }\n      id\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c267da40c97ec33e6fa0ecaa0fd33732";

export default node;
