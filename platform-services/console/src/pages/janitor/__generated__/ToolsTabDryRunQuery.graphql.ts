/**
 * @generated SignedSource<<abde33e2f1ea6efc919f29bacc23a38c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ToolsTabDryRunQuery$variables = {
  number: number;
  owner: string;
  repo: string;
};
export type ToolsTabDryRunQuery$data = {
  readonly janitorDryRun: ReadonlyArray<{
    readonly actions: ReadonlyArray<{
      readonly action: string;
      readonly ran: boolean;
    }>;
    readonly dryRun: boolean;
    readonly name: string;
  }> | null | undefined;
};
export type ToolsTabDryRunQuery = {
  response: ToolsTabDryRunQuery$data;
  variables: ToolsTabDryRunQuery$variables;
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
    "name": "ToolsTabDryRunQuery",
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
    "name": "ToolsTabDryRunQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "11d7acaaeeb18f0fe11196cff6e86b07",
    "id": null,
    "metadata": {},
    "name": "ToolsTabDryRunQuery",
    "operationKind": "query",
    "text": "query ToolsTabDryRunQuery(\n  $owner: String!\n  $repo: String!\n  $number: Int!\n) {\n  janitorDryRun(owner: $owner, repo: $repo, number: $number) {\n    name\n    dryRun\n    actions {\n      action\n      ran\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "483c87b9e7152bfac3b9bd0d9f4d2653";

export default node;
