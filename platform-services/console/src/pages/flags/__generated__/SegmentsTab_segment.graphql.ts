/**
 * @generated SignedSource<<12245c64d4d2658041bdb815f808c11f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type SegmentsTab_segment$data = {
  readonly constraints: ReadonlyArray<{
    readonly attribute: string;
    readonly operator: FeatureFlagsConstraintOperator;
    readonly values: ReadonlyArray<unknown>;
  }>;
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly " $fragmentType": "SegmentsTab_segment";
};
export type SegmentsTab_segment$key = {
  readonly " $data"?: SegmentsTab_segment$data;
  readonly " $fragmentSpreads": FragmentRefs<"SegmentsTab_segment">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "SegmentsTab_segment",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "id",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "key",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "name",
      "storageKey": null
    },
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
  "type": "FeatureFlagsSegment",
  "abstractKey": null
};

(node as any).hash = "b9a83568b4cc753fa0680370601831b1";

export default node;
