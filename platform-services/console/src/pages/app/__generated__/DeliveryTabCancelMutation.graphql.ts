/**
 * @generated SignedSource<<1cece7e0b41b00aad1c4d704a40b6a49>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeliveryTabCancelMutation$variables = {
  id: string;
};
export type DeliveryTabCancelMutation$data = {
  readonly forgejoCancel:
    | {
        readonly id: string;
        readonly status: string;
      }
    | null
    | undefined;
};
export type DeliveryTabCancelMutation = {
  response: DeliveryTabCancelMutation$data;
  variables: DeliveryTabCancelMutation$variables;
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
        name: 'forgejoCancel',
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
      name: 'DeliveryTabCancelMutation',
      selections: v1 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'DeliveryTabCancelMutation',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'f40b4325c8031daacecaff315205fca4',
      id: null,
      metadata: {},
      name: 'DeliveryTabCancelMutation',
      operationKind: 'mutation',
      text: 'mutation DeliveryTabCancelMutation(\n  $id: ID!\n) {\n  forgejoCancel(id: $id) {\n    id\n    status\n  }\n}\n',
    },
  };
})();

(node as any).hash = '05456f56e40e228588af361ed01b5842';

export default node;
