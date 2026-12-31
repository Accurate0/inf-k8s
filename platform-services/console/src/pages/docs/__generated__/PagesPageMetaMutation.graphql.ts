/**
 * @generated SignedSource<<ff4e45f596141076d625c45409198051>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TasksSetPageMetaInput = {
  agent?: string | null | undefined;
  applications?: ReadonlyArray<string> | null | undefined;
  labels?: ReadonlyArray<string> | null | undefined;
  page: string;
};
export type PagesPageMetaMutation$variables = {
  input: TasksSetPageMetaInput;
};
export type PagesPageMetaMutation$data = {
  readonly tasksSetPageMeta: {
    readonly applications: ReadonlyArray<{
      readonly deleted: boolean;
      readonly name: string;
    }>;
    readonly id: string;
    readonly labels: ReadonlyArray<string>;
  };
};
export type PagesPageMetaMutation = {
  response: PagesPageMetaMutation$data;
  variables: PagesPageMetaMutation$variables;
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
    "name": "tasksSetPageMeta",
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
        "name": "labels",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "TasksApplication",
        "kind": "LinkedField",
        "name": "applications",
        "plural": true,
        "selections": [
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
            "name": "deleted",
            "storageKey": null
          }
        ],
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
    "name": "PagesPageMetaMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PagesPageMetaMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "27d0108b4797a9a5e8d2f4aa9d06f992",
    "id": null,
    "metadata": {},
    "name": "PagesPageMetaMutation",
    "operationKind": "mutation",
    "text": "mutation PagesPageMetaMutation(\n  $input: TasksSetPageMetaInput!\n) {\n  tasksSetPageMeta(input: $input) {\n    id\n    labels\n    applications {\n      name\n      deleted\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "9372432626067b3e0f65e2fca8fad851";

export default node;
