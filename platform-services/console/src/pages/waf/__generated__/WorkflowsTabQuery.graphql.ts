/**
 * @generated SignedSource<<977a6986a109da23f816c1522ed7c4c8>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type WorkflowsTabQuery$variables = {
  workflow?: string | null | undefined;
};
export type WorkflowsTabQuery$data = {
  readonly wafWorkflows: {
    readonly cooldown: string;
    readonly decisions: ReadonlyArray<{
      readonly at: string;
      readonly cidr: string;
      readonly detections: number;
      readonly mode: string;
      readonly outcome: string;
      readonly workflow: string;
    }>;
    readonly workflows: ReadonlyArray<{
      readonly duration: string;
      readonly enabled: string;
      readonly gateway: string;
      readonly id: string;
      readonly name: string;
      readonly reason: string;
      readonly scorecard: {
        readonly agreement: number;
        readonly cidrs: number;
        readonly decisions: number;
        readonly unblocked: number;
      } | null | undefined;
      readonly signals: ReadonlyArray<string>;
      readonly tier: string;
      readonly window: string;
    }>;
  } | null | undefined;
};
export type WorkflowsTabQuery = {
  response: WorkflowsTabQuery$data;
  variables: WorkflowsTabQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "workflow"
  }
],
v1 = [
  {
    "alias": null,
    "args": [
      {
        "kind": "Variable",
        "name": "workflow",
        "variableName": "workflow"
      }
    ],
    "concreteType": "WafWorkflows",
    "kind": "LinkedField",
    "name": "wafWorkflows",
    "plural": false,
    "selections": [
      {
        "alias": null,
        "args": null,
        "kind": "ScalarField",
        "name": "cooldown",
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafWorkflow",
        "kind": "LinkedField",
        "name": "workflows",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "id",
            "storageKey": null
          },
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
            "name": "enabled",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "tier",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "window",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "duration",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "gateway",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "reason",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "signals",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "concreteType": "WafScorecard",
            "kind": "LinkedField",
            "name": "scorecard",
            "plural": false,
            "selections": [
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "decisions",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "cidrs",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "agreement",
                "storageKey": null
              },
              {
                "alias": null,
                "args": null,
                "kind": "ScalarField",
                "name": "unblocked",
                "storageKey": null
              }
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      },
      {
        "alias": null,
        "args": null,
        "concreteType": "WafDecision",
        "kind": "LinkedField",
        "name": "decisions",
        "plural": true,
        "selections": [
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "at",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "workflow",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "cidr",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "detections",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "mode",
            "storageKey": null
          },
          {
            "alias": null,
            "args": null,
            "kind": "ScalarField",
            "name": "outcome",
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ],
    "storageKey": null
  }
];
return {
  "fragment": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "WorkflowsTabQuery",
    "selections": (v1/*:: as any*/),
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*:: as any*/),
    "kind": "Operation",
    "name": "WorkflowsTabQuery",
    "selections": (v1/*:: as any*/)
  },
  "params": {
    "cacheID": "d7d0df4ae009f42ed792f3433bc8cc0c",
    "id": null,
    "metadata": {},
    "name": "WorkflowsTabQuery",
    "operationKind": "query",
    "text": "query WorkflowsTabQuery(\n  $workflow: String\n) {\n  wafWorkflows(workflow: $workflow) {\n    cooldown\n    workflows {\n      id\n      name\n      enabled\n      tier\n      window\n      duration\n      gateway\n      reason\n      signals\n      scorecard {\n        decisions\n        cidrs\n        agreement\n        unblocked\n      }\n    }\n    decisions {\n      at\n      workflow\n      cidr\n      detections\n      mode\n      outcome\n    }\n  }\n}\n"
  }
};
})();

(node as any).hash = "c5d6dcb42c31b6e1f4449cad08c8d265";

export default node;
