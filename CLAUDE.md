# CLAUDE.md

## Track work on the task board

All agent work is tracked on the task board through the graph MCP tools (`mcp__graph__tasks_*`), board `k8s` (refs like `k8s-42`, repo `anurag/k8s`). The board is the record of all agent work and future work, not the conversation. This applies every session, to every task, including small ones.

- Before starting, run `tasks_search` on the topic to find earlier tasks, fixes and pages, and check `tasks_list` for an existing task covering the work; otherwise create one with `tasks_create`. Always set `agent` (e.g. `claude-code`) on create, move and comment.
- Durable how-tos, runbooks and decisions are pages in space `k8s` (`pages_*` tools, console /pages), with statuses ACTIVE, OUTDATED or OBSOLETE; edit the existing page with `pages_update` (pass its `version` as `base_version`) rather than creating a duplicate, and link it to the tasks it came from with `pages_link` and to related pages with `pages_relate` (task refs and page links in a body are linked on save; never write a related-pages list into the text).
- Every Flux app, shared crate/package/chart and piece of infra has one page under its category (Platform services, Projects, Self-hosted, System components, Tooling & libraries, Charts, Infrastructure), named like `k8s/garage`; old refs like k8s-242 still resolve through `pages_get`. Read it before working on that component, and update it in the same session when a change alters what it says; mark a page you can't fix right away OUTDATED with `pages_status`, and a retired component's page OBSOLETE.
- Assign every task you work on to yourself: `assignees: [{kind: AGENT, name: claude-code}]` on create, or `tasks_assign` for an existing task, before moving it to IN_PROGRESS.
- Move it as work progresses: IN_PROGRESS when starting, REVIEW when it waits on the user (plan/apply, push approval, live-host ops), DONE only once the change is live in the cluster (the new image rolled out and the page or API serving it), never just on push; pushed but still deploying stays in REVIEW. CANCELLED if dropped.
- Record commits and PRs with `tasks_link`, and notable findings with `tasks_comment`.
- Any further recommendation, follow-up or deferred item goes on the board as its own task (TODO, or BACKLOG if speculative), linked or parented to the originating task, with `blockedBy` for dependencies and `tasks_relate` for duplicates, causes and related work — not only in chat.
