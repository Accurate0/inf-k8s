/**
 * @generated SignedSource<<8f3dbec3daeccea73ed4658024d74c70>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type partsRestartMutation$variables = {
  kind: string;
  name: string;
  namespace: string;
};
export type partsRestartMutation$data = {
  readonly kubernetesRestart:
    | {
        readonly desired: number;
        readonly name: string;
        readonly ready: number;
      }
    | null
    | undefined;
};
export type partsRestartMutation = {
  response: partsRestartMutation$data;
  variables: partsRestartMutation$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'kind',
    },
    v1 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'name',
    },
    v2 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'namespace',
    },
    v3 = [
      {
        alias: null,
        args: [
          {
            kind: 'Variable',
            name: 'kind',
            variableName: 'kind',
          },
          {
            kind: 'Variable',
            name: 'name',
            variableName: 'name',
          },
          {
            kind: 'Variable',
            name: 'namespace',
            variableName: 'namespace',
          },
        ],
        concreteType: 'KubernetesWorkload',
        kind: 'LinkedField',
        name: 'kubernetesRestart',
        plural: false,
        selections: [
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'name',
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
            name: 'desired',
            storageKey: null,
          },
        ],
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: [v0 /*:: as any*/, v1 /*:: as any*/, v2 /*:: as any*/],
      kind: 'Fragment',
      metadata: null,
      name: 'partsRestartMutation',
      selections: v3 /*:: as any*/,
      type: 'Mutation',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [v2 /*:: as any*/, v0 /*:: as any*/, v1 /*:: as any*/],
      kind: 'Operation',
      name: 'partsRestartMutation',
      selections: v3 /*:: as any*/,
    },
    params: {
      cacheID: '5042426adeb66e6df95bf1cd487a7ebf',
      id: null,
      metadata: {},
      name: 'partsRestartMutation',
      operationKind: 'mutation',
      text: 'mutation partsRestartMutation(\n  $namespace: String!\n  $kind: String!\n  $name: String!\n) {\n  kubernetesRestart(namespace: $namespace, kind: $kind, name: $name) {\n    name\n    ready\n    desired\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'ef92e6898bfdf77b669026c60c785f95';

export default node;
