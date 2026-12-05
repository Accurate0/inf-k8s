/**
 * @generated SignedSource<<b264e6f62be162a840883572d6805448>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryTarget = "DARWIN_ARM_64" | "LINUX_AMD_64" | "WASM" | "%future added value";
export type PackagePageQuery$variables = {
  name: string;
};
export type PackagePageQuery$data = {
  readonly registryPackage: {
    readonly aliases: ReadonlyArray<string>;
    readonly archived: boolean;
    readonly binaryName: string;
    readonly createdAt: string;
    readonly description: string;
    readonly id: string;
    readonly name: string;
    readonly trustedPublishers: ReadonlyArray<{
      readonly createdAt: string;
      readonly createdBy: string;
      readonly id: string;
      readonly provider: string;
      readonly refPattern: string | null | undefined;
      readonly repository: {
        readonly fullName: string;
      };
      readonly workflow: string | null | undefined;
    }>;
    readonly versions: ReadonlyArray<{
      readonly artifacts: ReadonlyArray<{
        readonly id: string;
        readonly sha256: string;
        readonly size: number;
        readonly target: RegistryTarget;
      }>;
      readonly id: string;
      readonly publishedAt: string | null | undefined;
      readonly publishedBy: string | null | undefined;
      readonly signed: boolean;
      readonly source: {
        readonly gitRef: string | null | undefined;
        readonly repository: {
          readonly fullName: string;
        } | null | undefined;
        readonly sha: string | null | undefined;
        readonly workflowRun: {
          readonly number: number;
          readonly url: string;
        } | null | undefined;
      } | null | undefined;
      readonly status: string;
      readonly targets: ReadonlyArray<RegistryTarget>;
      readonly version: string;
      readonly yanked: {
        readonly at: string;
        readonly by: string;
        readonly reason: string | null | undefined;
      } | null | undefined;
    }>;
  } | null | undefined;
};
export type PackagePageQuery = {
  response: PackagePageQuery$data;
  variables: PackagePageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "name"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "description",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "binaryName",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "aliases",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "archived",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "version",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "signed",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publishedAt",
  "storageKey": null
},
v13 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "publishedBy",
  "storageKey": null
},
v14 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "targets",
  "storageKey": null
},
v15 = {
  "alias": null,
  "args": null,
  "concreteType": "RegistryArtifact",
  "kind": "LinkedField",
  "name": "artifacts",
  "plural": true,
  "selections": [
    (v2/*:: as any*/),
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
      "name": "size",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "sha256",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v16 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "gitRef",
  "storageKey": null
},
v17 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sha",
  "storageKey": null
},
v18 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "fullName",
  "storageKey": null
},
v19 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v18/*:: as any*/)
  ],
  "storageKey": null
},
v20 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v21 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v22 = {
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
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "by",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "reason",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v23 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "provider",
  "storageKey": null
},
v24 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "refPattern",
  "storageKey": null
},
v25 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "workflow",
  "storageKey": null
},
v26 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdBy",
  "storageKey": null
},
v27 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    (v18/*:: as any*/),
    (v2/*:: as any*/)
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PackagePageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackage",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryVersion",
            "kind": "LinkedField",
            "name": "versions",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v9/*:: as any*/),
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
              (v14/*:: as any*/),
              (v15/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "RegistrySource",
                "kind": "LinkedField",
                "name": "source",
                "plural": false,
                "selections": [
                  (v16/*:: as any*/),
                  (v17/*:: as any*/),
                  (v19/*:: as any*/),
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "ForgejoWorkflowRun",
                    "kind": "LinkedField",
                    "name": "workflowRun",
                    "plural": false,
                    "selections": [
                      (v20/*:: as any*/),
                      (v21/*:: as any*/)
                    ],
                    "storageKey": null
                  }
                ],
                "storageKey": null
              },
              (v22/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryTrustedPublisher",
            "kind": "LinkedField",
            "name": "trustedPublishers",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v23/*:: as any*/),
              (v24/*:: as any*/),
              (v25/*:: as any*/),
              (v26/*:: as any*/),
              (v8/*:: as any*/),
              (v19/*:: as any*/)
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "RegistryPackage",
        "kind": "LinkedField",
        "name": "registryPackage",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
          (v3/*:: as any*/),
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryVersion",
            "kind": "LinkedField",
            "name": "versions",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v9/*:: as any*/),
              (v10/*:: as any*/),
              (v11/*:: as any*/),
              (v12/*:: as any*/),
              (v13/*:: as any*/),
              (v14/*:: as any*/),
              (v15/*:: as any*/),
              {
                "alias": null,
                "args": null,
                "concreteType": "RegistrySource",
                "kind": "LinkedField",
                "name": "source",
                "plural": false,
                "selections": [
                  (v16/*:: as any*/),
                  (v17/*:: as any*/),
                  (v27/*:: as any*/),
                  {
                    "alias": null,
                    "args": null,
                    "concreteType": "ForgejoWorkflowRun",
                    "kind": "LinkedField",
                    "name": "workflowRun",
                    "plural": false,
                    "selections": [
                      (v20/*:: as any*/),
                      (v21/*:: as any*/),
                      (v2/*:: as any*/)
                    ],
                    "storageKey": null
                  }
                ],
                "storageKey": null
              },
              (v22/*:: as any*/)
            ],
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "RegistryTrustedPublisher",
            "kind": "LinkedField",
            "name": "trustedPublishers",
            "plural": true,
            "selections": [
              (v2/*:: as any*/),
              (v23/*:: as any*/),
              (v24/*:: as any*/),
              (v25/*:: as any*/),
              (v26/*:: as any*/),
              (v8/*:: as any*/),
              (v27/*:: as any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "1b593d27210ac1e08282998963079699",
    "id": null,
    "metadata": {},
    "name": "PackagePageQuery",
    "operationKind": "query",
    "text": "query PackagePageQuery(\n  $name: String!\n) {\n  registryPackage(name: $name) {\n    id\n    name\n    description\n    binaryName\n    aliases\n    archived\n    createdAt\n    versions {\n      id\n      version\n      status\n      signed\n      publishedAt\n      publishedBy\n      targets\n      artifacts {\n        id\n        target\n        size\n        sha256\n      }\n      source {\n        gitRef\n        sha\n        repository {\n          fullName\n          id\n        }\n        workflowRun {\n          number\n          url\n          id\n        }\n      }\n      yanked {\n        at\n        by\n        reason\n      }\n    }\n    trustedPublishers {\n      id\n      provider\n      refPattern\n      workflow\n      createdBy\n      createdAt\n      repository {\n        fullName\n        id\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c68ddabca16f20290314b9813ebfbf79";

export default node;
