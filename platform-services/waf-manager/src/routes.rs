use axum::Router;
use axum::extract::{Request, State};
use axum::http::{StatusCode, header};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use ipnet::IpNet;
use kube::api::{DeleteParams, ListParams, Patch, PatchParams, PostParams};
use std::collections::{BTreeMap, BTreeSet};
use std::sync::Arc;
use tokio::sync::watch;
use waf_manager::audit;
use waf_manager::controller::Context;
use waf_manager::crd::{WafBlock, WafBlockSpec};
use waf_manager::metrics::Metrics;
use waf_manager::workflows::WORKFLOW_AUTHOR_PREFIX;
use waf_manager::{
    Allowlist, Audit, Claims, Enricher, Error, Jwks, Logs, ManualAllowlist, WorkflowEngine,
};

pub struct AppState {
    pub ctx: Arc<Context>,
    pub logs: Arc<Logs>,
    pub engine: Arc<WorkflowEngine>,
    pub leadership: watch::Receiver<bool>,
    pub jwks: Option<Jwks>,
    pub cli_jwks: Option<Jwks>,
    pub audit: Audit,
    pub manual: ManualAllowlist,
    pub enricher: Option<Enricher>,
}

impl AppState {
    pub(crate) fn window(&self) -> String {
        self.engine.config().defaults.window.to_logsql()
    }

    pub(crate) fn window_label(&self) -> String {
        self.engine.config().defaults.window.to_string()
    }

    pub(crate) fn ignored_rules(&self) -> &BTreeSet<String> {
        &self.engine.config().ignored_rule_ids
    }
}

pub struct Routes;

impl Routes {
    pub fn router() -> Router {
        Router::new()
            .route("/health", get(|| async { StatusCode::OK }))
            .route("/metrics", get(|| async { Metrics::render() }))
    }

    pub(crate) async fn authenticate(
        State(state): State<Arc<AppState>>,
        mut request: Request,
        next: Next,
    ) -> Result<Response, AppError> {
        let claims = match &state.jwks {
            Some(jwks) => {
                let token = request
                    .headers()
                    .get(header::AUTHORIZATION)
                    .and_then(|v| v.to_str().ok())
                    .and_then(|v| v.strip_prefix("Bearer "))
                    .map(str::trim)
                    .filter(|t| !t.is_empty())
                    .ok_or_else(|| {
                        Metrics::record_auth_rejected("no_bearer_token");
                        Error::Unauthorized("no bearer token on request".to_string())
                    })?;

                let verifier = match &state.cli_jwks {
                    Some(cli)
                        if waf_manager::auth::issuer_of(token).as_deref() == Some(cli.issuer()) =>
                    {
                        cli
                    }
                    _ => jwks,
                };

                verifier.verify(token).await.inspect_err(|_| {
                    Metrics::record_auth_rejected("invalid_token");
                })?
            }
            None => Claims {
                sub: "insecure-no-auth".to_string(),
                preferred_username: Some("insecure-no-auth".to_string()),
                email: None,
                name: None,
            },
        };

        request.extensions_mut().insert(claims);

        Ok(next.run(request).await)
    }

    pub(crate) async fn candidates(
        state: &AppState,
    ) -> Result<
        (
            Vec<CandidateRow>,
            Vec<ProtectedCandidateRow>,
            Vec<CandidateRow>,
        ),
        AppError,
    > {
        let limit = state.engine.config().defaults.candidate_limit;
        let candidates = match state.logs.top_client_ips(&state.window(), limit).await {
            Ok(c) => c,
            Err(e) => {
                Metrics::record_log_query_error();
                return Err(e.into());
            }
        };

        let blocked = Self::blocked_cidrs(state).await?;
        let protected = state.ctx.allowlist.entries().await;

        let mut actionable = Vec::new();
        let mut protected_rows = Vec::new();
        let mut blocked_rows = Vec::new();

        for c in candidates {
            let net = waf_manager::Allowlist::parse_cidr(&c.client_ip).ok();

            if net.is_some_and(|net| blocked.iter().any(|b| b.contains(&net))) {
                blocked_rows.push(CandidateRow::new(c.client_ip, c.detections));
                continue;
            }

            match net.and_then(|net| waf_manager::Allowlist::matching(&protected, &net)) {
                Some((range, source)) => protected_rows.push(ProtectedCandidateRow {
                    client_ip: c.client_ip,
                    detections: c.detections,
                    range: range.to_string(),
                    source: source.clone(),
                }),
                None => actionable.push(CandidateRow::new(c.client_ip, c.detections)),
            }
        }

        Ok((actionable, protected_rows, blocked_rows))
    }

