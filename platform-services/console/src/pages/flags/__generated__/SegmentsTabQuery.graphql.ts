/**
 * @generated SignedSource<<83dc3764fdcfe6223e7bea6aa526bd27>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsConstraintOperator = "CONTAINS" | "ENDS_WITH" | "EQ" | "EXISTS" | "FLAG_MATCHES" | "GT" | "GTE" | "IN" | "LT" | "LTE" | "NEQ" | "NOT_IN" | "REGEX" | "STARTS_WITH" | "UNSPECIFIED" | "%future added value";
export type SegmentsTabQuery$variables = Record<PropertyKey, never>;
export type SegmentsTabQuery$data = {
  readonly featureFlagsSegments: ReadonlyArray<{
    readonly constraints: ReadonlyArray<{
      readonly attribute: string;
      readonly operator: FeatureFlagsConstraintOperator;
      readonly values: ReadonlyArray<unknown>;
    }>;
    readonly id: string;
    readonly key: string;
    readonly name: string;
  }> | null | undefined;
};
export type SegmentsTabQuery = {
  response: SegmentsTabQuery$data;
  variables: SegmentsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "FeatureFlagsSegment",
    "kind": "LinkedField",
    "name": "featureFlagsSegments",
    "plural": true,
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
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "SegmentsTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "SegmentsTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "ee8e656102b2055ac999422359e6bd39",
    "id": null,
    "metadata": {},
    "name": "SegmentsTabQuery",
    "operationKind": "query",
    "text": "query SegmentsTabQuery {\n  featureFlagsSegments {\n    id\n    key\n    name\n    constraints {\n      attribute\n      operator\n      values\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8ac88d7e7415da99e4a8bf1db9f6f871";

export default node;
