terraform {
  required_providers {
    aws = {
      source = "hashicorp/aws"
    }

    cloudflare = {
      source = "cloudflare/cloudflare"
    }

    vault = {
      source = "hashicorp/vault"
    }

    garage = {
      source = "jkossis/garage"
    }
  }
}

variable "database_mount" {
  type = string
}

variable "database_name" {
  type = string
}

variable "kubernetes_auth_path" {
  type = string
}

variable "forgejo_auth_path" {
  type = string
}

variable "kv_mount" {
  type = string
}

variable "cloudflare_account_id" {
  type = string
}

variable "r2_write_permission_group" {
  type = string
}

variable "garage_s3_endpoint" {
  type = string
}

variable "garage_ui_key_id" {
  type = string
}
