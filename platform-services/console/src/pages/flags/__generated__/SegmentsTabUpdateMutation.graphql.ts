/**
 * @generated SignedSource<<e536863536f3fcae08fed51567385d0a>>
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
export type SegmentsTabUpdateMutation$variables = {
  input: FeatureFlagsSegmentInput;
};
export type SegmentsTabUpdateMutation$data = {
  readonly featureFlagsUpdateSegment: {
    readonly " $fragmentSpreads": FragmentRefs<"flag_segment">;
  };
};
export type SegmentsTabUpdateMutation = {
  response: SegmentsTabUpdateMutation$data;
  variables: SegmentsTabUpdateMutation$variables;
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
    "name": "SegmentsTabUpdateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsUpdateSegment",
        "plural": false,
        "selections": [
          {
            "args": null,
            "kind": "FragmentSpread",
            "name": "flag_segment"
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
    "name": "SegmentsTabUpdateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FeatureFlagsSegment",
        "kind": "LinkedField",
        "name": "featureFlagsUpdateSegment",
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
    "cacheID": "b7e20c12adc25d8e7a1447285d99825b",
    "id": null,
    "metadata": {},
    "name": "SegmentsTabUpdateMutation",
    "operationKind": "mutation",
    "text": "mutation SegmentsTabUpdateMutation(\n  $input: FeatureFlagsSegmentInput!\n) {\n  featureFlagsUpdateSegment(input: $input) {\n    ...flag_segment\n    id\n  }\n}\n\nfragment flag_segment on FeatureFlagsSegment {\n  id\n  key\n  name\n  constraints {\n    attribute\n    operator\n    values\n  }\n}\n"
  }
};
})();

(node as any).hash = "5d00ac1874aeffaef7c8853c28ced2e4";

export default node;
