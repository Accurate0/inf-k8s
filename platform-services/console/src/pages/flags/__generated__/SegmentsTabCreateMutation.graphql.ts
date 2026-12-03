/**
 * @generated SignedSource<<e6d474b75db52e521958dec254444f2b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsSegmentInput = {
  constraints?: ReadonlyArray<FeatureFlagsConstraintInput>;
  key: string;
  name: string;
};
export type FeatureFlagsConstraintInput = {
  attribute: string;
  operator: FeatureFlagsConstraintOperator;
  values?: ReadonlyArray<unknown>;
};
export type SegmentsTabCreateMutation$variables = {
  input: FeatureFlagsSegmentInput;
};
export type SegmentsTabCreateMutation$data = {
  readonly featureFlagsCreateSegment: {
    readonly " $fragmentSpreads": FragmentRefs<"SegmentsTab_segment">;
  };
};
export type SegmentsTabCreateMutation = {
  response: SegmentsTabCreateMutation$data;
  variables: SegmentsTabCreateMutation$variables;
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
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "SegmentsTabCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsCreateSegment",
        "plural": false,
        "selections": [
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "SegmentsTab_segment"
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
    "name": "SegmentsTabCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsCreateSegment",
        "plural": false,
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
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "417818aa2c1c137b665d7fb877eb0528",
    "id": null,
    "metadata": {},
    "name": "SegmentsTabCreateMutation",
    "operationKind": "mutation",
    "text": "mutation SegmentsTabCreateMutation(\n  $input: FeatureFlagsSegmentInput!\n) {\n  featureFlagsCreateSegment(input: $input) {\n    ...SegmentsTab_segment\n    id\n  }\n}\n\nfragment SegmentsTab_segment on FeatureFlagsSegment {\n  id\n  key\n  name\n  constraints {\n    attribute\n    operator\n    values\n  }\n}\n"
  }
};
})();

(node as any).hash = "fed5eb09084c5a93c8d4c21796bdc703";

export default node;
