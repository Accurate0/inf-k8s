locals {
  tasks_app_repos = toset([
    "anurag.sh",
    "bom",
    "home-gateway",
    "maccas-api",
    "ozb",
    "spotify",
    "tldr-bot",
  ])
  tasks_push_repos = setunion(["k8s"], local.tasks_app_repos)
}

data "forgejo_repository" "tasks-push" {
  for_each = local.tasks_push_repos
  owner    = "anurag"
  name     = each.value
}

resource "random_password" "tasks-hook" {
  for_each = toset(["alertmanager", "bridge", "forgejo"])
  length   = 48
  special  = false
}

resource "vault_kv_secret_v2" "tasks-hooks" {
  mount = vault_mount.kv.path
  name  = "tasks/hooks"
  data_json = jsonencode({
    ALERTMANAGER_HOOK_TOKEN = random_password.tasks-hook["alertmanager"].result
    BRIDGE_HOOK_TOKEN       = random_password.tasks-hook["bridge"].result
    FORGEJO_WEBHOOK_SECRET  = random_password.tasks-hook["forgejo"].result
  })
}

resource "vault_kv_secret_v2" "bridge-tasks-hook" {
  mount = vault_mount.kv.path
  name  = "graph/tasks-hook"
  data_json = jsonencode({
    TASKS_HOOK_TOKEN = random_password.tasks-hook["bridge"].result
  })
}

resource "vault_kv_secret_v2" "alertmanager-tasks-hook" {
  mount = vault_mount.kv.path
  name  = "monitoring/tasks-hook"
  data_json = jsonencode({
    token = random_password.tasks-hook["alertmanager"].result
  })
}

resource "forgejo_repository_webhook" "tasks-push" {
  for_each      = local.tasks_push_repos
  repository_id = data.forgejo_repository.tasks-push[each.key].id
  type          = "forgejo"
  active        = true
  events = contains(local.tasks_app_repos, each.key) ? ["push"] : [
    "push",
    "pull_request",
    "pull_request_assign",
    "pull_request_comment",
    "pull_request_label",
    "pull_request_milestone",
    "pull_request_review_approved",
    "pull_request_review_comment",
    "pull_request_review_rejected",
    "pull_request_review_request",
    "pull_request_sync",
  ]
  branch_filter = "main"
  config = {
    content_type = "json"
    url          = "http://api.tasks.svc.cluster.local/v1/hooks/forgejo"
    secret       = random_password.tasks-hook["forgejo"].result
  }
}
