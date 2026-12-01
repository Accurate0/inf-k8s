/**
 * @generated SignedSource<<e0020a6fc7ff37424a6fc8fb9f3e807c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeliveryTabJobLogQuery$variables = {
  id: string;
};
export type DeliveryTabJobLogQuery$data = {
  readonly node:
    | {
        readonly jobs?:
          | ReadonlyArray<{
              readonly id: string;
              readonly logTail: string | null | undefined;
            }>
          | null
          | undefined;
      }
    | null
    | undefined;
};
export type DeliveryTabJobLogQuery = {
  response: DeliveryTabJobLogQuery$data;
  variables: DeliveryTabJobLogQuery$variables;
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
        kind: 'Variable',
        name: 'id',
        variableName: 'id',
      },
    ],
    v2 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'id',
      storageKey: null,
    },
    v3 = {
      kind: 'InlineFragment',
      selections: [
        {
          alias: null,
          args: null,
          concreteType: 'ForgejoJob',
          kind: 'LinkedField',
          name: 'jobs',
          plural: true,
          selections: [
            v2 /*:: as any*/,
            {
              alias: null,
              args: [
                {
                  kind: 'Literal',
                  name: 'lines',
                  value: 120,
                },
              ],
              kind: 'ScalarField',
              name: 'logTail',
              storageKey: 'logTail(lines:120)',
            },
          ],
          storageKey: null,
        },
      ],
      type: 'ForgejoRun',
      abstractKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'DeliveryTabJobLogQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: null,
          kind: 'LinkedField',
          name: 'node',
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
      name: 'DeliveryTabJobLogQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: null,
          kind: 'LinkedField',
          name: 'node',
          plural: false,
          selections: [
            {
              alias: null,
              args: null,
              kind: 'ScalarField',
              name: '__typename',
              storageKey: null,
            },
            v3 /*:: as any*/,
            v2 /*:: as any*/,
          ],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: '065f881e96c75d312cf093516219224a',
      id: null,
      metadata: {},
      name: 'DeliveryTabJobLogQuery',
      operationKind: 'query',
      text: 'query DeliveryTabJobLogQuery(\n  $id: ID!\n) {\n  node(id: $id) {\n    __typename\n    ... on ForgejoRun {\n      jobs {\n        id\n        logTail(lines: 120)\n      }\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = '7b02af35d5392655e72b3918276709e0';

export default node;
