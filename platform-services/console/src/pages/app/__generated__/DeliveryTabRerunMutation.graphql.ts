/**
 * @generated SignedSource<<17bfa7a8cb495f01d59a082d09a788bc>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeliveryTabRerunMutation$variables = {
  id: string;
};
export type DeliveryTabRerunMutation$data = {
  readonly forgejoRerun:
    | {
        readonly id: string;
        readonly status: string;
      }
    | null
    | undefined;
};
export type DeliveryTabRerunMutation = {
  response: DeliveryTabRerunMutation$data;
  variables: DeliveryTabRerunMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'id',
      },
    ],
    v1 = [
      {
        alias: null,
        args: [
          {
            kind: 'Variable',
            name: 'id',
            variableName: 'id',
          },
        ],
        concreteType: 'ForgejoRun',
        kind: 'LinkedField',
        name: 'forgejoRerun',
        plural: false,
        selections: [
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'id',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'status',
            storageKey: null,
          },
        ],
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'DeliveryTabRerunMutation',
      selections: v1 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'DeliveryTabRerunMutation',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'abddcbed0df6efd98499474b03169db6',
      id: null,
      metadata: {},
      name: 'DeliveryTabRerunMutation',
      operationKind: 'mutation',
      text: 'mutation DeliveryTabRerunMutation(\n  $id: ID!\n) {\n  forgejoRerun(id: $id) {\n    id\n    status\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'd9b87da7c2838be8b9ece113995809af';

export default node;
