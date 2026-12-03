/**
 * @generated SignedSource<<f8d4855b83ee10cfacd64149e4d5ac16>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type FeatureFlagsReason = "DEFAULT" | "DISABLED" | "ERROR" | "SPLIT" | "STATIC" | "TARGETING_MATCH" | "UNSPECIFIED" | "%future added value";
export type FeatureFlagsContextInput = {
  attributes?: unknown | null | undefined;
  targetingKey: string;
};
export type EvaluateTabQuery$variables = {
  context: FeatureFlagsContextInput;
};
export type EvaluateTabQuery$data = {
  readonly featureFlagsEvaluateAll: ReadonlyArray<{
    readonly errorCode: string | null | undefined;
    readonly errorMessage: string | null | undefined;
    readonly flagKey: string;
    readonly reason: FeatureFlagsReason;
    readonly value: unknown;
    readonly variant: string | null | undefined;
  }> | null | undefined;
};
export type EvaluateTabQuery = {
  response: EvaluateTabQuery$data;
  variables: EvaluateTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "context"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "context",
        "variableName": "context"
      }
    ],
    "concreteType": "FeatureFlagsEvaluation",
    "kind": "LinkedField",
    "name": "featureFlagsEvaluateAll",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "flagKey",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "value",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "variant",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "reason",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "errorCode",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "errorMessage",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "EvaluateTabQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "EvaluateTabQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "3cbb393c021a0d8e06002194a461235d",
    "id": null,
    "metadata": {},
    "name": "EvaluateTabQuery",
    "operationKind": "query",
    "text": "query EvaluateTabQuery(\n  $context: FeatureFlagsContextInput!\n) {\n  featureFlagsEvaluateAll(context: $context) {\n    flagKey\n    value\n    variant\n    reason\n    errorCode\n    errorMessage\n  }\n}\n"
  }
};
})();

(node as any).hash = "e320b245403865d6a8aea2c523624dc5";

export default node;
