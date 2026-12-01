/**
 * @generated SignedSource<<0f29bb8ed1e3270557ba1fc6cbd6a526>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppsPageQuery$variables = Record<PropertyKey, never>;
export type AppsPageQuery$data = {
  readonly fluxApps:
    | ReadonlyArray<{
        readonly id: string;
        readonly lastDeployedAt: string | null | undefined;
        readonly message: string | null | undefined;
        readonly name: string;
        readonly ready: boolean;
        readonly revision: string | null | undefined;
        readonly source:
          | {
              readonly changedOnMain: boolean | null | undefined;
              readonly path: string;
              readonly routes: ReadonlyArray<{
                readonly hosts: ReadonlyArray<string>;
              }>;
            }
          | null
          | undefined;
        readonly suspended: boolean;
        readonly workloads:
          | ReadonlyArray<{
              readonly desired: number;
              readonly ready: number;
            }>
          | null
          | undefined;
      }>
    | null
    | undefined;
};
export type AppsPageQuery = {
  response: AppsPageQuery$data;
  variables: AppsPageQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'ready',
      storageKey: null,
    },
    v1 = [
      {
        alias: null,
        args: null,
        concreteType: 'FluxApp',
        kind: 'LinkedField',
        name: 'fluxApps',
        plural: true,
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
            name: 'name',
            storageKey: null,
          },
          v0 /*:: as any*/,
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'suspended',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'message',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'revision',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            kind: 'ScalarField',
            name: 'lastDeployedAt',
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            concreteType: 'FluxAppSource',
            kind: 'LinkedField',
            name: 'source',
            plural: false,
            selections: [
              {
                alias: null,
                args: null,
                kind: 'ScalarField',
                name: 'path',
                storageKey: null,
              },
              {
                alias: null,
                args: null,
                kind: 'ScalarField',
                name: 'changedOnMain',
                storageKey: null,
              },
              {
                alias: null,
                args: null,
                concreteType: 'FluxAppRoute',
                kind: 'LinkedField',
                name: 'routes',
                plural: true,
                selections: [
                  {
                    alias: null,
                    args: null,
                    kind: 'ScalarField',
                    name: 'hosts',
                    storageKey: null,
                  },
                ],
                storageKey: null,
              },
            ],
            storageKey: null,
          },
          {
            alias: null,
            args: null,
            concreteType: 'KubernetesWorkload',
            kind: 'LinkedField',
            name: 'workloads',
            plural: true,
            selections: [
              v0 /*:: as any*/,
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
        ],
        storageKey: null,
      },
    ];
  return {
    fragment: {
      argumentDefinitions: [],
      kind: 'Fragment',
      metadata: null,
      name: 'AppsPageQuery',
      selections: v1 /*:: as any*/,
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [],
      kind: 'Operation',
      name: 'AppsPageQuery',
      selections: v1 /*:: as any*/,
    },
    params: {
      cacheID: 'be5f26b91edeec3b9e255d9727a071d0',
      id: null,
      metadata: {},
      name: 'AppsPageQuery',
      operationKind: 'query',
      text: 'query AppsPageQuery {\n  fluxApps {\n    id\n    name\n    ready\n    suspended\n    message\n    revision\n    lastDeployedAt\n    source {\n      path\n      changedOnMain\n      routes {\n        hosts\n      }\n    }\n    workloads {\n      ready\n      desired\n    }\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'ef60bb38681ea50397c9dc76e5d95237';

export default node;
