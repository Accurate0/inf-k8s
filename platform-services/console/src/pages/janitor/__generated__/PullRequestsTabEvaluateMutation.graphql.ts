/**
 * @generated SignedSource<<9f35bab84cdaa69d0d2c59d85ce6b923>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PullRequestsTabEvaluateMutation$variables = {
  number: number;
  owner: string;
  repo: string;
};
export type PullRequestsTabEvaluateMutation$data = {
  readonly janitorEvaluatePr: boolean;
};
export type PullRequestsTabEvaluateMutation = {
  response: PullRequestsTabEvaluateMutation$data;
  variables: PullRequestsTabEvaluateMutation$variables;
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
    "name": "PullRequestsTabEvaluateMutation",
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
    "name": "PullRequestsTabEvaluateMutation",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "6ebcc36937f3a7f1549fec5f3a5f8662",
    "id": null,
    "metadata": {},
    "name": "PullRequestsTabEvaluateMutation",
    "operationKind": "mutation",
    "text": "mutation PullRequestsTabEvaluateMutation(\n  $owner: String!\n  $repo: String!\n  $number: Int!\n) {\n  janitorEvaluatePr(owner: $owner, repo: $repo, number: $number)\n}\n"
  }
};
})();

(node as any).hash = "7de029bec36c6514c9de671e6ac99826";

export default node;
