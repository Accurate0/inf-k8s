terraform {
  required_providers {
    binarylane = {
      source  = "oscarhermoso/binarylane"
      version = "~> 0.13"
    }

    azurerm = {
      source  = "hashicorp/azurerm"
      version = ">= 4"
    }

    azuread = {
      source  = "hashicorp/azuread"
      version = ">= 3"
    }

    tls = {
      source  = "hashicorp/tls"
      version = ">= 4"
    }

    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = ">= 4"
    }

    aws = {
      source  = "hashicorp/aws"
      version = ">= 5"
    }

    github = {
      source  = "integrations/github"
      version = ">= 5.22.0"
    }

    google = {
      source  = "hashicorp/google"
      version = ">= 4"
    }

    vault = {
      source  = "hashicorp/vault"
      version = "5.13.0"
    }

    random = {
      source  = "hashicorp/random"
      version = "3.9.1"
    }

    tailscale = {
      source  = "tailscale/tailscale"
      version = "0.29.3"
    }

    garage = {
      source  = "jkossis/garage"
      version = "1.0.5"
    }

    harbor = {
      source  = "goharbor/harbor"
      version = "3.12.5"
    }

    forgejo = {
      source  = "svalabs/forgejo"
      version = "1.7.0"
    }

    onepassword = {
      source  = "1Password/onepassword"
      version = "3.4.1"
    }
  }

  backend "s3" {
    bucket         = "shared-tf-state"
    region         = "ap-southeast-2"
    encrypt        = true
    dynamodb_table = "shared-tf-state-lock"
    key            = "k8s/terraform.tfstate"
  }
}

provider "binarylane" {}
provider "google" {
  project = "home-gateway-22"
}
provider "azurerm" {
  features {}
}
provider "azuread" {}
provider "onepassword" {}

data "onepassword_vault" "cluster" {
  name = "Cluster"
}

variable "tf_github_token" {
  type      = string
  default   = ""
  sensitive = true
}

variable "github_token" {
  type      = string
  default   = ""
  sensitive = true
}

provider "github" {
  token = try(coalesce(var.tf_github_token, var.github_token), null)
}

variable "OPENBAO_ROLE_ID" {
  type      = string
  nullable  = false
  sensitive = true
}

variable "OPENBAO_SECRET_ID" {
  type      = string
  nullable  = false
  sensitive = true
}

variable "OPENBAO_OIDC_CLIENT_SECRET" {
  type      = string
  nullable  = false
  sensitive = true
}

variable "TAILSCALE_CLIENT_ID" {
  type      = string
  nullable  = false
  sensitive = true
}

variable "TAILSCALE_CLIENT_SECRET" {
  type      = string
  nullable  = false
  sensitive = true
}

variable "FORGEJO_API_TOKEN" {
  type      = string
  nullable  = false
  sensitive = true
}

provider "forgejo" {
  host      = "https://git.anurag.sh"
  api_token = var.FORGEJO_API_TOKEN
}

provider "tailscale" {
  oauth_client_id     = var.TAILSCALE_CLIENT_ID
  oauth_client_secret = var.TAILSCALE_CLIENT_SECRET
}

provider "vault" {
  address          = "https://vault.ortzi.cloud"
  skip_child_token = true

  auth_login {
    path = "auth/approle/login"
    parameters = {
      role_id   = var.OPENBAO_ROLE_ID
      secret_id = var.OPENBAO_SECRET_ID
    }
  }
}

ephemeral "vault_kv_secret_v2" "garage" {
  mount    = vault_mount.kv.path
  mount_id = vault_mount.kv.id
  name     = "garage"
}

provider "garage" {
  endpoint = "https://garage-admin.ortzi.cloud"
  token    = ephemeral.vault_kv_secret_v2.garage.data["GARAGE_ADMIN_TOKEN"]
}
