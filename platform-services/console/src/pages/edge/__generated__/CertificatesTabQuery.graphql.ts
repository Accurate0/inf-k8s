/**
 * @generated SignedSource<<741be80b8f6278867926907b67042dc1>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type CertificatesTabQuery$variables = Record<PropertyKey, never>;
export type CertificatesTabQuery$data = {
  readonly certManagerCertificates: ReadonlyArray<{
    readonly dnsNames: ReadonlyArray<string>;
    readonly issuer: string | null | undefined;
    readonly message: string | null | undefined;
    readonly name: string;
    readonly namespace: string;
    readonly notAfter: string | null | undefined;
    readonly ready: boolean;
    readonly renewalTime: string | null | undefined;
    readonly secretName: string | null | undefined;
  }> | null | undefined;
};
export type CertificatesTabQuery = {
  response: CertificatesTabQuery$data;
  variables: CertificatesTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "alias": null,
    "args": null,
    "concreteType": "CertManagerCertificate",
    "kind": "LinkedField",
    "name": "certManagerCertificates",
    "plural": true,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "name",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "namespace",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "secretName",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "dnsNames",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "issuer",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "ready",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "message",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "notAfter",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "renewalTime",
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [],
    "kind": "Fragment",
    "metadata": null,
    "name": "CertificatesTabQuery",
    "selections": (v0/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [],
    "kind": "Operation",
    "name": "CertificatesTabQuery",
    "selections": (v0/*:: as any*/)
  },
  "params": {
    "cacheID": "ee85e678cb50c1a816d1512a2c609e24",
    "id": null,
    "metadata": {},
    "name": "CertificatesTabQuery",
    "operationKind": "query",
    "text": "query CertificatesTabQuery {\n  certManagerCertificates {\n    name\n    namespace\n    secretName\n    dnsNames\n    issuer\n    ready\n    message\n    notAfter\n    renewalTime\n  }\n}\n"
  }
};
})();

(node as any).hash = "ef4297116a206e6b9efbaee730dd0109";

export default node;
