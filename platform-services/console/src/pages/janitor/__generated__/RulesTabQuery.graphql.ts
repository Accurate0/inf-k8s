/**
 * @generated SignedSource<<57fb1c05a5a657626639231d8afe1b1c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RulesTabQuery$variables = Record<PropertyKey, never>;
export type RulesTabQuery$data = {
  readonly janitorRules: ReadonlyArray<{
    readonly dependsOn: ReadonlyArray<string>;
    readonly enabled: string;
    readonly id: string;
    readonly name: string;
    readonly priority: number;
  }> | null | undefined;
};
export type RulesTabQuery = {
  response: RulesTabQuery$data;
  variables: RulesTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "JanitorRule",
    "kind": "LinkedField",
    "name": "janitorRules",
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
        "name": "name",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "enabled",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "priority",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "dependsOn",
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
    "name": "RulesTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "RulesTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "dab22fd220b780df79ab204d67ad0778",
    "id": null,
    "metadata": {},
    "name": "RulesTabQuery",
    "operationKind": "query",
    "text": "query RulesTabQuery {\n  janitorRules {\n    id\n    name\n    enabled\n    priority\n    dependsOn\n  }\n}\n"
  }
};
})();

(node as any).hash = "d29e3c89454e31bcf85a126d6c152b31";

export default node;
