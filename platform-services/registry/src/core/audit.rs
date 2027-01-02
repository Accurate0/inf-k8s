use axum::{
    Json,
    extract::{Query, State},
};
use chrono::{DateTime, Utc};
use registry_api::AuditEntry;
use serde::Deserialize;
use serde_json::Value;
use sqlx::PgPool;

use crate::auth::scopes;
use crate::{auth::Principal, error::Result, state::AppState};

pub struct Event<'a> {
    pub action: &'a str,
    pub ecosystem: Option<&'a str>,
    pub package: Option<&'a str>,
    pub version: Option<&'a str>,
    pub detail: Value,
}

pub async fn record(pool: &PgPool, actor: &str, actor_kind: &str, event: Event<'_>) -> Result<()> {
    sqlx::query!(
        "INSERT INTO core_audit_log (actor, actor_kind, action, ecosystem, package, version, detail)
         VALUES ($1, $2, $3, $4, $5, $6, $7)",
        actor,
        actor_kind,
        event.action,
        event.ecosystem,
        event.package,
        event.version,
        event.detail
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn record_as(pool: &PgPool, principal: &Principal, event: Event<'_>) -> Result<()> {
    record(pool, &principal.actor(), principal.kind(), event).await
}

#[derive(Deserialize)]
pub struct AuditQuery {
    #[serde(default)]
    pub ecosystem: Option<String>,
    #[serde(default)]
    pub package: Option<String>,
    #[serde(default = "default_limit")]
    pub limit: i64,
    #[serde(default)]
    pub since: Option<DateTime<Utc>>,
    #[serde(default)]
    pub until: Option<DateTime<Utc>>,
    #[serde(default = "default_credentials")]
    pub credentials: bool,
}

const CREDENTIAL_ACTIONS: [&str; 5] = [
    "harbor.token",
    "harbor.revoke",
    "certificate.issue",
    "harbor.sign",
    "harbor.attest",
];

fn default_credentials() -> bool {
    true
}

fn default_limit() -> i64 {
    100
}

pub async fn list(
    State(state): State<AppState>,
    principal: Principal,
    Query(query): Query<AuditQuery>,
) -> Result<Json<Vec<AuditEntry>>> {
    principal.require(scopes::AUDIT_READ)?;

    let hidden: Vec<String> = if query.credentials {
        Vec::new()
    } else {
        CREDENTIAL_ACTIONS.map(str::to_owned).to_vec()
    };

    let entries = sqlx::query_as!(
        AuditEntry,
        "SELECT id, at, actor, actor_kind, action, ecosystem, package, version, detail
         FROM core_audit_log
         WHERE ($1::text IS NULL OR ecosystem = $1) AND ($2::text IS NULL OR package = $2)
           AND ($3::timestamptz IS NULL OR at >= $3) AND ($4::timestamptz IS NULL OR at < $4)
           AND action <> ALL($5::text[])
         ORDER BY at DESC, id DESC
         LIMIT $6",
        query.ecosystem,
        query.package,
        query.since,
        query.until,
        &hidden,
        query.limit.clamp(1, 1000)
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(entries))
}
