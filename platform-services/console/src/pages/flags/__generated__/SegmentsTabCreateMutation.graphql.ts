/**
 * @generated SignedSource<<86caa65d225c20cb0fc41046c9fe2df5>>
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
    readonly " $fragmentSpreads": FragmentRefs<"flag_segment">;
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
    "cacheID": "e32349dcbb14ba9a0e3f39d49a3a7840",
    "id": null,
    "metadata": {},
    "name": "SegmentsTabCreateMutation",
    "operationKind": "mutation",
    "text": "mutation SegmentsTabCreateMutation(\n  $input: FeatureFlagsSegmentInput!\n) {\n  featureFlagsCreateSegment(input: $input) {\n    ...flag_segment\n    id\n  }\n}\n\nfragment flag_segment on FeatureFlagsSegment {\n  id\n  key\n  name\n  constraints {\n    attribute\n    operator\n    values\n  }\n}\n"
  }
};
})();

(node as any).hash = "f0915e5ae19279738553e9ace11f406a";

export default node;
