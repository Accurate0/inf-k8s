/**
 * @generated SignedSource<<f192fff5652e66540e0169f942e14c80>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type WafCreateBlockInput = {
  cidr: string;
  gateway?: string | null | undefined;
  reason?: string | null | undefined;
  ttlHours?: number | null | undefined;
};
export type wafCreateBlockMutation$variables = {
  input: WafCreateBlockInput;
};
export type wafCreateBlockMutation$data = {
  readonly wafCreateBlock: {
    readonly enforced: boolean;
    readonly expiresAt: string | null | undefined;
    readonly id: string;
    readonly name: string;
  };
};
export type wafCreateBlockMutation = {
  response: wafCreateBlockMutation$data;
  variables: wafCreateBlockMutation$variables;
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
    "concreteType": "WafBlock",
    "kind": "LinkedField",
    "name": "wafCreateBlock",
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
        "name": "name",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "enforced",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "expiresAt",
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
    "name": "wafCreateBlockMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "wafCreateBlockMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "63bb2c8d4315ac870e2a2086741dc48e",
    "id": null,
    "metadata": {},
    "name": "wafCreateBlockMutation",
    "operationKind": "mutation",
    "text": "mutation wafCreateBlockMutation(\n  $input: WafCreateBlockInput!\n) {\n  wafCreateBlock(input: $input) {\n    id\n    name\n    enforced\n    expiresAt\n  }\n}\n"
  }
};
})();

(node as any).hash = "c99945eae7306a24ed8d18b930c34ae7";

export default node;
