# CLAUDE.md

## Track work on the task board

All agent work is tracked on the task board through the graph MCP tools (`mcp__graph__tasks_*`), board `k8s` (refs like `k8s-42`, repo `anurag/k8s`). The board is the record of all agent work and future work, not the conversation. This applies every session, to every task, including small ones.

- Before starting, check `tasks_list` for an existing task covering the work; otherwise create one with `tasks_create`. Always set `agent` (e.g. `claude-code`) on create, move and comment.
- Assign every task you work on to yourself: `assignees: [{kind: AGENT, name: claude-code}]` on create, or `tasks_assign` for an existing task, before moving it to IN_PROGRESS.
- Move it as work progresses: IN_PROGRESS when starting, REVIEW when it waits on the user (plan/apply, push approval, live-host ops), DONE only once the change is live in the cluster (the new image rolled out and the page or API serving it), never just on push; pushed but still deploying stays in REVIEW. CANCELLED if dropped.
- Record commits and PRs with `tasks_link`, and notable findings with `tasks_comment`.
- Any further recommendation, follow-up or deferred item goes on the board as its own task (TODO, or BACKLOG if speculative), linked or parented to the originating task, with `blockedBy` for dependencies — not only in chat.
