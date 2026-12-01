/**
 * @generated SignedSource<<a47e2158c14bb891e5a53a9b27804dc5>>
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
      "concreteType": "ForgejoJob",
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
  "type": "ForgejoRun",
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
    "cacheID": "ecfa6f418f32b051042baf87e68abc36",
    "id": null,
    "metadata": {},
    "name": "DeploymentTabJobLogQuery",
    "operationKind": "query",
    "text": "query DeploymentTabJobLogQuery(\n  $id: ID!\n) {\n  node(id: $id) {\n    __typename\n    ... on ForgejoRun {\n      jobs {\n        id\n        status\n        logTail(lines: 200)\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "45d942ef8b5d07739dbf60f24d10a86a";

export default node;
