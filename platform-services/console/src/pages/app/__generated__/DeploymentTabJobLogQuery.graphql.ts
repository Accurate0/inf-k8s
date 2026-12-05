/**
 * @generated SignedSource<<7074d6818f6b1816f814421de3ad5541>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeploymentTabJobLogQuery$variables = {
  id: string;
};
export type DeploymentTabJobLogQuery$data = {
  readonly node: {
    readonly jobs?: ReadonlyArray<{
      readonly id: string;
      readonly logTail: string | null | undefined;
      readonly status: string;
    }> | null | undefined;
  } | null | undefined;
};
export type DeploymentTabJobLogQuery = {
  response: DeploymentTabJobLogQuery$data;
  variables: DeploymentTabJobLogQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "id"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "id",
    "variableName": "id"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "kind": "InlineFragment",
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "ForgejoWorkflowJob",
      "kind": "LinkedField",
      "name": "jobs",
      "plural": true,
      "selections": [
        (v2/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "status",
          "storageKey": null
        },
        {
          "alias": null,
          "args": [
            {
              "kind": "Literal",
              "name": "lines",
              "value": 200
            }
          ],
          "kind": "ScalarField",
          "name": "logTail",
          "storageKey": "logTail(lines:200)"
        }
      ],
      "storageKey": null
    }
  ],
  "type": "ForgejoWorkflowRun",
  "abstractKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "DeploymentTabJobLogQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": [
          (v3/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "DeploymentTabJobLogQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": null,
        "kind": "LinkedField",
        "name": "node",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "__typename",
            "storageKey": null
          },
          (v3/*:: as any*/),
          (v2/*:: as any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "9c6aba0072467f0e71de5ce4198bd487",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabJobLogQuery",
    "operationKind": "query",
    "text": "query DeploymentTabJobLogQuery(\n  $id: ID!\n) {\n  node(id: $id) {\n    __typename\n    ... on ForgejoWorkflowRun {\n      jobs {\n        id\n        status\n        logTail(lines: 200)\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "d8b7b71576f46ab57d301a0d76f1cf23";

export default node;
