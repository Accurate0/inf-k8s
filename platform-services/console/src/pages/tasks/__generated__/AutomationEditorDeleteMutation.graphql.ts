/**
 * @generated SignedSource<<1ca4f722e714180f91e07dbc9291f1f9>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AutomationEditorDeleteMutation$variables = {
  id: string;
};
export type AutomationEditorDeleteMutation$data = {
  readonly tasksDeleteAutomation: boolean;
};
export type AutomationEditorDeleteMutation = {
  response: AutomationEditorDeleteMutation$data;
  variables: AutomationEditorDeleteMutation$variables;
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
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "id",
        "variableName": "id"
      }
    ],
    "kind": "ScalarField",
    "name": "tasksDeleteAutomation",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "AutomationEditorDeleteMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "AutomationEditorDeleteMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "97c635310b9a96cfee23a213f82930fb",
    "id": null,
    "metadata": {},
    "name": "AutomationEditorDeleteMutation",
    "operationKind": "mutation",
    "text": "mutation AutomationEditorDeleteMutation(\n  $id: ID!\n) {\n  tasksDeleteAutomation(id: $id)\n}\n"
  }
};
})();

(node as any).hash = "e3e1389bd2755a0e1fc0e5124919d89b";

export default node;
