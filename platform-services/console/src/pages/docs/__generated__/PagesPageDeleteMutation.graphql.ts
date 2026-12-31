/**
 * @generated SignedSource<<fcab35dcb1e4a9e5b864c9dcafd059a4>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type PagesPageDeleteMutation$variables = {
  page: string;
};
export type PagesPageDeleteMutation$data = {
  readonly tasksDeletePage: boolean;
};
export type PagesPageDeleteMutation = {
  response: PagesPageDeleteMutation$data;
  variables: PagesPageDeleteMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "page"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "page",
        "variableName": "page"
      }
    ],
    "kind": "ScalarField",
    "name": "tasksDeletePage",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PagesPageDeleteMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageDeleteMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "a105b74cc786e4282a35eaf021c0a0af",
    "id": null,
    "metadata": {},
    "name": "PagesPageDeleteMutation",
    "operationKind": "mutation",
    "text": "mutation PagesPageDeleteMutation(\n  $page: String!\n) {\n  tasksDeletePage(page: $page)\n}\n"
  }
};
})();

(node as any).hash = "281873ded791394221722b5181477fc8";

export default node;
