/**
 * @generated SignedSource<<79a66e015f5806c461d55b0ecaf1ea75>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppPickerQuery$variables = Record<PropertyKey, never>;
export type AppPickerQuery$data = {
  readonly tasksApplications: ReadonlyArray<{
    readonly name: string;
  }> | null | undefined;
};
export type AppPickerQuery = {
  response: AppPickerQuery$data;
  variables: AppPickerQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "TasksApplication",
    "kind": "LinkedField",
    "name": "tasksApplications",
    "plural": true,
    "selections": [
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
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "AppPickerQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "AppPickerQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "c1607ea0e3548625cba8d2e525abf880",
    "id": null,
    "metadata": {},
    "name": "AppPickerQuery",
    "operationKind": "query",
    "text": "query AppPickerQuery {\n  tasksApplications {\n    name\n  }\n}\n"
  }
};
})();

(node as any).hash = "1e2228abd2b0ef864b01b3d6d6ac4064";

export default node;
