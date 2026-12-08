use k8s_openapi::serde::{Deserialize, Serialize};
use kube::CustomResource;
use schemars::JsonSchema;
use std::collections::BTreeMap;

#[derive(CustomResource, Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
#[kube(
    kind = "KanidmOAuth2Client",
    group = "inf-k8s.net",
    version = "v1",
    namespaced
)]
#[kube(status = "KanidmOAuth2ClientStatus")]
#[kube(printcolumn = r#"{"name":"Name","type":"string","jsonPath":".spec.name"}"#)]
#[kube(
    printcolumn = r#"{"name":"Ready","type":"string","jsonPath":".status.conditions[?(@.type==\"Programmed\")].status"}"#
)]
#[kube(printcolumn = r#"{"name":"Age","type":"date","jsonPath":".metadata.creationTimestamp"}"#)]
pub struct KanidmOAuth2ClientSpec {
    /// The kanidm resource server name (lowercase, e.g. "forgejo").
    pub name: String,
    pub display_name: String,
    /// Landing/origin URL (oauth2_rs_origin_landing).
    pub origin: String,
    /// Exact redirect/callback URLs (oauth2_rs_origin). Strict matching is enforced.
    pub redirect_urls: Vec<String>,
    /// Group name -> OIDC scopes granted to its members.
    #[serde(default)]
    pub scope_maps: BTreeMap<String, Vec<String>>,
    /// Group name -> scopes added to its members' tokens without gating login.
    #[serde(default)]
    pub supplementary_scope_maps: BTreeMap<String, Vec<String>>,
    /// Claim name -> group-membership-derived claim values. Lets an app
    /// auto-promote members of a kanidm group (e.g. expose a "forgejo" claim
    /// containing "admin" for platform_admins so Forgejo grants them admin).
    #[serde(default)]
    pub claim_maps: BTreeMap<String, ClaimMap>,
    /// Secret to write (clientId/clientSecret/issuerUrl by default).
    pub secret_name: String,
    pub secret_namespace: String,
    /// Override the key names used in the written Secret (e.g. Forgejo wants key/secret).
    #[serde(default)]
    pub secret_keys: SecretKeys,
    /// Extra labels to set on the written Secret (e.g. Argo CD needs
    /// app.kubernetes.io/part-of: argocd to read it).
    #[serde(default)]
    pub secret_labels: BTreeMap<String, String>,
    /// Public (PKCE-only, no secret) client. Defaults to false (confidential).
    #[serde(default)]
    pub public: bool,
    /// Disable the PKCE requirement for confidential clients that don't support it.
    #[serde(default)]
    pub allow_insecure_client_disable_pkce: bool,
    /// Sign tokens with RS256 instead of the default ES256. Some OIDC clients
    /// (e.g. Flipt's go-oidc) only accept RS256.
    #[serde(default)]
    pub enable_legacy_crypto: bool,
    /// Expose the short username (instead of the SPN) as preferred_username.
    #[serde(default)]
    pub prefer_short_username: bool,
    /// Allow http://localhost redirects for public clients (native/CLI apps
    /// that listen on an ephemeral loopback port). Public clients only.
    #[serde(default)]
    pub allow_localhost_redirect: bool,
    /// Optional app icon/logo, sourced from a ConfigMap.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<IconRef>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct IconRef {
    /// ConfigMap name holding the image.
    pub config_map: String,
    /// Key within the ConfigMap; its file extension sets the image type
    /// (e.g. "Forgejo.svg" -> Svg).
    pub key: String,
    /// Namespace of the ConfigMap. Defaults to the CR's own namespace.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub namespace: Option<String>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct ClaimMap {
    /// How a member's values are joined in the emitted claim.
    #[serde(default)]
    pub join: ClaimMapJoin,
    /// Group name -> claim values contributed by that group's members.
    pub values_by_group: BTreeMap<String, Vec<String>>,
}

#[derive(Deserialize, Serialize, Clone, Copy, Debug, JsonSchema, Default)]
#[serde(rename_all = "lowercase")]
pub enum ClaimMapJoin {
    #[default]
    Array,
    Csv,
    Ssv,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct SecretKeys {
    #[serde(default = "default_client_id_key")]
    pub client_id: String,
    #[serde(default = "default_client_secret_key")]
    pub client_secret: String,
    #[serde(default = "default_issuer_url_key")]
    pub issuer_url: String,
}

impl Default for SecretKeys {
    fn default() -> Self {
        Self {
            client_id: default_client_id_key(),
            client_secret: default_client_secret_key(),
            issuer_url: default_issuer_url_key(),
        }
    }
}

fn default_client_id_key() -> String {
    "clientId".to_string()
}
fn default_client_secret_key() -> String {
    "clientSecret".to_string()
}
fn default_issuer_url_key() -> String {
    "issuerUrl".to_string()
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct KanidmOAuth2ClientStatus {
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub conditions: Vec<Condition>,
    /// SHA-256 of the icon contents last uploaded to kanidm. Used to skip
    /// re-uploading the image when it hasn't changed.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon_hash: Option<String>,
}

/// Standard Kubernetes condition (matches `metav1.Condition`).
#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Condition {
    #[serde(rename = "type")]
    pub type_: String,
    pub status: String,
    pub reason: String,
    pub message: String,
    pub observed_generation: i64,
    pub last_transition_time: String,
}

#[derive(CustomResource, Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
#[kube(
    kind = "KanidmGroup",
    group = "inf-k8s.net",
    version = "v1",
    namespaced
)]
#[kube(status = "KanidmGroupStatus")]
#[kube(printcolumn = r#"{"name":"Group","type":"string","jsonPath":".spec.name"}"#)]
#[kube(
    printcolumn = r#"{"name":"Ready","type":"string","jsonPath":".status.conditions[?(@.type==\"Programmed\")].status"}"#
)]
#[kube(printcolumn = r#"{"name":"Age","type":"date","jsonPath":".metadata.creationTimestamp"}"#)]
pub struct KanidmGroupSpec {
    /// The kanidm group name (authoritative key).
    pub name: String,
    /// Person account names to include as members. Authoritative: reconciled to
    /// this exact set via idm_group_set_members.
    #[serde(default)]
    pub members: Vec<String>,
    /// Optional entry_managed_by parameter for group creation.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub entry_managed_by: Option<String>,
    /// Account policy applied to members of this group. When set, it is
    /// authoritative: fields left out are reset to the kanidm default. When
    /// omitted, any policy already on the group is left untouched.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub account_policy: Option<AccountPolicy>,
    /// Make this a posix group. Removing it later leaves the group posix.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub posix: Option<PosixGroup>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct PosixGroup {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gid_number: Option<u32>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct AccountPolicy {
    /// Weakest credential type members may authenticate with.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub credential_type_minimum: Option<CredentialTypeMinimum>,
    /// Maximum lifetime of an authenticated session, in seconds.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub auth_session_expiry: Option<u32>,
    /// How long a session keeps write privileges after re-authentication, in seconds.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub privilege_expiry: Option<u32>,
    /// Minimum password length.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub password_minimum_length: Option<u32>,
}