    pub(crate) fn protected_rows(entries: &[(IpNet, String)]) -> Vec<ProtectedRow> {
        let mut by_source: BTreeMap<&str, Vec<String>> = BTreeMap::new();
        for (net, why) in entries {
            by_source
                .entry(why.as_str())
                .or_default()
                .push(net.to_string());
        }

        by_source
            .into_iter()
            .map(|(source, cidrs)| ProtectedRow {
                source: source.to_string(),
                count: cidrs.len(),
            })
            .collect()
    }

    pub(crate) async fn block(
        state: &AppState,
        claims: &Claims,
        cidr: &str,
        gateway: Option<String>,
        reason: Option<String>,
        ttl_hours: Option<u32>,
    ) -> Result<WafBlock, AppError> {
        let net = state.ctx.allowlist.parse_and_check(cidr).await?;

        let expires_at = ttl_hours.filter(|h| *h > 0).map(|hours| {
            (chrono::Utc::now() + chrono::Duration::hours(hours as i64))
                .to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
        });

        let gateway = gateway.unwrap_or_else(|| waf_manager::crd::DEFAULT_GATEWAY.to_string());

        let spec = WafBlockSpec {
            cidr: net.to_string(),
            gateway: gateway.clone(),
            reason,
            rule_ids: None,
            expires_at,
            created_by: Some(claims.identity()),
        };

        let block = WafBlock::new(&WafBlock::resource_name(&net), spec);
        let block = state
            .ctx
            .blocks()
            .create(&PostParams::default(), &block)
            .await
            .map_err(Error::from)?;

        state
            .audit
            .record(
                &claims.identity(),
                audit::ACTION_BLOCK,
                &net.to_string(),
                block.spec.reason.as_deref(),
            )
            .await;

        if *state.leadership.borrow() {
            state.ctx.sync_all().await?;
        }

        Ok(block)
    }

    pub(crate) async fn unblock(
        state: &AppState,
        claims: &Claims,
        name: &str,
    ) -> Result<(), AppError> {
        let existing = state
            .ctx
            .blocks()
            .get_opt(name)
            .await
            .map_err(Error::from)?;

        let cidr = existing
            .as_ref()
            .and_then(|b| b.spec.cidr.parse::<IpNet>().ok());

        let author = existing.as_ref().and_then(|b| {
            b.spec
                .created_by
                .as_deref()
                .and_then(|by| by.strip_prefix(WORKFLOW_AUTHOR_PREFIX))
                .map(str::to_string)
        });

        state
            .ctx
            .blocks()
            .delete(name, &DeleteParams::default())
            .await
            .map_err(Error::from)?;

        if let Some(net) = cidr {
            state
                .audit
                .record(
                    &claims.identity(),
                    audit::ACTION_UNBLOCK,
                    &net.to_string(),
                    author.as_deref(),
                )
                .await;

            if let Some(workflow) = &author {
                state.engine.record_unblock(workflow, &net).await;
            }

            if let Err(e) = state.engine.suppress(&net).await {
                tracing::warn!("recording unblock suppression for {net} failed: {e}");
            }

            if let Err(e) = state.engine.forgive(&net).await {
                tracing::warn!("resetting offenses for {net} failed: {e}");
            }
        }

        if *state.leadership.borrow() {
            state.ctx.sync_all().await?;
        }

        Ok(())
    }

