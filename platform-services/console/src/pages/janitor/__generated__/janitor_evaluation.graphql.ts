/**
 * @generated SignedSource<<f7cf3bdbebd967062c6101f539f3c89f>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type janitor_evaluation$data = {
  readonly elapsedMs: number;
  readonly eventKey: string;
  readonly eventKind: string;
  readonly fluxApp: {
    readonly name: string;
  } | null | undefined;
  readonly matchedRules: ReadonlyArray<{
    readonly actions: ReadonlyArray<{
      readonly action: string;
      readonly ran: boolean;
    }>;
    readonly dryRun: boolean;
    readonly name: string;
  }>;
  readonly pullRequest: {
    readonly number: number;
    readonly repository: {
      readonly fullName: string;
    };
  } | null | undefined;
  readonly repository: {
    readonly fullName: string;
  } | null | undefined;
  readonly timestamp: string;
  readonly " $fragmentType": "janitor_evaluation";
};
export type janitor_evaluation$key = {
  readonly " $data"?: janitor_evaluation$data;
  readonly " $fragmentSpreads": FragmentRefs<"janitor_evaluation">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "concreteType": "ForgejoRepository",
  "kind": "LinkedField",
  "name": "repository",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "fullName",
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "janitor_evaluation",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "timestamp",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "eventKind",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "eventKey",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "elapsedMs",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "JanitorMatchedRule",
      "kind": "LinkedField",
      "name": "matchedRules",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "dryRun",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "JanitorRuleAction",
          "kind": "LinkedField",
          "name": "actions",
          "plural": true,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "action",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "ran",
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "ForgejoPullRequest",
      "kind": "LinkedField",
      "name": "pullRequest",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "number",
          "storageKey": null
        },
        (v1/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxApp",
      "kind": "LinkedField",
      "name": "fluxApp",
      "plural": false,
      "selections": [
        (v0/*:: as any*/)
      ],
      "storageKey": null
    }
  ],
  "type": "JanitorEvaluation",
  "abstractKey": null
};
})();

(node as any).hash = "30a3cfd1392e4abe0a2713a82983545a";

export default node;
