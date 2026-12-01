/**
 * @generated SignedSource<<0b113c0b2d81e2eb2cf609d308fcadf2>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type AppMeQuery$variables = Record<PropertyKey, never>;
export type AppMeQuery$data = {
  readonly me:
    | {
        readonly scopes: ReadonlyArray<string>;
        readonly username: string | null | undefined;
      }
    | null
    | undefined;
};
export type AppMeQuery = {
  response: AppMeQuery$data;
  variables: AppMeQuery$variables;
};

const node: ConcreteRequest = (function () {
  var v0 = [
    {
      alias: null,
      args: null,
      concreteType: 'Me',
      kind: 'LinkedField',
      name: 'me',
      plural: false,
      selections: [
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'username',
          storageKey: null,
        },
        {
          alias: null,
          args: null,
          kind: 'ScalarField',
          name: 'scopes',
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
      name: 'AppMeQuery',
      selections: v0 /*:: as any*/,
      type: 'Query',
      abstractKey: null,
    },
    kind: 'Request',
    operation: {
      argumentDefinitions: [],
      kind: 'Operation',
      name: 'AppMeQuery',
      selections: v0 /*:: as any*/,
    },
    params: {
      cacheID: '0b011a6d52a87ab132fd2d7ee795c4ff',
      id: null,
      metadata: {},
      name: 'AppMeQuery',
      operationKind: 'query',
      text: 'query AppMeQuery {\n  me {\n    username\n    scopes\n  }\n}\n',
    },
  };
})();

(node as any).hash = 'b9454bcef9746d03d082f3d40d3a6165';

export default node;
