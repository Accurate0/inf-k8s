/**
 * @generated SignedSource<<29630b0e8f6e8e606504c20a03e2744c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "USER" | "%future added value";
export type TasksUpdateUserInput = {
  disabled?: boolean | null | undefined;
  displayName?: string | null | undefined;
  kind: TasksAssigneeKind;
  name: string;
  rename?: string | null | undefined;
};
export type TasksPageUpdateUserMutation$variables = {
  input: TasksUpdateUserInput;
};
export type TasksPageUpdateUserMutation$data = {
  readonly tasksUpdateUser: {
    readonly disabled: boolean;
    readonly displayName: string | null | undefined;
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  };
};
export type TasksPageUpdateUserMutation = {
  response: TasksPageUpdateUserMutation$data;
  variables: TasksPageUpdateUserMutation$variables;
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
    "name": "TasksPageUpdateUserMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "TasksPageUpdateUserMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "4286d6ed632b8d2e0b5304293ade6839",
    "id": null,
    "metadata": {},
    "name": "TasksPageUpdateUserMutation",
    "operationKind": "mutation",
    "text": "mutation TasksPageUpdateUserMutation(\n  $input: TasksUpdateUserInput!\n) {\n  tasksUpdateUser(input: $input) {\n    kind\n    name\n    displayName\n    disabled\n  }\n}\n"
  }
};
})();

(node as any).hash = "7fc21bcd6f3cec04612f362446c72e16";

export default node;
