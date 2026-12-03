/**
 * @generated SignedSource<<08f3fefb25e1be3d6cd9514353b74db3>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type JanitorWebhookSource = "FLUX" | "FORGEJO" | "GITHUB" | "%future added value";
export type ToolsTabReplayMutation$variables = {
  event?: string | null | undefined;
  payload: string;
  source: JanitorWebhookSource;
};
export type ToolsTabReplayMutation$data = {
  readonly janitorReplayWebhook: number;
};
export type ToolsTabReplayMutation = {
  response: ToolsTabReplayMutation$data;
  variables: ToolsTabReplayMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "event"
},
v1 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "payload"
},
v2 = {
  "defaultValue": null,
  "kind": "LocalArgument",
  "name": "source"
},
v3 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "event",
        "variableName": "event"
      },
      {
        "kind": "Variable",
        "name": "payload",
        "variableName": "payload"
      },
      {
        "kind": "Variable",
        "name": "source",
        "variableName": "source"
      }
    ],
    "kind": "ScalarField",
    "name": "janitorReplayWebhook",
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": [
      (v0/*:: as any*/),
      (v1/*:: as any*/),
      (v2/*:: as any*/)
    ],
    "kind": "Fragment",
    "metadata": null,
    "name": "ToolsTabReplayMutation",
    "selections": (v3/*:: as any*/),
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": [
      (v2/*:: as any*/),
      (v0/*:: as any*/),
      (v1/*:: as any*/)
    ],
    "kind": "Operation",
    "name": "ToolsTabReplayMutation",
    "selections": (v3/*:: as any*/)
  },
  "params": {
    "cacheID": "79e57be6b50f8a4695bf3a91a3f9a03d",
    "id": null,
    "metadata": {},
    "name": "ToolsTabReplayMutation",
    "operationKind": "mutation",
    "text": "mutation ToolsTabReplayMutation(\n  $source: JanitorWebhookSource!\n  $event: String\n  $payload: String!\n) {\n  janitorReplayWebhook(source: $source, event: $event, payload: $payload)\n}\n"
  }
};
})();

(node as any).hash = "92e3621c287d9fbe098b46b34e415b92";

export default node;
