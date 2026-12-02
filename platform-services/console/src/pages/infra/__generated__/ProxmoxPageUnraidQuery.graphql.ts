/**
 * @generated SignedSource<<6d9461caf4859f114fab07f3d4e0487b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type ProxmoxPageUnraidQuery$variables = Record<PropertyKey, never>;
export type ProxmoxPageUnraidQuery$data = {
  readonly homeUnraid: {
    readonly array: {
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
export type ProxmoxPageUnraidQuery = {
  response: ProxmoxPageUnraidQuery$data;
  variables: ProxmoxPageUnraidQuery$variables;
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
    "name": "ProxmoxPageUnraidQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "ProxmoxPageUnraidQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "8faf82c784439af8654d1a73eed82d84",
    "id": null,
    "metadata": {},
    "name": "ProxmoxPageUnraidQuery",
    "operationKind": "query",
    "text": "query ProxmoxPageUnraidQuery {\n  homeUnraid {\n    recordedAt\n    array {\n      state\n      kilobytesUsed\n      kilobytesTotal\n      parityStatus\n      parityProgress\n      parityErrors\n      parityRunning\n    }\n    disks {\n      name\n      kind\n      status\n      temperature\n      fsUsedKb\n      fsSizeKb\n      errors\n      spinning\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "e26256f95873b679408cfa89df9166ac";

export default node;
