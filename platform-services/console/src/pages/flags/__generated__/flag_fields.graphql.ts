/**
 * @generated SignedSource<<cf5ac605d695e2effe446514a3c29c07>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsValueType = "BOOLEAN" | "FLOAT" | "INTEGER" | "OBJECT" | "STRING" | "UNSPECIFIED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type flag_fields$data = {
  readonly archived: boolean;
  readonly defaultVariantKey: string;
  readonly enabled: boolean;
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
  readonly " $fragmentType": "flag_fields";
};
export type flag_fields$key = {
  readonly " $data"?: flag_fields$data;
  readonly " $fragmentSpreads": FragmentRefs<"flag_fields">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "key",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "variantKey",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "flag_fields",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "id",
      "storageKey": null
    },
    (v0/*:: as any*/),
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
        (v0/*:: as any*/),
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
        (v1/*:: as any*/),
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
            (v1/*:: as any*/),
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
  "type": "FeatureFlagsFlag",
  "abstractKey": null
};
})();

(node as any).hash = "1be9f7fe56a78add923a8fbb6a41af75";

export default node;
