/**
 * @generated SignedSource<<164e42ff983d81b2b447684ba86211bf>>
 * @lightSyntaxTransform
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ReaderFragment } from 'relay-runtime';
export type FluxDeliveryStage = "BUILDING" | "BUILD_FAILED" | "COMMITTED" | "DEGRADED" | "LIVE" | "ROLLING_OUT" | "SCAN_PENDING" | "SELECTED" | "%future added value";
import { FragmentRefs } from "relay-runtime";
export type AppPage_delivery$data = {
  readonly images: ReadonlyArray<{
    readonly blocker: string | null | undefined;
    readonly commit: {
      readonly author: string | null | undefined;
      readonly committedAt: string | null | undefined;
      readonly sha: string;
      readonly title: string | null | undefined;
      readonly url: string;
    } | null | undefined;
    readonly desiredTag: string | null | undefined;
    readonly lastScanAt: string | null | undefined;
    readonly latestBuild: {
      readonly id: string;
      readonly jobs: ReadonlyArray<{
        readonly id: string;
        readonly name: string;
        readonly status: string;
        readonly url: string;
      }> | null | undefined;
      readonly number: number;
      readonly sha: string;
      readonly startedAt: string | null | undefined;
      readonly status: string;
      readonly stoppedAt: string | null | undefined;
      readonly title: string;
      readonly url: string;
      readonly workflow: string;
    } | null | undefined;
    readonly repository: string;
    readonly runningImages: ReadonlyArray<{
      readonly attested: boolean;
      readonly digest: string;
      readonly id: string;
      readonly signedAt: string;
      readonly signedBy: string;
      readonly source: {
        readonly commit: {
          readonly url: string;
        } | null | undefined;
        readonly sha: string | null | undefined;
        readonly workflowRun: {
          readonly number: number;
          readonly url: string;
        } | null | undefined;
      } | null | undefined;
    }> | null | undefined;
    readonly runningTags: ReadonlyArray<string> | null | undefined;
    readonly selectedTag: string | null | undefined;
    readonly stage: FluxDeliveryStage | null | undefined;
  }>;
  readonly source: {
    readonly changedOnMain: boolean | null | undefined;
  } | null | undefined;
  readonly " $fragmentType": "AppPage_delivery";
};
export type AppPage_delivery$key = {
  readonly " $data"?: AppPage_delivery$data;
  readonly " $fragmentSpreads": FragmentRefs<"AppPage_delivery">;
};

const node: ReaderFragment = (function(){
var v0 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "sha",
  "storageKey": null
},
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "title",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "url",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "number",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "status",
  "storageKey": null
};
return {
  "argumentDefinitions": [],
  "kind": "Fragment",
  "metadata": null,
  "name": "AppPage_delivery",
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "FluxImage",
      "kind": "LinkedField",
      "name": "images",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "repository",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "desiredTag",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "selectedTag",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "lastScanAt",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "runningTags",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "stage",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "blocker",
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "ForgejoCommit",
          "kind": "LinkedField",
          "name": "commit",
          "plural": false,
          "selections": [
            (v0/*:: as any*/),
            (v1/*:: as any*/),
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
              "name": "committedAt",
              "storageKey": null
            },
            (v2/*:: as any*/)
          ],
          "storageKey": null
        },
        {
          "alias": null,
          "args": null,
          "concreteType": "RegistryImage",
          "kind": "LinkedField",
          "name": "runningImages",
          "plural": true,
          "selections": [
            (v3/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "digest",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "signedBy",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "signedAt",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "attested",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "concreteType": "RegistrySource",
              "kind": "LinkedField",
              "name": "source",
              "plural": false,
              "selections": [
                (v0/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "ForgejoCommit",
                  "kind": "LinkedField",
                  "name": "commit",
                  "plural": false,
                  "selections": [
                    (v2/*:: as any*/)
                  ],
                  "storageKey": null
                },
                {
                  "alias": null,
                  "args": null,
                  "concreteType": "ForgejoWorkflowRun",
                  "kind": "LinkedField",
                  "name": "workflowRun",
                  "plural": false,
                  "selections": [
                    (v4/*:: as any*/),
                    (v2/*:: as any*/)
                  ],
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
          "concreteType": "ForgejoWorkflowRun",
          "kind": "LinkedField",
          "name": "latestBuild",
          "plural": false,
          "selections": [
            (v3/*:: as any*/),
            (v4/*:: as any*/),
            (v0/*:: as any*/),
            (v5/*:: as any*/),
            (v1/*:: as any*/),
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
              "name": "startedAt",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "stoppedAt",
              "storageKey": null
            },
            (v2/*:: as any*/),
            {
              "alias": null,
              "args": null,
              "concreteType": "ForgejoWorkflowJob",
              "kind": "LinkedField",
              "name": "jobs",
              "plural": true,
              "selections": [
                (v3/*:: as any*/),
                {
                  "alias": null,
                  "args": null,
                  "kind": "ScalarField",
                  "name": "name",
                  "storageKey": null
                },
                (v5/*:: as any*/),
                (v2/*:: as any*/)
              ],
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
      "concreteType": "FluxAppSource",
      "kind": "LinkedField",
      "name": "source",
      "plural": false,
      "selections": [
        {
          "alias": null,
          "args": null,
          "kind": "ScalarField",
          "name": "changedOnMain",
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "type": "FluxApp",
  "abstractKey": null
};
})();

(node as any).hash = "6a51a0be70ebfed66859f73608b9ab4e";

export default node;
