resource "garage_key" "garage-ui" {
  name = "garage-ui"
}

resource "vault_kv_secret_v2" "garage-ui" {
  mount = vault_mount.kv.path
  name  = "garage/ui"
  data_json = jsonencode({
    S3_ACCESS_KEY_ID     = garage_key.garage-ui.id
    S3_SECRET_ACCESS_KEY = garage_key.garage-ui.secret_access_key
  })
}
