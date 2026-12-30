/**
 * @generated SignedSource<<a1113a4965cc58289b0c8c641c3ec702>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksUpdateUserInput = {
  disabled?: boolean | null | undefined;
  displayName?: string | null | undefined;
  kind: TasksAssigneeKind;
  name: string;
  rename?: string | null | undefined;
};
export type PeopleTabUpdateUserMutation$variables = {
  input: TasksUpdateUserInput;
};
export type PeopleTabUpdateUserMutation$data = {
  readonly tasksUpdateUser: {
    readonly disabled: boolean;
    readonly displayName: string | null | undefined;
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  };
};
export type PeopleTabUpdateUserMutation = {
  response: PeopleTabUpdateUserMutation$data;
  variables: PeopleTabUpdateUserMutation$variables;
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
    "name": "tasksUpdateUser",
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
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "displayName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "disabled",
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
    "name": "PeopleTabUpdateUserMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PeopleTabUpdateUserMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "1a01d1e7c891110ba8d9fa43c8782524",
    "id": null,
    "metadata": {},
    "name": "PeopleTabUpdateUserMutation",
    "operationKind": "mutation",
    "text": "mutation PeopleTabUpdateUserMutation(\n  $input: TasksUpdateUserInput!\n) {\n  tasksUpdateUser(input: $input) {\n    kind\n    name\n    displayName\n    disabled\n  }\n}\n"
  }
};
})();

(node as any).hash = "5231b6f6b43d6f557b2453b361cb1cd8";

export default node;
