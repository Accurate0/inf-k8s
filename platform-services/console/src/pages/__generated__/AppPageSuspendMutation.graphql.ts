/**
 * @generated SignedSource<<080026a2fe5c7581eb09e8d769de11f8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppPageSuspendMutation$variables = {
  name: string;
};
export type AppPageSuspendMutation$data = {
  readonly fluxSuspend:
    | {
        readonly id: string;
        readonly suspended: boolean;
      }
    | null
    | undefined;
};
export type AppPageSuspendMutation = {
  response: AppPageSuspendMutation$data;
  variables: AppPageSuspendMutation$variables;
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
        name: 'fluxSuspend',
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
            name: 'suspended',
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
      name: 'AppPageSuspendMutation',
      selections: v1 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'AppPageSuspendMutation',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'c707a31b64ccaf64a2340a3e90b0d3b1',
      id: null,
      metadata: {},
      name: 'AppPageSuspendMutation',
      operationKind: 'mutation',
      text: 'mutation AppPageSuspendMutation(\n  $name: String!\n) {\n  fluxSuspend(name: $name) {\n    id\n    suspended\n  }\n}\n',
    },
  };
})();

(node as any).hash = '29d791ffc011c18f959864119fade63c';

export default node;
