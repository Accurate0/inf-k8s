/**
 * @generated SignedSource<<6da0f1d13ca7b4f91b60b5e04d0f3321>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type HistoryTabQuery$variables = {
  name: string;
};
export type HistoryTabQuery$data = {
  readonly fluxApp:
    | {
        readonly janitorEvaluations: ReadonlyArray<{
          readonly elapsedMs: number;
          readonly eventKey: string;
          readonly eventKind: string;
          readonly matchedRules: ReadonlyArray<{
            readonly dryRun: boolean;
            readonly name: string;
          }>;
          readonly timestamp: string;
        }>;
      }
    | null
    | undefined;
};
export type HistoryTabQuery = {
  response: HistoryTabQuery$data;
  variables: HistoryTabQuery$variables;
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
        kind: 'Variable',
        name: 'name',
        variableName: 'name',
      },
    ],
    v2 = {
      alias: null,
      args: null,
      concreteType: 'JanitorEvaluation',
      kind: 'LinkedField',
      name: 'janitorEvaluations',
      plural: true,
      selections: [
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'timestamp',
          storageKey: null,
        },
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'eventKind',
          storageKey: null,
        },
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'eventKey',
          storageKey: null,
        },
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'elapsedMs',
          storageKey: null,
        },
        {
          alias: null,
          args: null,
          concreteType: 'JanitorMatchedRule',
          kind: 'LinkedField',
          name: 'matchedRules',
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
              args: null,
              kind: 'ScalarField',
              name: 'dryRun',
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
      name: 'HistoryTabQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [v2 /*:: as any*/],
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
      name: 'HistoryTabQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [
            v2 /*:: as any*/,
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
      cacheID: '2e06540073664fc598fbcfe59173232b',
      id: null,
      metadata: {},
      name: 'HistoryTabQuery',
      operationKind: 'query',
      text: 'query HistoryTabQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    janitorEvaluations {\n      timestamp\n      eventKind\n      eventKey\n      elapsedMs\n      matchedRules {\n        name\n        dryRun\n      }\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = '7357681c0ad466be97b920f8ddca6c19';

export default node;
