/**
 * @generated SignedSource<<0c43668132cea8b878216acc5c3974a7>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type LogsTabQuery$variables = {
  contains?: string | null | undefined;
  matches?: string | null | undefined;
  name: string;
  since: number;
};
export type LogsTabQuery$data = {
  readonly fluxApp:
    | {
        readonly workloads:
          | ReadonlyArray<{
              readonly logs:
                | ReadonlyArray<{
                    readonly at: string;
                    readonly container: string;
                    readonly line: string;
                    readonly pod: string;
                  }>
                | null
                | undefined;
              readonly name: string;
            }>
          | null
          | undefined;
      }
    | null
    | undefined;
};
export type LogsTabQuery = {
  response: LogsTabQuery$data;
  variables: LogsTabQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'contains',
    },
    v1 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'matches',
    },
    v2 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'name',
    },
    v3 = {
      defaultValue: null,
      kind: 'LocalArgument',
      name: 'since',
    },
    v4 = [
      {
        kind: 'Variable',
        name: 'name',
        variableName: 'name',
      },
    ],
    v5 = {
      alias: null,
      args: null,
      concreteType: 'KubernetesWorkload',
      kind: 'LinkedField',
      name: 'workloads',
      plural: true,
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
          args: [
            {
              kind: 'Variable',
              name: 'contains',
              variableName: 'contains',
            },
            {
              kind: 'Literal',
              name: 'limit',
              value: 300,
            },
            {
              kind: 'Variable',
              name: 'matches',
              variableName: 'matches',
            },
            {
              kind: 'Variable',
              name: 'sinceMinutes',
              variableName: 'since',
            },
          ],
          concreteType: 'KubernetesLogLine',
          kind: 'LinkedField',
          name: 'logs',
          plural: true,
          selections: [
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'at',
              storageKey: null,
            },
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'pod',
              storageKey: null,
            },
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'container',
              storageKey: null,
            },
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'line',
              storageKey: null,
            },
          ],
          storageKey: null,
        },
      ],
      storageKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: [v0 /*:: as any*/, v1 /*:: as any*/, v2 /*:: as any*/, v3 /*:: as any*/],
      kind: 'Fragment',
      metadata: null,
      name: 'LogsTabQuery',
      selections: [
        {
          alias: null,
          args: v4 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [v5 /*:: as any*/],
          storageKey: null,
        },
      ],
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [v2 /*:: as any*/, v3 /*:: as any*/, v0 /*:: as any*/, v1 /*:: as any*/],
      kind: 'Operation',
      name: 'LogsTabQuery',
      selections: [
        {
          alias: null,
          args: v4 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [
            v5 /*:: as any*/,
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: 'id',
              storageKey: null,
            },
          ],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: 'aa60f13d61534b1d8abb5646f63b6dec',
      id: null,
      metadata: {},
      name: 'LogsTabQuery',
      operationKind: 'query',
      text: 'query LogsTabQuery(\n  $name: String!\n  $since: Int!\n  $contains: String\n  $matches: String\n) {\n  fluxApp(name: $name) {\n    workloads {\n      name\n      logs(contains: $contains, matches: $matches, sinceMinutes: $since, limit: 300) {\n        at\n        pod\n        container\n        line\n      }\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = '6761df2b4d05de55be6ca578e0e39cf8';

export default node;
