/**
 * @generated SignedSource<<ceb7a16262639da73648ce2a1617e304>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PullRequestsTabDryRunQuery$variables = {
  number: number;
  owner: string;
  repo: string;
};
export type PullRequestsTabDryRunQuery$data = {
  readonly janitorDryRun: ReadonlyArray<{
    readonly actions: ReadonlyArray<{
      readonly action: string;
      readonly ran: boolean;
    }>;
    readonly dryRun: boolean;
    readonly name: string;
  }> | null | undefined;
};
export type PullRequestsTabDryRunQuery = {
  response: PullRequestsTabDryRunQuery$data;
  variables: PullRequestsTabDryRunQuery$variables;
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
    "concreteType": "JanitorMatchedRule",
    "kind": "LinkedField",
    "name": "janitorDryRun",
    "plural": true,
    "selections": [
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
        "kind": "ScalarField",
        "name": "dryRun",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "JanitorRuleAction",
        "kind": "LinkedField",
        "name": "actions",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "action",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "ran",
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
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "PullRequestsTabDryRunQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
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
    "name": "PullRequestsTabDryRunQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "aefa9102cb2be72107c9bdb39b1dcc84",
    "id": null,
    "metadata": {},
    "name": "PullRequestsTabDryRunQuery",
    "operationKind": "query",
    "text": "query PullRequestsTabDryRunQuery(\n  $owner: String!\n  $repo: String!\n  $number: Int!\n) {\n  janitorDryRun(owner: $owner, repo: $repo, number: $number) {\n    name\n    dryRun\n    actions {\n      action\n      ran\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "021823c1b7f6de6e1bc9c9a6fd84cb5e";

export default node;
