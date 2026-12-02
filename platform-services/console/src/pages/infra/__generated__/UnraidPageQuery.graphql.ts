/**
 * @generated SignedSource<<7529ecc72e5077658c861de09a8ec7d4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type UnraidPageQuery$variables = Record<PropertyKey, never>;
export type UnraidPageQuery$data = {
  readonly homeUnraid: {
    readonly array: {
      readonly kilobytesFree: number;
      readonly kilobytesTotal: number;
      readonly kilobytesUsed: number;
      readonly parityErrors: number | null | undefined;
      readonly parityProgress: number | null | undefined;
      readonly parityRunning: boolean;
      readonly parityStatus: string;
      readonly state: string;
    };
    readonly disks: ReadonlyArray<{
      readonly errors: number | null | undefined;
      readonly fsSizeKb: number | null | undefined;
      readonly fsUsedKb: number | null | undefined;
      readonly kind: string;
      readonly name: string;
      readonly spinning: boolean | null | undefined;
      readonly status: string | null | undefined;
      readonly temperature: number | null | undefined;
    }>;
    readonly recordedAt: string;
  } | null | undefined;
};
export type UnraidPageQuery = {
  response: UnraidPageQuery$data;
  variables: UnraidPageQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "HomeUnraid",
    "kind": "LinkedField",
    "name": "homeUnraid",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "recordedAt",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "HomeUnraidArray",
        "kind": "LinkedField",
        "name": "array",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "state",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "kilobytesUsed",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "kilobytesFree",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "kilobytesTotal",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "parityStatus",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "parityProgress",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "parityErrors",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "parityRunning",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "HomeUnraidDisk",
        "kind": "LinkedField",
        "name": "disks",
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
            "name": "kind",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "status",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "temperature",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fsUsedKb",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "fsSizeKb",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "errors",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "spinning",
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
    "name": "UnraidPageQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "UnraidPageQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "6c6ec55d6d909069dbe2c103f05a9cd1",
    "id": null,
    "metadata": {},
    "name": "UnraidPageQuery",
    "operationKind": "query",
    "text": "query UnraidPageQuery {\n  homeUnraid {\n    recordedAt\n    array {\n      state\n      kilobytesUsed\n      kilobytesFree\n      kilobytesTotal\n      parityStatus\n      parityProgress\n      parityErrors\n      parityRunning\n    }\n    disks {\n      name\n      kind\n      status\n      temperature\n      fsUsedKb\n      fsSizeKb\n      errors\n      spinning\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "708c4be15a0043a86e5d4ae3e9e7ad5d";

export default node;
