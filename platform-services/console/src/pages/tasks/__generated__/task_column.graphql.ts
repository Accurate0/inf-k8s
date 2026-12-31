/**
 * @generated SignedSource<<2eebcc46eef7fd0b83671dbd0dccbb2c>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksStatus = "ACTIVE" | "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "OBSOLETE" | "OUTDATED" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "REFERENCE" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type task_column$data = {
  readonly edges: ReadonlyArray<{
    readonly node: {
      readonly assignees: ReadonlyArray<{
        readonly kind: TasksAssigneeKind;
        readonly name: string;
      }>;
      readonly blocked: boolean;
      readonly dueDate: string | null | undefined;
      readonly estimate: number | null | undefined;
      readonly id: string;
      readonly labels: ReadonlyArray<string>;
      readonly parent: {
        readonly ref: string;
        readonly title: string;
        readonly type: TasksType;
      } | null | undefined;
      readonly priority: TasksPriority;
      readonly rank: string;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
      readonly type: TasksType;
      readonly updatedAt: string;
      readonly " $fragmentSpreads": FragmentRefs<"task_card">;
    };
  }>;
  readonly totalCount: number;
  readonly " $fragmentType": "task_column";
};
export type task_column$key = {
  readonly " $data"?: task_column$data;
  readonly " $fragmentSpreads": FragmentRefs<"task_column">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "task_column",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "totalCount",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksTaskEdge",
      "kind": "LinkedField",
      "name": "edges",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "concreteType": "TasksTask",
          "kind": "LinkedField",
          "name": "node",
          "plural": false,
          "selections": [
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "id",
              "storageKey": null
            },
            (v0/*:: as any*/),
            (v1/*:: as any*/),
            (v2/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "status",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "priority",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "labels",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "rank",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "estimate",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "dueDate",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "updatedAt",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "blocked",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "TasksTask",
              "kind": "LinkedField",
              "name": "parent",
              "plural": false,
              "selections": [
                (v0/*:: as any*/),
                (v2/*:: as any*/),
                (v1/*:: as any*/)
              ],
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "TasksAssignee",
              "kind": "LinkedField",
              "name": "assignees",
              "plural": true,
              "selections": [
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "kind",
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "name",
                  "storageKey": null
                }
              ],
              "storageKey": null
            },
            {
              "args": null,
              "kind": "FragmentSpread",
              "name": "task_card"
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "TasksTaskConnection",
  "abstractKey": null
};
})();

(node as any).hash = "2b440a40b151d728479d5b9ff9bf2b65";

export default node;
