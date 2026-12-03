/**
 * @generated SignedSource<<188c065d4e24aad31604ef9b88448da7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type JanitorCommandTarget = "ISSUE" | "PR" | "%future added value";
export type JanitorCommandInput = {
  body: string;
  number: number;
  owner: string;
  repo: string;
  target: JanitorCommandTarget;
};
export type ToolsTabCommandMutation$variables = {
  input: JanitorCommandInput;
};
export type ToolsTabCommandMutation$data = {
  readonly janitorCommand: unknown;
};
export type ToolsTabCommandMutation = {
  response: ToolsTabCommandMutation$data;
  variables: ToolsTabCommandMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      }
    ],
    "kind": "ScalarField",
    "name": "janitorCommand",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "ToolsTabCommandMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "ToolsTabCommandMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "f85f7d8374f06dcf051278f10cf9e205",
    "id": null,
    "metadata": {},
    "name": "ToolsTabCommandMutation",
    "operationKind": "mutation",
    "text": "mutation ToolsTabCommandMutation(\n  $input: JanitorCommandInput!\n) {\n  janitorCommand(input: $input)\n}\n"
  }
};
})();

(node as any).hash = "353f46d7cb0ead626c37f4d8fa2a8066";

export default node;
