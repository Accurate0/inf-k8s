/**
 * @generated SignedSource<<fcdd49759d9e44e117da1f1442251072>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FeatureFlagsVariantInput = {
  key: string;
  value: unknown;
};
export type FlagPageUpsertVariantMutation$variables = {
  flagKey: string;
  variant: FeatureFlagsVariantInput;
};
export type FlagPageUpsertVariantMutation$data = {
  readonly featureFlagsUpsertVariant: {
    readonly " $fragmentSpreads": FragmentRefs<"flag_fields">;
  };
};
export type FlagPageUpsertVariantMutation = {
  response: FlagPageUpsertVariantMutation$data;
  variables: FlagPageUpsertVariantMutation$variables;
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
    "name": "variant"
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
    "name": "variant",
    "variableName": "variant"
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
    "name": "FlagPageUpsertVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsUpsertVariant",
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
    "name": "FlagPageUpsertVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsUpsertVariant",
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
    "cacheID": "4ceaa68ec5ace4aea31f4d09c72a676a",
    "id": null,
    "metadata": {},
    "name": "FlagPageUpsertVariantMutation",
    "operationKind": "mutation",
    "text": "mutation FlagPageUpsertVariantMutation(\n  $flagKey: String!\n  $variant: FeatureFlagsVariantInput!\n) {\n  featureFlagsUpsertVariant(flagKey: $flagKey, variant: $variant) {\n    ...flag_fields\n    id\n  }\n}\n\nfragment flag_fields on FeatureFlagsFlag {\n  id\n  key\n  valueType\n  enabled\n  archived\n  defaultVariantKey\n  variants {\n    key\n    value\n  }\n  rules {\n    rank\n    segmentKey\n    variantKey\n    bucketSalt\n    distributions {\n      variantKey\n      weight\n    }\n    groups {\n      constraints {\n        attribute\n        operator\n        values\n      }\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "f8d99d5027cffc71403edd7bac80b883";

export default node;
