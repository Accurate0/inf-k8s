/**
 * @generated SignedSource<<b1ada0e9840432318f78cdf2bd39c081>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type TasksCreatePageInput = {
  after?: string | null | undefined;
  agent?: string | null | undefined;
  applications?: ReadonlyArray<string>;
  body?: string;
  labels?: ReadonlyArray<string>;
  message?: string | null | undefined;
  parent?: string | null | undefined;
  slug?: string | null | undefined;
  space: string;
  status?: TasksPageStatus;
  title: string;
};
export type PagesPageCreateMutation$variables = {
  input: TasksCreatePageInput;
};
export type PagesPageCreateMutation$data = {
  readonly tasksCreatePage: {
    readonly id: string;
    readonly path: string;
  };
};
export type PagesPageCreateMutation = {
  response: PagesPageCreateMutation$data;
  variables: PagesPageCreateMutation$variables;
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
    "concreteType": "TasksPage",
    "kind": "LinkedField",
    "name": "tasksCreatePage",
    "plural": false,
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
        "name": "path",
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
    "name": "PagesPageCreateMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageCreateMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "c46fb1ecccfc464d312ac0aeec79c743",
    "id": null,
    "metadata": {},
    "name": "PagesPageCreateMutation",
    "operationKind": "mutation",
    "text": "mutation PagesPageCreateMutation(\n  $input: TasksCreatePageInput!\n) {\n  tasksCreatePage(input: $input) {\n    id\n    path\n  }\n}\n"
  }
};
})();

(node as any).hash = "852c39d63f47910c668e2288e186d00d";

export default node;
