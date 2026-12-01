/**
 * @generated SignedSource<<b7137c1a184fb37a1baab4b4f82d84e5>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppPageReconcileMutation$variables = {
  name: string;
};
export type AppPageReconcileMutation$data = {
  readonly fluxReconcile:
    | {
        readonly id: string;
        readonly message: string | null | undefined;
        readonly ready: boolean;
      }
    | null
    | undefined;
};
export type AppPageReconcileMutation = {
  response: AppPageReconcileMutation$data;
  variables: AppPageReconcileMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'name',
      },
    ],
    v1 = [
      {
        alias: null,
        args: [
          {
            kind: 'Variable',
            name: 'name',
            variableName: 'name',
          },
        ],
        concreteType: 'FluxApp',
        kind: 'LinkedField',
        name: 'fluxReconcile',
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
            name: 'ready',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'message',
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
      name: 'AppPageReconcileMutation',
      selections: v1 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'AppPageReconcileMutation',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'e1bdad368817adeacf3258ea34ca255b',
      id: null,
      metadata: {},
      name: 'AppPageReconcileMutation',
      operationKind: 'mutation',
      text: 'mutation AppPageReconcileMutation(\n  $name: String!\n) {\n  fluxReconcile(name: $name) {\n    id\n    ready\n    message\n  }\n}\n',
    },
  };
})();

(node as any).hash = '83e9c3bd226d55f0a9be4b112a962cef';

export default node;
