/**
 * @generated SignedSource<<cbf0badc4e9f5136fc2fb2b1578fcac3>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsValueType = "BOOLEAN" | "FLOAT" | "INTEGER" | "OBJECT" | "STRING" | "UNSPECIFIED" | "%future added value";
export type FlagsTabQuery$variables = {
  archived: boolean;
};
export type FlagsTabQuery$data = {
  readonly featureFlags: ReadonlyArray<{
    readonly archived: boolean;
    readonly defaultVariantKey: string;
    readonly enabled: boolean;
    readonly id: string;
    readonly key: string;
    readonly rules: ReadonlyArray<{
      readonly rank: number;
    }>;
    readonly valueType: FeatureFlagsValueType;
    readonly variants: ReadonlyArray<{
      readonly key: string;
      readonly value: unknown;
    }>;
  }> | null | undefined;
};
export type FlagsTabQuery = {
  response: FlagsTabQuery$data;
  variables: FlagsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "archived"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "includeArchived",
        "variableName": "archived"
      }
    ],
    "concreteType": "FeatureFlagsFlag",
    "kind": "LinkedField",
    "name": "featureFlags",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
        "storageKey": null
      },
      (v1/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "valueType",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "enabled",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "archived",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "defaultVariantKey",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FeatureFlagsVariant",
        "kind": "LinkedField",
        "name": "variants",
        "plural": true,
        "selections": [
          (v1/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "value",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "FeatureFlagsRule",
        "kind": "LinkedField",
        "name": "rules",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "rank",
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
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "FlagsTabQuery",
    "selections": (v2/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "FlagsTabQuery",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "e264a25736a1364dc9a305aa9e47f45b",
    "id": null,
    "metadata": {},
    "name": "FlagsTabQuery",
    "operationKind": "query",
    "text": "query FlagsTabQuery(\n  $archived: Boolean!\n) {\n  featureFlags(includeArchived: $archived) {\n    id\n    key\n    valueType\n    enabled\n    archived\n    defaultVariantKey\n    variants {\n      key\n      value\n    }\n    rules {\n      rank\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "5a375b5c120cb1b4449bd20d9c4ab2a7";

export default node;
