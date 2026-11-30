locals {
  repos = toset([
    "replybot",
    "tldr-bot",
    "ozb",
    "maccas-api",
    "anurag.sh",
    "bom",
    "inf-k8s",
    "solar-panels",
    "spotify",
  ])

  janitor_bot_webhook_repos = toset([
    "tldr-bot",
    "ozb",
    "maccas-api",
    "anurag.sh",
    "bom",
    "inf-k8s",
    "solar-panels",
    "home-gateway",
    "spotify",
  ])
}

data "onepassword_item" "forgejo-ci-image-updater" {
  vault = data.onepassword_vault.cluster.uuid
  title = "forgejo-ci-image-updater"
}

data "onepassword_item" "forgejo-renovate-token" {
  vault = data.onepassword_vault.cluster.uuid
  title = "forgejo-renovate-token"
}

data "onepassword_item" "janitor-bot-github-webhook-secret" {
  vault = data.onepassword_vault.cluster.uuid
  title = "janitor-bot-github-webhook-secret"
}

resource "github_repository_webhook" "janitor-bot" {
  for_each   = local.janitor_bot_webhook_repos
  repository = each.value
  events     = ["workflow_run", "check_run", "check_suite", "status", "push"]
  active     = true

  configuration {
    url          = "https://janitor-bot.anurag.sh/github/webhook"
    content_type = "json"
    insecure_ssl = false
    secret       = data.onepassword_item.janitor-bot-github-webhook-secret.password
  }
}

resource "github_actions_secret" "ci-image-updater" {
  for_each    = local.repos
  repository  = each.value
  secret_name = "FORGEJO_CI_IMAGE_UPDATER"
  value       = data.onepassword_item.forgejo-ci-image-updater.password
}

resource "github_actions_secret" "forgejo-renovate-token" {
  repository  = "inf-k8s"
  secret_name = "FORGEJO_RENOVATE_TOKEN"
  value       = data.onepassword_item.forgejo-renovate-token.password
}
