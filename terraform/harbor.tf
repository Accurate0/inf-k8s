ephemeral "vault_kv_secret_v2" "harbor" {
  mount    = vault_mount.kv.path
  mount_id = vault_mount.kv.id
  name     = "registry/generated/harbor-generated"
}

provider "harbor" {
  url      = "https://registry.anurag.sh"
  username = "admin"
  password = ephemeral.vault_kv_secret_v2.harbor.data["HARBOR_ADMIN_PASSWORD"]
}

locals {
  harbor_proxies = {
    ghcr = {
      provider_name = "github"
      endpoint_url  = "https://ghcr.io"
    }
    dockerhub = {
      provider_name = "docker-hub"
      endpoint_url  = "https://hub.docker.com"
    }
    quay = {
      provider_name = "docker-registry"
      endpoint_url  = "https://quay.io"
    }
    erwanleboucher-git = {
      provider_name = "docker-registry"
      endpoint_url  = "https://git.erwanleboucher.dev"
    }
    erwanleboucher-registry = {
      provider_name = "docker-registry"
      endpoint_url  = "https://registry.erwanleboucher.dev"
    }
  }
}

resource "harbor_registry" "proxy" {
  for_each = local.harbor_proxies

  name          = each.key
  provider_name = each.value.provider_name
  endpoint_url  = each.value.endpoint_url
}

resource "harbor_project" "proxy" {
  for_each = local.harbor_proxies

  name        = each.key
  public      = false
  registry_id = harbor_registry.proxy[each.key].registry_id
}

resource "harbor_retention_policy" "proxy" {
  for_each = harbor_project.proxy

  scope    = each.value.id
  schedule = "Daily"

  rule {
    repo_matching          = "**"
    tag_matching           = "**"
    untagged_artifacts     = true
    n_days_since_last_pull = 14
  }
}

ephemeral "random_password" "harbor-node-pull" {
  length  = 32
  special = false
}

resource "harbor_robot_account" "node-pull" {
  name              = "node-pull"
  level             = "system"
  secret_wo         = ephemeral.random_password.harbor-node-pull.result
  secret_wo_version = 1

  permissions {
    kind      = "project"
    namespace = harbor_project.own["containers"].name

    access {
      action   = "pull"
      resource = "repository"
    }
  }

  dynamic "permissions" {
    for_each = harbor_project.proxy

    content {
      kind      = "project"
      namespace = permissions.value.name

      access {
        action   = "pull"
        resource = "repository"
      }
    }
  }
}

resource "vault_kv_secret_v2" "harbor-node-pull" {
  mount = vault_mount.kv.path
  name  = "harbor/node-pull"
  data_json_wo = jsonencode({
    USERNAME = harbor_robot_account.node-pull.full_name
    PASSWORD = ephemeral.random_password.harbor-node-pull.result
  })
  data_json_wo_version = 1
}

resource "harbor_project" "own" {
  for_each = toset(["charts", "containers", "manifests"])

  name   = each.key
  public = false
}

resource "harbor_retention_policy" "containers" {
  scope    = harbor_project.own["containers"].id
  schedule = "Daily"

  rule {
    repo_matching = "**"
    tag_matching  = "v*"
    always_retain = true
  }

  rule {
    repo_matching = "**"
    tag_matching  = "{latest,buildcache}"
    always_retain = true
  }

  rule {
    repo_matching          = "**"
    tag_matching           = "**"
    n_days_since_last_push = 30
  }
}

resource "harbor_garbage_collection" "main" {
  schedule        = "0 0 3 * * 0"
  delete_untagged = true
  workers         = 1
}

ephemeral "random_password" "harbor-flux" {
  length  = 32
  special = false
}

resource "harbor_robot_account" "flux" {
  name              = "flux"
  level             = "system"
  secret_wo         = ephemeral.random_password.harbor-flux.result
  secret_wo_version = 1

  dynamic "permissions" {
    for_each = merge(harbor_project.own, harbor_project.proxy)

    content {
      kind      = "project"
      namespace = permissions.value.name

      access {
        action   = "pull"
        resource = "repository"
      }
    }
  }
}

