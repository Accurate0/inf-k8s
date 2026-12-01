/**
 * @generated SignedSource<<853db3746ddbb8db5d0a1bd6f75b0453>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type partsLogTailQuery$variables = {
  name: string;
  previous: boolean;
};
export type partsLogTailQuery$data = {
  readonly fluxApp:
    | {
        readonly workloads:
          | ReadonlyArray<{
              readonly pods:
                | ReadonlyArray<{
                    readonly containers: ReadonlyArray<{
                      readonly logTail: string | null | undefined;
                      readonly name: string;
                    }>;
                    readonly name: string;
                  }>
                | null
                | undefined;
            }>
          | null
          | undefined;
      }
    | null
    | undefined;
};
export type partsLogTailQuery = {
  response: partsLogTailQuery$data;
  variables: partsLogTailQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'name',
      },
      {
        defaultValue: null,
        kind: 'LocalArgument',
        name: 'previous',
      },
    ],
    v1 = [
      {
        kind: 'Variable',
        name: 'name',
        variableName: 'name',
      },
    ],
    v2 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'name',
      storageKey: null,
    },
    v3 = {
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
          concreteType: 'KubernetesPod',
          kind: 'LinkedField',
          name: 'pods',
          plural: true,
          selections: [
            v2 /*:: as any*/,
            {
              alias: null,
              args: null,
              concreteType: 'KubernetesContainer',
              kind: 'LinkedField',
              name: 'containers',
              plural: true,
              selections: [
                v2 /*:: as any*/,
                {
                  alias: null,
                  args: [
                    {
                      kind: 'Literal',
                      name: 'lines',
                      value: 200,
                    },
                    {
                      kind: 'Variable',
                      name: 'previous',
                      variableName: 'previous',
                    },
                  ],
                  kind: 'ScalarField',
                  name: 'logTail',
                  storageKey: null,
                },
              ],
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
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'partsLogTailQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [v3 /*:: as any*/],
          storageKey: null,
        },
      ],
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Operation',
      name: 'partsLogTailQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [
            v3 /*:: as any*/,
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
      cacheID: '1480d035d92b6218ef37d9d578423630',
      id: null,
      metadata: {},
      name: 'partsLogTailQuery',
      operationKind: 'query',
      text: 'query partsLogTailQuery(\n  $name: String!\n  $previous: Boolean!\n) {\n  fluxApp(name: $name) {\n    workloads {\n      pods {\n        name\n        containers {\n          name\n          logTail(lines: 200, previous: $previous)\n        }\n      }\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'd083102b3e83884673eacdf4cbd9d4bd';

export default node;
