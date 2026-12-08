use metrics::{counter, gauge};
use metrics_exporter_prometheus::{PrometheusBuilder, PrometheusHandle};
use std::sync::OnceLock;

static HANDLE: OnceLock<PrometheusHandle> = OnceLock::new();

pub struct Metrics;

impl Metrics {
    pub fn init() {
        let recorder = PrometheusBuilder::new().build_recorder();
        let handle = recorder.handle();
        metrics::set_global_recorder(recorder).expect("failed to set metrics recorder");

        HANDLE.set(handle).expect("metrics already initialized");
    }

    pub fn render() -> String {
        HANDLE
            .get()
            .map(PrometheusHandle::render)
            .unwrap_or_default()
    }

    pub fn set_active_blocks(gateway: &str, count: usize) {
        gauge!("waf_manager_active_blocks", "gateway" => gateway.to_owned()).set(count as f64);
    }

    pub fn set_blocklist_size(gateway: &str, cidrs: usize, bytes: usize) {
        gauge!("waf_manager_blocklist_cidrs", "gateway" => gateway.to_owned()).set(cidrs as f64);
        gauge!("waf_manager_blocklist_bytes", "gateway" => gateway.to_owned()).set(bytes as f64);
    }

    pub fn set_blocklist_pre_aggregation(gateway: &str, count: usize) {
        gauge!("waf_manager_blocklist_pre_aggregation_cidrs", "gateway" => gateway.to_owned())
            .set(count as f64);
    }

    pub fn record_blocks_dropped(gateway: &str, count: usize) {
        counter!("waf_manager_blocks_dropped_total", "gateway" => gateway.to_owned())
            .increment(count as u64);
    }

    pub fn set_leader(held: bool) {
        gauge!("waf_manager_is_leader").set(if held { 1.0 } else { 0.0 });
    }

    pub fn set_conflicts(count: usize) {
        gauge!("waf_manager_policy_conflicts").set(count as f64);
    }

    pub fn record_sync(success: bool) {
        let status = if success { "success" } else { "error" };
        counter!("waf_manager_syncs_total", "status" => status).increment(1);
    }

    pub fn record_block_rejected(reason: &'static str) {
        counter!("waf_manager_blocks_rejected_total", "reason" => reason).increment(1);
    }

    pub fn record_log_query_error() {
        counter!("waf_manager_log_query_errors_total").increment(1);
    }

    pub fn record_workflow_block(workflow: &str, mode: &'static str) {
        counter!(
            "waf_manager_workflow_blocks_total",
            "workflow" => workflow.to_owned(),
            "mode" => mode,
        )
        .increment(1);
    }

    pub fn record_workflow_unblock(workflow: &str) {
        counter!(
            "waf_manager_workflow_unblocks_total",
            "workflow" => workflow.to_owned(),
        )
        .increment(1);
    }

    pub fn record_workflow_evaluation(workflow: &str) {
        counter!(
            "waf_manager_workflow_evaluations_total",
            "workflow" => workflow.to_owned(),
        )
        .increment(1);
    }

    pub fn record_workflow_error(workflow: &str) {
        counter!(
            "waf_manager_workflow_errors_total",
            "workflow" => workflow.to_owned(),
        )
        .increment(1);
    }

    pub fn record_workflow_skipped(reason: &'static str) {
        counter!("waf_manager_workflow_skipped_total", "reason" => reason).increment(1);
    }

    pub fn set_workflows(mode: &'static str, count: usize) {
        gauge!("waf_manager_workflows", "mode" => mode).set(count as f64);
    }

    pub fn set_blocks_by_origin(origin: &'static str, count: usize) {
        gauge!("waf_manager_blocks_by_origin", "origin" => origin).set(count as f64);
    }

    pub fn set_offenses(count: usize) {
        gauge!("waf_manager_offenses").set(count as f64);
    }

    pub fn set_suppressions(count: usize) {
        gauge!("waf_manager_suppressions").set(count as f64);
    }

    pub fn set_allowlist_entries(source: &str, count: usize) {
        gauge!("waf_manager_allowlist_entries", "source" => source.to_owned()).set(count as f64);
    }

    pub fn record_allowlist_refresh(source: &str, status: &'static str) {
        counter!(
            "waf_manager_allowlist_refreshes_total",
            "source" => source.to_owned(),
            "status" => status,
        )
        .increment(1);
    }

    pub fn set_jwks_keys(count: usize) {
        gauge!("waf_manager_jwks_keys").set(count as f64);
    }

    pub fn record_jwks_refresh(status: &'static str) {
        counter!("waf_manager_jwks_refreshes_total", "status" => status).increment(1);
    }

    pub fn record_auth_rejected(reason: &'static str) {
        counter!("waf_manager_auth_rejected_total", "reason" => reason).increment(1);
    }

    pub fn record_enrichment_lookup(kind: &'static str, status: &'static str) {
        counter!(
            "waf_manager_enrichment_lookups_total",
            "kind" => kind,
            "status" => status,
        )
        .increment(1);
    }

    pub fn record_workflow_run(duration: std::time::Duration) {
        counter!("waf_manager_workflow_runs_total").increment(1);
        gauge!("waf_manager_workflow_run_seconds").set(duration.as_secs_f64());
    }
}