#[derive(Deserialize, Serialize, Clone, Copy, Debug, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum CredentialTypeMinimum {
    Any,
    Mfa,
    Passkey,
    AttestedPasskey,
}

impl CredentialTypeMinimum {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Any => "any",
            Self::Mfa => "mfa",
            Self::Passkey => "passkey",
            Self::AttestedPasskey => "attested_passkey",
        }
    }
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct KanidmGroupStatus {
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub conditions: Vec<Condition>,
}

#[derive(CustomResource, Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
#[kube(kind = "KanidmUser", group = "inf-k8s.net", version = "v1", namespaced)]
#[kube(status = "KanidmUserStatus")]
#[kube(printcolumn = r#"{"name":"Username","type":"string","jsonPath":".spec.name"}"#)]
#[kube(printcolumn = r#"{"name":"Display Name","type":"string","jsonPath":".spec.displayName"}"#)]
#[kube(
    printcolumn = r#"{"name":"Ready","type":"string","jsonPath":".status.conditions[?(@.type==\"Programmed\")].status"}"#
)]
#[kube(printcolumn = r#"{"name":"Age","type":"date","jsonPath":".metadata.creationTimestamp"}"#)]
pub struct KanidmUserSpec {
    /// The kanidm person account name (authoritative key).
    pub name: String,
    /// Display name for the person account.
    pub display_name: String,
    /// Optional legal name.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub legal_name: Option<String>,
    /// Email addresses associated with this account.
    #[serde(default)]
    pub mail: Vec<String>,
    /// Make this a posix account. Removing it later leaves the account posix.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub posix: Option<PosixAccount>,
    /// SSH public keys. Authoritative: keys not listed here are removed.
    #[serde(default)]
    pub ssh_public_keys: Vec<SshPublicKey>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct PosixAccount {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gid_number: Option<u32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub login_shell: Option<String>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct SshPublicKey {
    pub tag: String,
    pub key: String,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct KanidmUserStatus {
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub conditions: Vec<Condition>,
}

#[derive(CustomResource, Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
#[kube(
    kind = "KanidmServiceAccount",
    group = "inf-k8s.net",
    version = "v1",
    namespaced
)]
#[kube(status = "KanidmServiceAccountStatus")]
#[kube(printcolumn = r#"{"name":"Account","type":"string","jsonPath":".spec.name"}"#)]
#[kube(
    printcolumn = r#"{"name":"Ready","type":"string","jsonPath":".status.conditions[?(@.type==\"Programmed\")].status"}"#
)]
#[kube(printcolumn = r#"{"name":"Age","type":"date","jsonPath":".metadata.creationTimestamp"}"#)]
pub struct KanidmServiceAccountSpec {
    /// The kanidm service account name (authoritative key). Grant access by
    /// listing it as a member of a KanidmGroup.
    pub name: String,
    pub display_name: String,
    /// Group or account allowed to manage this entry in kanidm.
    pub entry_managed_by: String,
    /// API token issued for this account and written to a Secret.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub api_token: Option<ApiTokenSpec>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct ApiTokenSpec {
    /// Secret to write (token/tokenUrl, plus audience/scope when set).
    pub secret_name: String,
    pub secret_namespace: String,
    /// Allow the token to write to kanidm itself. Not needed for OAuth2 token exchange.
    #[serde(default)]
    pub read_write: bool,
    /// OAuth2 client the token is exchanged at (RFC 8693 audience), e.g. "graph".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub audience: Option<String>,
    /// Scopes to request in the token exchange.
    #[serde(default)]
    pub scopes: Vec<String>,
}

#[derive(Deserialize, Serialize, Clone, Debug, JsonSchema, Default)]
#[serde(rename_all = "camelCase")]
pub struct KanidmServiceAccountStatus {
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub conditions: Vec<Condition>,
    /// Id of the kanidm API token currently held in the Secret.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub token_id: Option<String>,
}
