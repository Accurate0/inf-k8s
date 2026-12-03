/**
 * @generated SignedSource<<6011f9463d951b337d31760f6cd00db4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type flag_segment$data = {
  readonly constraints: ReadonlyArray<{
    readonly attribute: string;
    readonly operator: FeatureFlagsConstraintOperator;
    readonly values: ReadonlyArray<unknown>;
  }>;
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly " $fragmentType": "flag_segment";
};
export type flag_segment$key = {
  readonly " $data"?: flag_segment$data;
  readonly " $fragmentSpreads": FragmentRefs<"flag_segment">;
};

const node: ReaderFragment = {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "flag_segment",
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

(node as any).hash = "b21aa70644a7e36b69a2b5cf01c393f7";

export default node;
