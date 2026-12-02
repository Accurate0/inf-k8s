/**
 * @generated SignedSource<<cd36b0172b4a6d1169caf5d3a4f5dfac>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type NodePage_node$data = {
  readonly capacity: {
    readonly cpu: number | null | undefined;
    readonly cpuAllocatable: number | null | undefined;
    readonly cpuRequested: number;
    readonly memory: number | null | undefined;
    readonly memoryAllocatable: number | null | undefined;
    readonly memoryRequested: number;
    readonly pods: number | null | undefined;
    readonly podsRunning: number;
  };
  readonly conditions: ReadonlyArray<{
    readonly changedAt: string | null | undefined;
    readonly healthy: boolean;
    readonly message: string | null | undefined;
    readonly reason: string | null | undefined;
    readonly status: string;
    readonly type: string;
  }>;
  readonly createdAt: string | null | undefined;
  readonly id: string;
  readonly internalIp: string | null | undefined;
  readonly kernelVersion: string | null | undefined;
  readonly kubeletVersion: string | null | undefined;
  readonly name: string;
  readonly osImage: string | null | undefined;
  readonly pods: ReadonlyArray<{
    readonly fluxApp: {
      readonly name: string;
    } | null | undefined;
    readonly name: string;
    readonly namespace: string;
    readonly phase: string | null | undefined;
    readonly ready: boolean;
    readonly restarts: number;
    readonly startedAt: string | null | undefined;
  }>;
  readonly ready: boolean;
  readonly roles: ReadonlyArray<string>;
  readonly taints: ReadonlyArray<{
    readonly effect: string;
    readonly key: string;
    readonly value: string | null | undefined;
  }>;
  readonly unschedulable: boolean;
  readonly usage: {
    readonly cpu: number | null | undefined;
    readonly disk: number | null | undefined;
    readonly diskTotal: number | null | undefined;
    readonly memory: number | null | undefined;
    readonly memoryTotal: number | null | undefined;
  } | null | undefined;
  readonly " $fragmentType": "NodePage_node";
};
export type NodePage_node$key = {
  readonly " $data"?: NodePage_node$data;
  readonly " $fragmentSpreads": FragmentRefs<"NodePage_node">;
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
  "kind": "ScalarField",
  "name": "ready",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "cpu",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "memory",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "NodePage_node",
  "selections": [
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "id",
      "storageKey": null
    },
    (v0/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "roles",
      "storageKey": null
    },
    (v1/*:: as any*/),
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "unschedulable",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "internalIp",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "kubeletVersion",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "osImage",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "kernelVersion",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "kind": "ScalarField",
      "name": "createdAt",
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesNodeCondition",
      "kind": "LinkedField",
      "name": "conditions",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "type",
          "storageKey": null
        },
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
          "name": "reason",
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
          "name": "healthy",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "changedAt",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesTaint",
      "kind": "LinkedField",
      "name": "taints",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "key",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "value",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "effect",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesNodeCapacity",
      "kind": "LinkedField",
      "name": "capacity",
      "plural": false,
      "selections": [
        (v2/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "cpuAllocatable",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "cpuRequested",
          "storageKey": null
        },
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "memoryAllocatable",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "memoryRequested",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "pods",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "podsRunning",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesNodeUsage",
      "kind": "LinkedField",
      "name": "usage",
      "plural": false,
      "selections": [
        (v2/*:: as any*/),
        (v3/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "memoryTotal",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "disk",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "diskTotal",
          "storageKey": null
        }
      ],
      "storageKey": null
    },
    {
      "alias": null,
      "args": null,
      "concreteType": "KubernetesPod",
      "kind": "LinkedField",
      "name": "pods",
      "plural": true,
      "selections": [
        (v0/*:: as any*/),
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
          "name": "phase",
          "storageKey": null
        },
        (v1/*:: as any*/),
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "restarts",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "startedAt",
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
      "storageKey": null
    }
  ],
  "type": "KubernetesNode",
  "abstractKey": null
};
})();

(node as any).hash = "bada5a5b0f9ef4c2dea75cd513d63d4e";

export default node;
