/**
 * @generated SignedSource<<765fd4f7e17df7d79e3a4ae75ef25d0b>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type TasksAssigneeKind = "AGENT" | "AUTOMATION" | "USER" | "%future added value";
export type TasksEventKind = "ASSIGNED" | "CREATED" | "EDITED" | "LINK" | "PARENT" | "RELATION" | "STATUS" | "UNASSIGNED" | "%future added value";
export type TasksLinkKind = "BRANCH" | "COMMIT" | "PR" | "REPO" | "RUN" | "URL" | "%future added value";
export type TasksLinkRole = "CAUSE" | "WORK" | "%future added value";
export type TasksPageStatus = "ACTIVE" | "OBSOLETE" | "OUTDATED" | "%future added value";
export type TasksPriority = "CRITICAL" | "HIGH" | "LOW" | "MEDIUM" | "%future added value";
export type TasksRelationDirection = "INWARD" | "OUTWARD" | "%future added value";
export type TasksRelationKind = "BLOCKS" | "CAUSED_BY" | "CLONES" | "DUPLICATES" | "RELATES" | "%future added value";
export type TasksStatus = "BACKLOG" | "CANCELLED" | "DONE" | "IN_PROGRESS" | "REVIEW" | "TODO" | "%future added value";
export type TasksType = "BUG" | "EPIC" | "STORY" | "TASK" | "UPGRADE" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type TaskPage_detail$data = {
  readonly applications: ReadonlyArray<{
    readonly deleted: boolean;
    readonly name: string;
  }>;
  readonly assignees: ReadonlyArray<{
    readonly assignedAt: string;
    readonly assignedBy: string;
    readonly kind: TasksAssigneeKind;
    readonly name: string;
  }>;
  readonly blocked: boolean;
  readonly board: {
    readonly key: string;
    readonly name: string;
  };
  readonly body: string;
  readonly children: ReadonlyArray<{
    readonly assignees: ReadonlyArray<{
      readonly kind: TasksAssigneeKind;
      readonly name: string;
    }>;
    readonly estimate: number | null | undefined;
    readonly id: string;
    readonly priority: TasksPriority;
    readonly ref: string;
    readonly status: TasksStatus;
    readonly title: string;
    readonly type: TasksType;
  }>;
  readonly comments: ReadonlyArray<{
    readonly agent: string | null | undefined;
    readonly author: string;
    readonly body: string;
    readonly createdAt: string;
    readonly editable: boolean;
    readonly id: string;
    readonly updatedAt: string;
  }>;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly dueDate: string | null | undefined;
  readonly estimate: number | null | undefined;
  readonly events: ReadonlyArray<{
    readonly actor: string;
    readonly createdAt: string;
    readonly detail: unknown;
    readonly id: string;
    readonly kind: TasksEventKind;
  }>;
  readonly id: string;
  readonly labels: ReadonlyArray<string>;
  readonly links: ReadonlyArray<{
    readonly id: string;
    readonly kind: TasksLinkKind;
    readonly ref: string;
    readonly role: TasksLinkRole;
    readonly title: string | null | undefined;
    readonly url: string | null | undefined;
  }>;
  readonly pages: ReadonlyArray<{
    readonly id: string;
    readonly path: string;
    readonly status: TasksPageStatus;
    readonly title: string;
  }>;
  readonly parent: {
    readonly ref: string;
    readonly status: TasksStatus;
    readonly title: string;
    readonly type: TasksType;
  } | null | undefined;
  readonly priority: TasksPriority;
  readonly ref: string;
  readonly relations: ReadonlyArray<{
    readonly direction: TasksRelationDirection;
    readonly kind: TasksRelationKind;
    readonly label: string;
    readonly task: {
      readonly id: string;
      readonly ref: string;
      readonly status: TasksStatus;
      readonly title: string;
    };
  }>;
  readonly releases: ReadonlyArray<{
    readonly createdAt: string;
    readonly id: string;
    readonly name: string;
  }>;
  readonly status: TasksStatus;
  readonly title: string;
  readonly type: TasksType;
  readonly updatedAt: string;
  readonly workflowRuns: ReadonlyArray<{
    readonly id: string;
    readonly number: number;
    readonly sha: string;
    readonly startedAt: string | null | undefined;
    readonly status: string;
    readonly title: string;
    readonly url: string;
    readonly workflow: string;
  }> | null | undefined;
  readonly " $fragmentType": "TaskPage_detail";
};
export type TaskPage_detail$key = {
  readonly " $data"?: TaskPage_detail$data;
  readonly " $fragmentSpreads": FragmentRefs<"TaskPage_detail">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "ref",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "body",
  "storageKey": null
},
v6 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "priority",
  "storageKey": null
},
v7 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v8 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "estimate",
  "storageKey": null
},
v9 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "createdAt",
  "storageKey": null
},
v10 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "updatedAt",
  "storageKey": null
},
v11 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "kind",
  "storageKey": null
},
v12 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "TaskPage_detail",
  "selections": [
    (v0/*:: as any*/),
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksPage",
      "kind": "LinkedField",
      "name": "pages",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "path",
          "storageKey": null
        },
        (v2/*:: as any*/),
        (v3/*:: as any*/)
      ],
      "storageKey": null
    },
    (v4/*:: as any*/),
    (v2/*:: as any*/),
    (v5/*:: as any*/),
    (v3/*:: as any*/),
    (v6/*:: as any*/),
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
      "concreteType": "TasksApplication",
      "kind": "LinkedField",
      "name": "applications",
      "plural": true,
      "selections": [
        (v7/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "deleted",
          "storageKey": null
        }
      ],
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
      "kind": "ScalarField",
      "name": "dueDate",
      "storageKey": null
    },
    (v8/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "createdBy",
      "storageKey": null
    },
    (v9/*:: as any*/),
    (v10/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksBoard",
      "kind": "LinkedField",
      "name": "board",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "key",
          "storageKey": null
        },
        (v7/*:: as any*/)
      ],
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
        (v1/*:: as any*/),
        (v2/*:: as any*/),
        (v4/*:: as any*/),
        (v3/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksTask",
      "kind": "LinkedField",
      "name": "children",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        (v1/*:: as any*/),
        (v4/*:: as any*/),
        (v2/*:: as any*/),
        (v3/*:: as any*/),
        (v6/*:: as any*/),
        (v8/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "concreteType": "TasksAssignee",
          "kind": "LinkedField",
          "name": "assignees",
          "plural": true,
          "selections": [
            (v11/*:: as any*/),
            (v7/*:: as any*/)
          ],
          "storageKey": null
        }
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
        (v11/*:: as any*/),
        (v7/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "assignedBy",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "assignedAt",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksRelation",
      "kind": "LinkedField",
      "name": "relations",
      "plural": true,
      "selections": [
        (v11/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "direction",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "label",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "TasksTask",
          "kind": "LinkedField",
          "name": "task",
          "plural": false,
          "selections": [
            (v0/*:: as any*/),
            (v1/*:: as any*/),
            (v2/*:: as any*/),
            (v3/*:: as any*/)
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksLink",
      "kind": "LinkedField",
      "name": "links",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        (v11/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "role",
          "storageKey": null
        },
        (v1/*:: as any*/),
        (v12/*:: as any*/),
        (v2/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "ForgejoWorkflowRun",
      "kind": "LinkedField",
      "name": "workflowRuns",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "number",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "workflow",
          "storageKey": null
        },
        (v2/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "sha",
          "storageKey": null
        },
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "startedAt",
          "storageKey": null
        },
        (v12/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksComment",
      "kind": "LinkedField",
      "name": "comments",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "author",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "agent",
          "storageKey": null
        },
        (v5/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "editable",
          "storageKey": null
        },
        (v9/*:: as any*/),
        (v10/*:: as any*/)
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": [
        {
          "kind": "Literal",
          "name": "first",
          "value": 100
        }
      ],
      "concreteType": "TasksEvent",
      "kind": "LinkedField",
      "name": "events",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        (v11/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "actor",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "detail",
          "storageKey": null
        },
        (v9/*:: as any*/)
      ],
      "storageKey": "events(first:100)"
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "TasksRelease",
      "kind": "LinkedField",
      "name": "releases",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
        (v7/*:: as any*/),
        (v9/*:: as any*/)
      ],
      "storageKey": null
    }
  ],
  "type": "TasksTask",
  "abstractKey": null
};
})();

(node as any).hash = "213d60e5cf26df278b6ec9a3c736736c";

export default node;