resource "vault_kv_secret_v2" "harbor-flux" {
  mount = vault_mount.kv.path
  name  = "flux-system/harbor"
  data_json_wo = jsonencode({
    USERNAME = harbor_robot_account.flux.full_name
    PASSWORD = ephemeral.random_password.harbor-flux.result
  })
  data_json_wo_version = 1
}

resource "random_password" "flux-harbor-receiver" {
  length  = 32
  special = false
}

resource "vault_kv_secret_v2" "flux-harbor-receiver" {
  mount = vault_mount.kv.path
  name  = "flux-system/harbor-receiver"
  data_json = jsonencode({
    token = random_password.flux-harbor-receiver.result
  })
}

resource "harbor_project_webhook" "flux" {
  name         = "flux"
  project_id   = harbor_project.own["manifests"].id
  address      = "http://webhook-receiver.flux-system.svc.cluster.local/hook/${sha256("${random_password.flux-harbor-receiver.result}harborflux-system")}"
  auth_header  = random_password.flux-harbor-receiver.result
  notify_type  = "http"
  events_types = ["PUSH_ARTIFACT"]
}

resource "harbor_project_webhook" "flux-containers" {
  name         = "flux"
  project_id   = harbor_project.own["containers"].id
  address      = "http://webhook-receiver.flux-system.svc.cluster.local/hook/${sha256("${random_password.flux-harbor-receiver.result}harbor-containersflux-system")}"
  auth_header  = random_password.flux-harbor-receiver.result
  notify_type  = "http"
  events_types = ["PUSH_ARTIFACT"]
}

ephemeral "random_password" "harbor-janitor-bot" {
  length  = 32
  special = false
}

resource "harbor_robot_account" "janitor-bot" {
  name              = "janitor-bot"
  level             = "system"
  secret_wo         = ephemeral.random_password.harbor-janitor-bot.result
  secret_wo_version = 1

  permissions {
    kind      = "project"
    namespace = harbor_project.own["manifests"].name

    access {
      action   = "pull"
      resource = "repository"
    }
  }
}

resource "vault_kv_secret_v2" "harbor-janitor-bot" {
  mount = vault_mount.kv.path
  name  = "janitor-bot/harbor"
  data_json_wo = jsonencode({
    USERNAME = harbor_robot_account.janitor-bot.full_name
    PASSWORD = ephemeral.random_password.harbor-janitor-bot.result
  })
  data_json_wo_version = 1
}

resource "harbor_project" "ortzi" {
  for_each = toset(["ortzi-packages", "ortzi-catalog"])

  name   = each.key
  public = false
}

resource "harbor_immutable_tag_rule" "ortzi-releases" {
  project_id    = harbor_project.ortzi["ortzi-packages"].id
  repo_matching = "**"
  tag_matching  = "*.*.*"
}

ephemeral "random_password" "harbor-exchange" {
  length  = 32
  special = false
}

resource "harbor_robot_account" "exchange" {
  name              = "exchange"
  description       = "registry service: mints short-lived robots and writes the ortzi catalog"
  level             = "system"
  secret_wo         = ephemeral.random_password.harbor-exchange.result
  secret_wo_version = 1

  permissions {
    kind      = "system"
    namespace = "/"

    dynamic "access" {
      for_each = ["create", "list", "read", "delete"]

      content {
        action   = access.value
        resource = "robot"
      }
    }
  }

  dynamic "permissions" {
    for_each = merge(harbor_project.own, harbor_project.proxy, harbor_project.ortzi)

    content {
      kind      = "project"
      namespace = permissions.value.name

      access {
        action   = "pull"
        resource = "repository"
      }

      dynamic "access" {
        for_each = contains(keys(harbor_project.proxy), permissions.value.name) ? [] : ["push"]

        content {
          action   = access.value
          resource = "repository"
        }
      }

      dynamic "access" {
        for_each = ["create", "list", "read", "delete"]

        content {
          action   = access.value
          resource = "robot"
        }
      }
    }
  }
}

resource "vault_kv_secret_v2" "harbor-exchange" {
  mount = vault_mount.kv.path
  name  = "registry/harbor-exchange"
  data_json_wo = jsonencode({
    HARBOR_USERNAME = harbor_robot_account.exchange.full_name
    HARBOR_PASSWORD = ephemeral.random_password.harbor-exchange.result
  })
  data_json_wo_version = 1
}
