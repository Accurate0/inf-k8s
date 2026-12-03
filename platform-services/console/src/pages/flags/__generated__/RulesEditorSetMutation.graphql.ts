/**
 * @generated SignedSource<<4532e708baa4cabf244cdd4c1a9c2da2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsRuleInput = {
  bucketSalt?: string;
  constraintGroups?: ReadonlyArray<ReadonlyArray<FeatureFlagsConstraintInput>>;
  distributions?: ReadonlyArray<FeatureFlagsDistributionInput>;
  rank: number;
  segmentKey?: string | null | undefined;
  variantKey?: string | null | undefined;
};
export type FeatureFlagsDistributionInput = {
  variantKey: string;
  weight: number;
};
export type FeatureFlagsConstraintInput = {
  attribute: string;
  operator: FeatureFlagsConstraintOperator;
  values?: ReadonlyArray<unknown>;
};
export type RulesEditorSetMutation$variables = {
  flagKey: string;
  rules: ReadonlyArray<FeatureFlagsRuleInput>;
};
export type RulesEditorSetMutation$data = {
  readonly featureFlagsSetFlagRules: {
    readonly " $fragmentSpreads": FragmentRefs<"flag_fields">;
  };
};
export type RulesEditorSetMutation = {
  response: RulesEditorSetMutation$data;
  variables: RulesEditorSetMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "flagKey"
  },
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "rules"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "flagKey",
    "variableName": "flagKey"
  },
  {
    "kind": "Variable",
    "name": "rules",
    "variableName": "rules"
  }
],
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
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "RulesEditorSetMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsSetFlagRules",
        "plural": false,
        "selections": [
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "flag_fields"
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "RulesEditorSetMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsSetFlagRules",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          },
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
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "8639237c8afa50fa85274cc867e39ada",
    "id": null,
    "metadata": {},
    "name": "RulesEditorSetMutation",
    "operationKind": "mutation",
    "text": "mutation RulesEditorSetMutation(\n  $flagKey: String!\n  $rules: [FeatureFlagsRuleInput!]!\n) {\n  featureFlagsSetFlagRules(flagKey: $flagKey, rules: $rules) {\n    ...flag_fields\n    id\n  }\n}\n\nfragment flag_fields on FeatureFlagsFlag {\n  id\n  key\n  valueType\n  enabled\n  archived\n  defaultVariantKey\n  variants {\n    key\n    value\n  }\n  rules {\n    rank\n    segmentKey\n    variantKey\n    bucketSalt\n    distributions {\n      variantKey\n      weight\n    }\n    groups {\n      constraints {\n        attribute\n        operator\n        values\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "45bd418a641dae44bad7bf3660c6b471";

export default node;
