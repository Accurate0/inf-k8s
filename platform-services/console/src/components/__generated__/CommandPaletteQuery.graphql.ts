/**
 * @generated SignedSource<<9a78bf0b4c53751fb2ac7dc84da28041>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type CommandPaletteQuery$variables = {
  apps: boolean;
  flags: boolean;
  nodes: boolean;
  packages: boolean;
  pages: boolean;
};
export type CommandPaletteQuery$data = {
  readonly featureFlags?: ReadonlyArray<{
    readonly id: string;
    readonly key: string;
  }> | null | undefined;
  readonly fluxApps?: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly ready: boolean;
    readonly reconciling: boolean;
    readonly source: {
      readonly path: string;
    } | null | undefined;
    readonly suspended: boolean;
  }> | null | undefined;
  readonly kubernetesNodes?: ReadonlyArray<{
    readonly name: string;
    readonly roles: ReadonlyArray<string>;
  }> | null | undefined;
  readonly registryPackages?: ReadonlyArray<{
    readonly description: string;
    readonly id: string;
    readonly name: string;
  }> | null | undefined;
  readonly tasksSpaces?: ReadonlyArray<{
    readonly key: string;
    readonly pages: ReadonlyArray<{
      readonly id: string;
      readonly path: string;
      readonly status: TasksPageStatus;
      readonly title: string;
    }>;
  }> | null | undefined;
};
export type CommandPaletteQuery = {
  response: CommandPaletteQuery$data;
  variables: CommandPaletteQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "apps"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "flags"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "nodes"
},
v3 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "packages"
},
v4 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "pages"
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "path",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "concreteType": "TasksPage",
  "kind": "LinkedField",
  "name": "pages",
  "plural": true,
  "selections": [
    (v6/*:: as any*/),
    (v7/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "title",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "status",
      "storageKey": null
    }
  ],
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v10 = {
  "condition": "apps",
  "kind": "Condition",
  "passingValue": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxApp",
      "kind": "LinkedField",
      "name": "fluxApps",
      "plural": true,
      "selections": [
        (v6/*:: as any*/),
        (v9/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "ready",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "reconciling",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "suspended",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "FluxAppSource",
          "kind": "LinkedField",
          "name": "source",
          "plural": false,
          "selections": [
            (v7/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ]
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "roles",
  "storageKey": null
},
v12 = {
  "condition": "flags",
  "kind": "Condition",
  "passingValue": true,
  "selections": [
    {
      "alias": null,
      "args": [
        {
          "kind": "Literal",
          "name": "includeArchived",
          "value": false
        }
      ],
      "concreteType": "FeatureFlagsFlag",
      "kind": "LinkedField",
      "name": "featureFlags",
      "plural": true,
      "selections": [
        (v6/*:: as any*/),
        (v5/*:: as any*/)
      ],
      "storageKey": "featureFlags(includeArchived:false)"
    }
  ]
},
v13 = {
  "condition": "packages",
  "kind": "Condition",
  "passingValue": true,
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "RegistryPackage",
      "kind": "LinkedField",
      "name": "registryPackages",
      "plural": true,
      "selections": [
        (v6/*:: as any*/),
        (v9/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "description",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ]
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "CommandPaletteQuery",
    "selections": [
      {
        "condition": "pages",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksSpace",
            "kind": "LinkedField",
            "name": "tasksSpaces",
            "plural": true,
            "selections": [
              (v5/*:: as any*/),
              (v8/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      (v10/*:: as any*/),
      {
        "condition": "nodes",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "KubernetesNode",
            "kind": "LinkedField",
            "name": "kubernetesNodes",
            "plural": true,
            "selections": [
              (v9/*:: as any*/),
              (v11/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      (v12/*:: as any*/),
      (v13/*:: as any*/)
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v2/*:: as any*/),
      (v1/*:: as any*/),
      (v3/*:: as any*/),
      (v4/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "CommandPaletteQuery",
    "selections": [
      {
        "condition": "pages",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TasksSpace",
            "kind": "LinkedField",
            "name": "tasksSpaces",
            "plural": true,
            "selections": [
              (v5/*:: as any*/),
              (v8/*:: as any*/),
              (v6/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      (v10/*:: as any*/),
      {
        "condition": "nodes",
        "kind": "Condition",
        "passingValue": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "KubernetesNode",
            "kind": "LinkedField",
            "name": "kubernetesNodes",
            "plural": true,
            "selections": [
              (v9/*:: as any*/),
              (v11/*:: as any*/),
              (v6/*:: as any*/)
            ],
            "storageKey": null
          }
        ]
      },
      (v12/*:: as any*/),
      (v13/*:: as any*/)
    ]
  },
  "params": {
    "cacheID": "4427f678594bfcd2392a058148ade076",
    "id": null,
    "metadata": {},
    "name": "CommandPaletteQuery",
    "operationKind": "query",
    "text": "query CommandPaletteQuery(\n  $apps: Boolean!\n  $nodes: Boolean!\n  $flags: Boolean!\n  $packages: Boolean!\n  $pages: Boolean!\n) {\n  tasksSpaces @include(if: $pages) {\n    key\n    pages {\n      id\n      path\n      title\n      status\n    }\n    id\n  }\n  fluxApps @include(if: $apps) {\n    id\n    name\n    ready\n    reconciling\n    suspended\n    source {\n      path\n    }\n  }\n  kubernetesNodes @include(if: $nodes) {\n    name\n    roles\n    id\n  }\n  featureFlags(includeArchived: false) @include(if: $flags) {\n    id\n    key\n  }\n  registryPackages @include(if: $packages) {\n    id\n    name\n    description\n  }\n}\n"
  }
};
})();

(node as any).hash = "83196561f65d69cfb1e0cceafc576c4c";

export default node;
