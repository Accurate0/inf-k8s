/**
 * @generated SignedSource<<8856ddf91c7cbd6bc003eb8fdee0fe28>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type RegistryCreateTrustedPublisherInput = {
  package: string;
  refPattern?: string | null | undefined;
  repository: string;
  workflow?: string | null | undefined;
};
export type PackagePageAddPublisherMutation$variables = {
  input: RegistryCreateTrustedPublisherInput;
};
export type PackagePageAddPublisherMutation$data = {
  readonly registryCreateTrustedPublisher: {
    readonly id: string;
  };
};
export type PackagePageAddPublisherMutation = {
  response: PackagePageAddPublisherMutation$data;
  variables: PackagePageAddPublisherMutation$variables;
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
    "concreteType": "RegistryTrustedPublisher",
    "kind": "LinkedField",
    "name": "registryCreateTrustedPublisher",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "id",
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
    "name": "PackagePageAddPublisherMutation",
    "selections": (v1/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "PackagePageAddPublisherMutation",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "9f40b9aad57091b029a1f6d513451fd6",
    "id": null,
    "metadata": {},
    "name": "PackagePageAddPublisherMutation",
    "operationKind": "mutation",
    "text": "mutation PackagePageAddPublisherMutation(\n  $input: RegistryCreateTrustedPublisherInput!\n) {\n  registryCreateTrustedPublisher(input: $input) {\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "17428f2810568ea8e916a704c84fdd5b";

export default node;
