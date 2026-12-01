/**
 * @generated SignedSource<<0800116acb7f83c9b3b2b58ce387124b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type SpecTabMainQuery$variables = {
  name: string;
};
export type SpecTabMainQuery$data = {
  readonly fluxApp: {
    readonly source: {
      readonly yamlOnMain: string | null | undefined;
    } | null | undefined;
  } | null | undefined;
};
export type SpecTabMainQuery = {
  response: SpecTabMainQuery$data;
  variables: SpecTabMainQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "name"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "name",
    "variableName": "name"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "concreteType": "FluxAppSource",
  "kind": "LinkedField",
  "name": "source",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "yamlOnMain",
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "SpecTabMainQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/)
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
    "name": "SpecTabMainQuery",
    "selections": [
      {
        "alias": null,
        "args": (v1/*:: as any*/),
        "concreteType": "FluxApp",
        "kind": "LinkedField",
        "name": "fluxApp",
        "plural": false,
        "selections": [
          (v2/*:: as any*/),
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
    "cacheID": "535f45e386329c998122ad3e23217dbb",
    "id": null,
    "metadata": {},
    "name": "SpecTabMainQuery",
    "operationKind": "query",
    "text": "query SpecTabMainQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    source {\n      yamlOnMain\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "ee015c57f7b236cdeb3fd679dec9cf50";

export default node;
