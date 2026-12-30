/**
 * @generated SignedSource<<175e44134fe19fecd59c34be99ae2729>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksCreateAgentInput = {
  displayName?: string | null | undefined;
  name: string;
};
export type PeopleTabCreateAgentMutation$variables = {
  input: TasksCreateAgentInput;
};
export type PeopleTabCreateAgentMutation$data = {
  readonly tasksCreateAgent: {
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  };
};
export type PeopleTabCreateAgentMutation = {
  response: PeopleTabCreateAgentMutation$data;
  variables: PeopleTabCreateAgentMutation$variables;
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
    "concreteType": "TasksUser",
    "kind": "LinkedField",
    "name": "tasksCreateAgent",
    "plural": false,
    "selections": [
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
        "name": "name",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "PeopleTabCreateAgentMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PeopleTabCreateAgentMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "77be47892b00bb3320670b30180d36a1",
    "id": null,
    "metadata": {},
    "name": "PeopleTabCreateAgentMutation",
    "operationKind": "mutation",
    "text": "mutation PeopleTabCreateAgentMutation(\n  $input: TasksCreateAgentInput!\n) {\n  tasksCreateAgent(input: $input) {\n    kind\n    name\n  }\n}\n"
  }
};
})();

(node as any).hash = "06cf65a66263cfbb98eba830f3e5db92";

export default node;
