/**
 * @generated SignedSource<<660ff7a6a32e2faba7830c3a3b257254>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SegmentsTabDeleteMutation$variables = {
  key: string;
};
export type SegmentsTabDeleteMutation$data = {
  readonly featureFlagsDeleteSegment: string;
};
export type SegmentsTabDeleteMutation = {
  response: SegmentsTabDeleteMutation$data;
  variables: SegmentsTabDeleteMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "key"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "key",
        "variableName": "key"
      }
    ],
    "kind": "ScalarField",
    "name": "featureFlagsDeleteSegment",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "SegmentsTabDeleteMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "SegmentsTabDeleteMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "dfa3f2e2c041cf2770012bc8482486b4",
    "id": null,
    "metadata": {},
    "name": "SegmentsTabDeleteMutation",
    "operationKind": "mutation",
    "text": "mutation SegmentsTabDeleteMutation(\n  $key: String!\n) {\n  featureFlagsDeleteSegment(key: $key)\n}\n"
  }
};
})();

(node as any).hash = "3edce5dc182ea7b462e4b3af9a9544ee";

export default node;
