/**
 * @generated SignedSource<<1ee075720e3ed03441939fea7c3adaaf>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ToolsTabEvaluateMutation$variables = {
  number: number;
  owner: string;
  repo: string;
};
export type ToolsTabEvaluateMutation$data = {
  readonly janitorEvaluatePr: boolean;
};
export type ToolsTabEvaluateMutation = {
  response: ToolsTabEvaluateMutation$data;
  variables: ToolsTabEvaluateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "number"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "owner"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "repo"
},
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "number",
        "variableName": "number"
      },
      {
        "kind": "Variable",
        "name": "owner",
        "variableName": "owner"
      },
      {
        "kind": "Variable",
        "name": "repo",
        "variableName": "repo"
      }
    ],
    "kind": "ScalarField",
    "name": "janitorEvaluatePr",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "ToolsTabEvaluateMutation",
    "selections": (v3/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v2/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "ToolsTabEvaluateMutation",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "8c266ae460c83fcc4c1cb0b42c52a843",
    "id": null,
    "metadata": {},
    "name": "ToolsTabEvaluateMutation",
    "operationKind": "mutation",
    "text": "mutation ToolsTabEvaluateMutation(\n  $owner: String!\n  $repo: String!\n  $number: Int!\n) {\n  janitorEvaluatePr(owner: $owner, repo: $repo, number: $number)\n}\n"
  }
};
})();

(node as any).hash = "03a7bf658832e9d4136ee067718ee082";

export default node;
