/**
 * @generated SignedSource<<df1f624a112fc007c2de9556fa5ec8d6>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsValueType = "BOOLEAN" | "FLOAT" | "INTEGER" | "OBJECT" | "STRING" | "UNSPECIFIED" | "%future added value";
export type FlagPageQuery$variables = {
  key: string;
};
export type FlagPageQuery$data = {
  readonly featureFlag: {
    readonly archived: boolean;
    readonly defaultVariantKey: string;
    readonly enabled: boolean;
    readonly history: ReadonlyArray<{
      readonly action: string;
      readonly actor: string;
      readonly createdAt: string;
      readonly detail: unknown;
      readonly id: string;
      readonly targetKey: string;
      readonly targetKind: string;
      readonly version: number;
    }>;
    readonly id: string;
    readonly key: string;
    readonly rules: ReadonlyArray<{
      readonly bucketSalt: string;
      readonly distributions: ReadonlyArray<{
        readonly variantKey: string;
        readonly weight: number;
      }>;
      readonly groups: ReadonlyArray<{
        readonly constraints: ReadonlyArray<{
          readonly attribute: string;
          readonly operator: FeatureFlagsConstraintOperator;
          readonly values: ReadonlyArray<unknown>;
        }>;
      }>;
      readonly rank: number;
      readonly segmentKey: string | null | undefined;
      readonly variantKey: string | null | undefined;
    }>;
    readonly valueType: FeatureFlagsValueType;
    readonly variants: ReadonlyArray<{
      readonly key: string;
      readonly value: unknown;
    }>;
  } | null | undefined;
  readonly featureFlagsSegments: ReadonlyArray<{
    readonly key: string;
    readonly name: string;
  }> | null | undefined;
};
export type FlagPageQuery = {
  response: FlagPageQuery$data;
  variables: FlagPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "key"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "variantKey",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": [
    {
      "kind": "Variable",
      "name": "key",
      "variableName": "key"
    }
  ],
  "concreteType": "FeatureFlagsFlag",
  "kind": "LinkedField",
  "name": "featureFlag",
  "plural": false,
  "selections": [
    (v1/*:: as any*/),
    (v2/*:: as any*/),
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
        (v2/*:: as any*/),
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
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "segmentKey",
          "storageKey": null
        },
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "bucketSalt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "FeatureFlagsDistribution",
          "kind": "LinkedField",
          "name": "distributions",
          "plural": true,
          "selections": [
            (v3/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "weight",
              "storageKey": null
            }
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "FeatureFlagsConstraintGroup",
          "kind": "LinkedField",
          "name": "groups",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "concreteType": "FeatureFlagsConstraint",
              "kind": "LinkedField",
              "name": "constraints",
              "plural": true,
              "selections": [
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "attribute",
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "operator",
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "values",
                  "storageKey": null
                }
              ],
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": [
        {
          "kind": "Literal",
          "name": "limit",
          "value": 50
        }
      ],
      "concreteType": "FeatureFlagsChange",
      "kind": "LinkedField",
      "name": "history",
      "plural": true,
      "selections": [
        (v1/*:: as any*/),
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
          "name": "targetKind",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "targetKey",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "detail",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "createdAt",
          "storageKey": null
        }
      ],
      "storageKey": "history(limit:50)"
    }
  ],
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "FlagPageQuery",
    "selections": [
      (v4/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsSegments",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v5/*:: as any*/)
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
    "name": "FlagPageQuery",
    "selections": [
      (v4/*:: as any*/),
      {
        "alias": null,
        "args": null,
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsSegments",
        "plural": true,
        "selections": [
          (v2/*:: as any*/),
          (v5/*:: as any*/),
          (v1/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "be2450216b7bd170c91d5f42ed4753de",
    "id": null,
    "metadata": {},
    "name": "FlagPageQuery",
    "operationKind": "query",
    "text": "query FlagPageQuery(\n  $key: String!\n) {\n  featureFlag(key: $key) {\n    id\n    key\n    valueType\n    enabled\n    archived\n    defaultVariantKey\n    variants {\n      key\n      value\n    }\n    rules {\n      rank\n      segmentKey\n      variantKey\n      bucketSalt\n      distributions {\n        variantKey\n        weight\n      }\n      groups {\n        constraints {\n          attribute\n          operator\n          values\n        }\n      }\n    }\n    history(limit: 50) {\n      id\n      version\n      actor\n      action\n      targetKind\n      targetKey\n      detail\n      createdAt\n    }\n  }\n  featureFlagsSegments {\n    key\n    name\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ced6fdf00137d1b521e9b6168c5d07d8";

export default node;
