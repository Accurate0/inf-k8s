/**
 * @generated SignedSource<<763f7da4b7ad129e8d5ac490e3a3f3fc>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CandidatesTabQuery$variables = Record<PropertyKey, never>;
export type CandidatesTabQuery$data = {
  readonly wafCandidates: {
    readonly actionable: ReadonlyArray<{
      readonly clientIp: string;
      readonly detections: number;
    }>;
    readonly blocked: ReadonlyArray<{
      readonly clientIp: string;
      readonly detections: number;
    }>;
    readonly protected: ReadonlyArray<{
      readonly clientIp: string;
      readonly detections: number;
      readonly protectedBy: string | null | undefined;
    }>;
    readonly window: string;
  } | null | undefined;
};
export type CandidatesTabQuery = {
  response: CandidatesTabQuery$data;
  variables: CandidatesTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "clientIp",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "detections",
  "storageKey": null
},
v2 = [
  (v0/*:: as any*/),
  (v1/*:: as any*/)
],
v3 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "WafCandidates",
    "kind": "LinkedField",
    "name": "wafCandidates",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "window",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafCandidate",
        "kind": "LinkedField",
        "name": "actionable",
        "plural": true,
        "selections": (v2/*:: as any*/),
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafCandidate",
        "kind": "LinkedField",
        "name": "protected",
        "plural": true,
        "selections": [
          (v0/*:: as any*/),
          (v1/*:: as any*/),
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "protectedBy",
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafCandidate",
        "kind": "LinkedField",
        "name": "blocked",
        "plural": true,
        "selections": (v2/*:: as any*/),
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
    "name": "CandidatesTabQuery",
    "selections": (v3/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "CandidatesTabQuery",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "5eb5b48372ed6375568bcb707eb60e86",
    "id": null,
    "metadata": {},
    "name": "CandidatesTabQuery",
    "operationKind": "query",
    "text": "query CandidatesTabQuery {\n  wafCandidates {\n    window\n    actionable {\n      clientIp\n      detections\n    }\n    protected {\n      clientIp\n      detections\n      protectedBy\n    }\n    blocked {\n      clientIp\n      detections\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "8c07814f1b4c7656d2ea00852c7d362f";

export default node;
