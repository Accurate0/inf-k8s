/**
 * @generated SignedSource<<30f0bc60dc84327b5da259f018cb3d20>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FeatureFlagsValueType = "BOOLEAN" | "FLOAT" | "INTEGER" | "OBJECT" | "STRING" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsCreateFlagInput = {
  defaultVariantKey: string;
  enabled?: boolean;
  key: string;
  valueType: FeatureFlagsValueType;
  variants: ReadonlyArray<FeatureFlagsVariantInput>;
};
export type FeatureFlagsVariantInput = {
  key: string;
  value: unknown;
};
export type FlagsTabCreateMutation$variables = {
  input: FeatureFlagsCreateFlagInput;
};
export type FlagsTabCreateMutation$data = {
  readonly featureFlagsCreateFlag: {
    readonly " $fragmentSpreads": FragmentRefs<"flags_flag">;
  };
};
export type FlagsTabCreateMutation = {
  response: FlagsTabCreateMutation$data;
  variables: FlagsTabCreateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "input",
    "variableName": "input"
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
    "name": "FlagsTabCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsCreateFlag",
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
    "name": "FlagsTabCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsFlag",
        "kind": "LinkedField",
        "name": "featureFlagsCreateFlag",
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
    "cacheID": "03b68e2b515755e7f4f97e404b09ef5b",
    "id": null,
    "metadata": {},
    "name": "FlagsTabCreateMutation",
    "operationKind": "mutation",
    "text": "mutation FlagsTabCreateMutation(\n  $input: FeatureFlagsCreateFlagInput!\n) {\n  featureFlagsCreateFlag(input: $input) {\n    ...flags_flag\n    id\n  }\n}\n\nfragment flags_flag on FeatureFlagsFlag {\n  id\n  key\n  valueType\n  enabled\n  archived\n  defaultVariantKey\n  variants {\n    key\n    value\n  }\n  rules {\n    rank\n    segmentKey\n    variantKey\n    bucketSalt\n    distributions {\n      variantKey\n      weight\n    }\n    constraintGroups {\n      attribute\n      operator\n      values\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "07ab05fbaccd616cd1e485d3ec8390aa";

export default node;
