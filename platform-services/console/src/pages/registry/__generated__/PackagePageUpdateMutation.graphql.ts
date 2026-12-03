/**
 * @generated SignedSource<<072424b1ab10ad332cd2f379dd6237a3>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryUpdatePackageInput = {
  aliases?: ReadonlyArray<string> | null | undefined;
  binaryName?: string | null | undefined;
  description?: string | null | undefined;
};
export type PackagePageUpdateMutation$variables = {
  input: RegistryUpdatePackageInput;
  name: string;
};
export type PackagePageUpdateMutation$data = {
  readonly registryUpdatePackage: {
    readonly aliases: ReadonlyArray<string>;
    readonly binaryName: string;
    readonly description: string;
    readonly id: string;
  };
};
export type PackagePageUpdateMutation = {
  response: PackagePageUpdateMutation$data;
  variables: PackagePageUpdateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "input"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "name"
},
v2 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "input",
        "variableName": "input"
      },
      {
        "kind": "Variable",
        "name": "name",
        "variableName": "name"
      }
    ],
    "concreteType": "RegistryPackage",
    "kind": "LinkedField",
    "name": "registryUpdatePackage",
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
        "name": "description",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "binaryName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "aliases",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "PackagePageUpdateMutation",
    "selections": (v2/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v1/*:: as any*/),
      (v0/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "PackagePageUpdateMutation",
    "selections": (v2/*:: as any*/)
  },
  "params": {
    "cacheID": "0c11f137110be53d14437da23885abf8",
    "id": null,
    "metadata": {},
    "name": "PackagePageUpdateMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageUpdateMutation(\n  $name: String!\n  $input: RegistryUpdatePackageInput!\n) {\n  registryUpdatePackage(name: $name, input: $input) {\n    id\n    description\n    binaryName\n    aliases\n  }\n}\n"
  }
};
})();

(node as any).hash = "235e695bafaa2a4d0c18c427401a2ffd";

export default node;
