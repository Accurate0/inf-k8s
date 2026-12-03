/**
 * @generated SignedSource<<358b09ec95554fa751e9028a5963ada9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsValueType = "BOOLEAN" | "FLOAT" | "INTEGER" | "OBJECT" | "STRING" | "UNSPECIFIED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type flags_flag$data = {
  readonly archived: boolean;
  readonly defaultVariantKey: string;
  readonly enabled: boolean;
  readonly id: string;
  readonly key: string;
  readonly rules: ReadonlyArray<{
    readonly bucketSalt: string;
    readonly constraintGroups: ReadonlyArray<ReadonlyArray<{
      readonly attribute: string;
      readonly operator: FeatureFlagsConstraintOperator;
      readonly values: ReadonlyArray<unknown>;
    }>>;
    readonly distributions: ReadonlyArray<{
      readonly variantKey: string;
      readonly weight: number;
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
  readonly " $fragmentType": "flags_flag";
};
export type flags_flag$key = {
  readonly " $data"?: flags_flag$data;
  readonly " $fragmentSpreads": FragmentRefs<"flags_flag">;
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
  "name": "flags_flag",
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
  "type": "FeatureFlagsFlag",
  "abstractKey": null
};
})();

(node as any).hash = "72079320c1bb19fed49a29190b659a15";

export default node;
