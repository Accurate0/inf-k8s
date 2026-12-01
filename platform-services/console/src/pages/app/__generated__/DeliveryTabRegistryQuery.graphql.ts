/**
 * @generated SignedSource<<14e53b015e3fcc2285c08af3a097c495>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type DeliveryTabRegistryQuery$variables = {
  name: string;
};
export type DeliveryTabRegistryQuery$data = {
  readonly fluxApp:
    | {
        readonly images: ReadonlyArray<{
          readonly repository: string;
          readonly runningImages:
            | ReadonlyArray<{
                readonly attested: boolean;
                readonly digest: string;
                readonly id: string;
                readonly signedAt: string;
                readonly signedBy: string;
                readonly source:
                  | {
                      readonly commit:
                        | {
                            readonly url: string;
                          }
                        | null
                        | undefined;
                      readonly run:
                        | {
                            readonly number: number;
                            readonly url: string;
                          }
                        | null
                        | undefined;
                      readonly sha: string | null | undefined;
                    }
                  | null
                  | undefined;
              }>
            | null
            | undefined;
        }>;
      }
    | null
    | undefined;
};
export type DeliveryTabRegistryQuery = {
  response: DeliveryTabRegistryQuery$data;
  variables: DeliveryTabRegistryQuery$variables;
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
      kind: 'ScalarField',
      name: 'repository',
      storageKey: null,
    },
    v3 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'id',
      storageKey: null,
    },
    v4 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'digest',
      storageKey: null,
    },
    v5 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'signedBy',
      storageKey: null,
    },
    v6 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'signedAt',
      storageKey: null,
    },
    v7 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'attested',
      storageKey: null,
    },
    v8 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'sha',
      storageKey: null,
    },
    v9 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'url',
      storageKey: null,
    },
    v10 = {
      alias: null,
      args: null,
      kind: 'ScalarField',
      name: 'number',
      storageKey: null,
    };
  return {
    fragment: {
      argumentDefinitions: v0 /*:: as any*/,
      kind: 'Fragment',
      metadata: null,
      name: 'DeliveryTabRegistryQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [
            {
              alias: null,
              args: null,
              concreteType: 'FluxImage',
              kind: 'LinkedField',
              name: 'images',
              plural: true,
              selections: [
                v2 /*:: as any*/,
                {
                  alias: null,
                  args: null,
                  concreteType: 'RegistryImage',
                  kind: 'LinkedField',
                  name: 'runningImages',
                  plural: true,
                  selections: [
                    v3 /*:: as any*/,
                    v4 /*:: as any*/,
                    v5 /*:: as any*/,
                    v6 /*:: as any*/,
                    v7 /*:: as any*/,
                    {
                      alias: null,
                      args: null,
                      concreteType: 'RegistrySource',
                      kind: 'LinkedField',
                      name: 'source',
                      plural: false,
                      selections: [
                        v8 /*:: as any*/,
                        {
                          alias: null,
                          args: null,
                          concreteType: 'ForgejoCommit',
                          kind: 'LinkedField',
                          name: 'commit',
                          plural: false,
                          selections: [v9 /*:: as any*/],
                          storageKey: null,
                        },
                        {
                          alias: null,
                          args: null,
                          concreteType: 'ForgejoRun',
                          kind: 'LinkedField',
                          name: 'run',
                          plural: false,
                          selections: [v10 /*:: as any*/, v9 /*:: as any*/],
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
            },
          ],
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
      name: 'DeliveryTabRegistryQuery',
      selections: [
        {
          alias: null,
          args: v1 /*:: as any*/,
          concreteType: 'FluxApp',
          kind: 'LinkedField',
          name: 'fluxApp',
          plural: false,
          selections: [
            {
              alias: null,
              args: null,
              concreteType: 'FluxImage',
              kind: 'LinkedField',
              name: 'images',
              plural: true,
              selections: [
                v2 /*:: as any*/,
                {
                  alias: null,
                  args: null,
                  concreteType: 'RegistryImage',
                  kind: 'LinkedField',
                  name: 'runningImages',
                  plural: true,
                  selections: [
                    v3 /*:: as any*/,
                    v4 /*:: as any*/,
                    v5 /*:: as any*/,
                    v6 /*:: as any*/,
                    v7 /*:: as any*/,
                    {
                      alias: null,
                      args: null,
                      concreteType: 'RegistrySource',
                      kind: 'LinkedField',
                      name: 'source',
                      plural: false,
                      selections: [
                        v8 /*:: as any*/,
                        {
                          alias: null,
                          args: null,
                          concreteType: 'ForgejoCommit',
                          kind: 'LinkedField',
                          name: 'commit',
                          plural: false,
                          selections: [v9 /*:: as any*/, v3 /*:: as any*/],
                          storageKey: null,
                        },
                        {
                          alias: null,
                          args: null,
                          concreteType: 'ForgejoRun',
                          kind: 'LinkedField',
                          name: 'run',
                          plural: false,
                          selections: [v10 /*:: as any*/, v9 /*:: as any*/, v3 /*:: as any*/],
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
            },
            v3 /*:: as any*/,
          ],
          storageKey: null,
        },
      ],
    },
    params: {
      cacheID: 'b071a97b630e7d4bdfb0f4115f84a42f',
      id: null,
      metadata: {},
      name: 'DeliveryTabRegistryQuery',
      operationKind: 'query',
      text: 'query DeliveryTabRegistryQuery(\n  $name: String!\n) {\n  fluxApp(name: $name) {\n    images {\n      repository\n      runningImages {\n        id\n        digest\n        signedBy\n        signedAt\n        attested\n        source {\n          sha\n          commit {\n            url\n            id\n          }\n          run {\n            number\n            url\n            id\n          }\n        }\n      }\n    }\n    id\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'c207fcd278dc1b2e9082e64b147a1027';

export default node;
