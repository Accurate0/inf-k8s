/**
 * @generated SignedSource<<835abade0907cb0b93f06ff75c2e6e7f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type changesFlagsQuery$variables = {
  limit: number;
  since: string;
  until: string;
};
export type changesFlagsQuery$data = {
  readonly featureFlagsHistory: ReadonlyArray<{
    readonly action: string;
    readonly actor: string;
    readonly createdAt: string;
    readonly targetKey: string;
    readonly targetKind: string;
  }> | null | undefined;
};
export type changesFlagsQuery = {
  response: changesFlagsQuery$data;
  variables: changesFlagsQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "limit"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "since"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "until"
},
v3 = [
  {
    "kind": "Variable",
    "name": "limit",
    "variableName": "limit"
  },
  {
    "kind": "Variable",
    "name": "since",
    "variableName": "since"
  },
  {
    "kind": "Variable",
    "name": "until",
    "variableName": "until"
  }
],
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "actor",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "action",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "targetKind",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "targetKey",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "changesFlagsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "FeatureFlagsChange",
        "kind": "LinkedField",
        "name": "featureFlagsHistory",
        "plural": true,
        "selections": [
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/)
        ],
        "storageKey": null
      }
    ],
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
    "name": "changesFlagsQuery",
    "selections": [
      {
        "alias": null,
        "args": (v3/*:: as any*/),
        "concreteType": "FeatureFlagsChange",
        "kind": "LinkedField",
        "name": "featureFlagsHistory",
        "plural": true,
        "selections": [
          (v4/*:: as any*/),
          (v5/*:: as any*/),
          (v6/*:: as any*/),
          (v7/*:: as any*/),
          (v8/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "e2d629e39ea6609c77ea52e34e055418",
    "id": null,
    "metadata": {},
    "name": "changesFlagsQuery",
    "operationKind": "query",
    "text": "query changesFlagsQuery(\n  $since: DateTime!\n  $until: DateTime!\n  $limit: Int!\n) {\n  featureFlagsHistory(since: $since, until: $until, limit: $limit) {\n    actor\n    action\n    targetKind\n    targetKey\n    createdAt\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "e574b1a1ec46838e0350965a4df13f06";

export default node;
