/**
 * @generated SignedSource<<28f1761682ccaf72994c1a1d37826e54>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppPageResumeMutation$variables = {
  name: string;
};
export type AppPageResumeMutation$data = {
  readonly fluxResume:
    | {
        readonly id: string;
        readonly suspended: boolean;
      }
    | null
    | undefined;
};
export type AppPageResumeMutation = {
  response: AppPageResumeMutation$data;
  variables: AppPageResumeMutation$variables;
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
        name: 'fluxResume',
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
      name: 'AppPageResumeMutation',
      selections: v1 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'AppPageResumeMutation',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'c11dcf84698b2e13e7cc9601f17f9252',
      id: null,
      metadata: {},
      name: 'AppPageResumeMutation',
      operationKind: 'mutation',
      text: 'mutation AppPageResumeMutation(\n  $name: String!\n) {\n  fluxResume(name: $name) {\n    id\n    suspended\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'fb5852bab5ff6a302c12321dccce50c1';

export default node;
