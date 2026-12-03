/**
 * @generated SignedSource<<27630603304ab0ef2a19dd50cd4d040e>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AllowlistTabQuery$variables = Record<PropertyKey, never>;
export type AllowlistTabQuery$data = {
  readonly wafAllowlist: {
    readonly manual: ReadonlyArray<{
      readonly at: string;
      readonly cidr: string;
      readonly createdBy: string;
      readonly id: string;
      readonly note: string | null | undefined;
    }>;
    readonly protected: ReadonlyArray<{
      readonly count: number;
      readonly source: string;
    }>;
  } | null | undefined;
};
export type AllowlistTabQuery = {
  response: AllowlistTabQuery$data;
  variables: AllowlistTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "WafAllowlist",
    "kind": "LinkedField",
    "name": "wafAllowlist",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "WafAllowlistEntry",
        "kind": "LinkedField",
        "name": "manual",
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
            "name": "cidr",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "note",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "createdBy",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "at",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafProtectedSource",
        "kind": "LinkedField",
        "name": "protected",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "source",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "count",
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
    "name": "AllowlistTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "AllowlistTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "a30fc3c948e6c208378ff54b77a0ecaf",
    "id": null,
    "metadata": {},
    "name": "AllowlistTabQuery",
    "operationKind": "query",
    "text": "query AllowlistTabQuery {\n  wafAllowlist {\n    manual {\n      id\n      cidr\n      note\n      createdBy\n      at\n    }\n    protected {\n      source\n      count\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "4ee08c54cadcc9ca726889221b2657c4";

export default node;