    pub(crate) async fn make_permanent(
        state: &AppState,
        claims: &Claims,
        name: &str,
    ) -> Result<Option<WafBlock>, AppError> {
        let existing = state
            .ctx
            .blocks()
            .get_opt(name)
            .await
            .map_err(Error::from)?;

        let Some(block) = existing.filter(|b| b.spec.expires_at.is_some()) else {
            return Ok(None);
        };

        let patch = serde_json::json!({ "spec": { "expiresAt": null } });

        state
            .ctx
            .blocks()
            .patch(name, &PatchParams::default(), &Patch::Merge(&patch))
            .await
            .map_err(Error::from)?;

        state
            .audit
            .record(
                &claims.identity(),
                audit::ACTION_BLOCK_PERMANENT,
                &block.spec.cidr,
                block.spec.created_by.as_deref(),
            )
            .await;

        if *state.leadership.borrow() {
            state.ctx.sync_all().await?;
        }

        Ok(Some(block))
    }

    pub(crate) async fn allow(
        state: &AppState,
        claims: &Claims,
        cidr: &str,
        note: Option<&str>,
    ) -> Result<(), AppError> {
        let net = Allowlist::parse_cidr(cidr)?;
        let blocked = Self::blocked_cidrs(state).await?;

        if let Some(clash) = blocked
            .iter()
            .find(|b| b.contains(&net) || net.contains(*b))
        {
            return Err(AppError(Error::AllowlistConflict(
                net.to_string(),
                clash.to_string(),
            )));
        }

        state.manual.add(&net, note, &claims.identity()).await?;

        state
            .audit
            .record(
                &claims.identity(),
                audit::ACTION_ALLOWLIST_ADD,
                &net.to_string(),
                note,
            )
            .await;

        Ok(())
    }

    pub(crate) async fn disallow(
        state: &AppState,
        claims: &Claims,
        cidr: &str,
    ) -> Result<(), AppError> {
        state.manual.remove(cidr).await?;

        state
            .audit
            .record(
                &claims.identity(),
                audit::ACTION_ALLOWLIST_REMOVE,
                cidr,
                None,
            )
            .await;

        Ok(())
    }

    pub(crate) async fn blocked_cidrs(state: &AppState) -> Result<Vec<IpNet>, AppError> {
        let blocks = state
            .ctx
            .blocks()
            .list(&ListParams::default())
            .await
            .map_err(Error::from)?
            .items;

        Ok(blocks
            .iter()
            .filter_map(|b| waf_manager::Allowlist::parse_cidr(&b.spec.cidr).ok())
            .collect())
    }
}

pub struct AppError(pub(crate) Error);

impl From<Error> for AppError {
    fn from(e: Error) -> Self {
        Self(e)
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let status = match &self.0 {
            Error::ProtectedRange(..) | Error::InvalidCidr(..) => StatusCode::BAD_REQUEST,
            Error::AllowlistConflict(..) => StatusCode::CONFLICT,
            Error::Unauthorized(_) => StatusCode::UNAUTHORIZED,
            Error::Kube(kube::Error::Api(status)) if status.code == 404 => StatusCode::NOT_FOUND,
            Error::Kube(kube::Error::Api(status)) if status.code == 409 => StatusCode::CONFLICT,
            _ => StatusCode::INTERNAL_SERVER_ERROR,
        };

        tracing::warn!("request failed: {}", self.0);
        (status, self.0.to_string()).into_response()
    }
}

pub struct CandidateRow {
    pub client_ip: String,
    pub detections: u64,
}

impl CandidateRow {
    fn new(client_ip: String, detections: u64) -> Self {
        Self {
            client_ip,
            detections,
        }
    }
}

pub struct ProtectedCandidateRow {
    pub client_ip: String,
    pub detections: u64,
    pub range: String,
    pub source: String,
}

pub struct ProtectedRow {
    pub source: String,
    pub count: usize,
}
