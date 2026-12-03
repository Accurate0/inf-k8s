/**
 * @generated SignedSource<<1c0acfd9bf72885c87be3a12c06d48b1>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FlagPageDeleteVariantMutation$variables = {
  flagKey: string;
  variantKey: string;
};
export type FlagPageDeleteVariantMutation$data = {
  readonly featureFlagsDeleteVariant: {
    readonly " $fragmentSpreads": FragmentRefs<"flags_flag">;
  };
};
export type FlagPageDeleteVariantMutation = {
  response: FlagPageDeleteVariantMutation$data;
  variables: FlagPageDeleteVariantMutation$variables;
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
    "name": "variantKey"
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
    "name": "variantKey",
    "variableName": "variantKey"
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
    "name": "FlagPageDeleteVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsDeleteVariant",
        "plural": false,
        "selections": [
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "flags_flag"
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
    "name": "FlagPageDeleteVariantMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsDeleteVariant",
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
                "concreteType": "FeatureFlagsConstraint",
                "kind": "LinkedField",
                "name": "constraintGroups",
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
    ]
  },
  "params": {
    "cacheID": "04840892ec282af8baf04cced087f1ee",
    "id": null,
    "metadata": {},
    "name": "FlagPageDeleteVariantMutation",
    "operationKind": "mutation",
    "text": "mutation FlagPageDeleteVariantMutation(\n  $flagKey: String!\n  $variantKey: String!\n) {\n  featureFlagsDeleteVariant(flagKey: $flagKey, variantKey: $variantKey) {\n    ...flags_flag\n    id\n  }\n}\n\nfragment flags_flag on FeatureFlagsFlag {\n  id\n  key\n  valueType\n  enabled\n  archived\n  defaultVariantKey\n  variants {\n    key\n    value\n  }\n  rules {\n    rank\n    segmentKey\n    variantKey\n    bucketSalt\n    distributions {\n      variantKey\n      weight\n    }\n    constraintGroups {\n      attribute\n      operator\n      values\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "dca8cf675db0747cb4dc906432177668";

export default node;
