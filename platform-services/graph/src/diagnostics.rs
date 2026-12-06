//! Adds `extensions.diagnostics` (request id, trace id, phase and per-subgraph timings) to
//! responses for callers with a valid JWT, along with an `x-request-id` header and a Tempo link.

use std::time::{Duration, Instant};

use hive_router::{
    async_trait,
    executor::{execution::client_request_details::JwtRequestDetails, response::value::Value},
    ntex::http::header::{HeaderName, HeaderValue},
    plugins::{
        hooks::{
            on_execute::{DemandControlCost, OnExecuteStartHookPayload, OnExecuteStartHookResult},
            on_graphql_analysis::{OnGraphqlAnalysisHookPayload, OnGraphqlAnalysisHookResult},
            on_http_request::{OnHttpRequestHookFuture, OnHttpRequestHookPayload},
            on_plugin_init::{OnPluginInitPayload, OnPluginInitResult},
            on_query_plan::{OnQueryPlanStartHookPayload, OnQueryPlanStartHookResult},
            on_subgraph_execute::{
                OnSubgraphExecuteStartHookPayload, OnSubgraphExecuteStartHookResult,
            },
        },
        plugin_context::PluginContext,
        plugin_trait::{EndHookPayload, RouterPlugin, StartHookPayload},
    },
    telemetry::logging::request_id::REQUEST_IDENTIFIERS,
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use url::Url;

#[derive(Deserialize)]
pub struct DiagnosticsConfig {
    grafana_url: Url,
}

pub struct DiagnosticsPlugin {
    explore: Url,
}

struct Started(Instant);

#[derive(Default)]
struct Timings {
    plan: Option<Duration>,
    fetches: Vec<Fetch>,
}

struct Fetch {
    name: String,
    start: Duration,
    duration: Duration,
    errors: usize,
    connections: Vec<Connection>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Diagnostics {
    request_id: Option<String>,
    trace_id: Option<String>,
    trace_url: Option<String>,
    duration_ms: f64,
    plan_ms: Option<f64>,
    execute_ms: f64,
    subgraphs: Vec<SubgraphTiming>,
    cost: Option<Cost>,
    // deferred parts go out after this, so their fetches and cost are missing
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    partial: bool,
}

#[derive(Serialize)]
struct Cost {
    estimated: u64,
    actual: u64,
    max: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SubgraphTiming {
    name: String,
    start_ms: f64,
    duration_ms: f64,
    errors: usize,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    connections: Vec<Connection>,
}

// a subgraph's own outbound calls, as bridge reports them in its response extensions
#[derive(Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
struct Connection {
    name: String,
    calls: usize,
    // reads the subgraph answered from its own memory; older subgraphs don't send it
    #[serde(default)]
    cached: usize,
    start_ms: f64,
    duration_ms: f64,
    errors: usize,
}

#[async_trait]
impl RouterPlugin for DiagnosticsPlugin {
    type Config = DiagnosticsConfig;

    fn plugin_name() -> &'static str {
        "diagnostics"
    }

    fn on_plugin_init(payload: OnPluginInitPayload<Self>) -> OnPluginInitResult<Self> {
        let config = payload.config()?;
        let explore = config
            .grafana_url
            .join("explore")
            .map_err(|err| format!("diagnostics grafana_url: {err}"))?;
        payload.initialize_plugin(Self { explore })
    }

    fn on_http_request<'req>(
        &'req self,
        payload: OnHttpRequestHookPayload<'req>,
    ) -> OnHttpRequestHookFuture<'req> {
        Box::pin(async move {
            // a websocket shares one context across all its operations, so it gets no timings
            let upgrade = payload
                .router_http_request
                .headers()
                .contains_key("upgrade");
            if !upgrade {
                payload.context.insert(Started(Instant::now()));
            }

            let Some(value) = identifiers()
                .0
                .and_then(|id| HeaderValue::from_str(&id).ok())
            else {
                return payload.proceed();
            };

            payload.on_end(move |end| {
                if !end.context.contains::<Timings>() {
                    return end.proceed();
                }

                end.map_response(|mut response| {
                    response
                        .response_mut()
                        .headers_mut()
                        .insert(HeaderName::from_static("x-request-id"), value);
                    response
                })
                .proceed()
            })
        })
    }

    async fn on_graphql_analysis<'exec>(
        &'exec self,
        payload: &mut OnGraphqlAnalysisHookPayload<'exec>,
    ) -> OnGraphqlAnalysisHookResult {
        let authenticated = matches!(
            payload.client_request_details.jwt.as_ref(),
            JwtRequestDetails::Authenticated { .. }
        );
        if authenticated && payload.context.contains::<Started>() {
            payload.context.insert(Timings::default());
        }

        OnGraphqlAnalysisHookResult::Proceed
    }

    async fn on_query_plan<'exec>(
        &'exec self,
        payload: OnQueryPlanStartHookPayload<'exec>,
    ) -> OnQueryPlanStartHookResult<'exec> {
        if !payload.context.contains::<Timings>() {
            return payload.proceed();
        }

        let context = payload.context;
        let started = Instant::now();
        payload.on_end(move |end| {
            if let Some(mut timings) = context.get_mut::<Timings>() {
                timings.plan = Some(started.elapsed());
            }
            end.proceed()
        })
    }

    async fn on_subgraph_execute<'exec>(
        &'exec self,
        payload: OnSubgraphExecuteStartHookPayload<'exec>,
    ) -> OnSubgraphExecuteStartHookResult<'exec> {
        if !payload.context.contains::<Timings>() {
            return payload.proceed();
        }

        let name = payload.subgraph_name.to_owned();
        let start = since_start(payload.context);
        let started = Instant::now();
        payload.on_end(move |mut end| {
            let duration = started.elapsed();
            let errors = end.execution_result.errors.as_ref().map_or(0, Vec::len);
            let connections = take_connections(&mut end.execution_result.extensions);
            if let Some(mut timings) = end.context.get_mut::<Timings>() {
                timings.fetches.push(Fetch {
                    name,
                    start,
                    duration,
                    errors,
                    connections,
                });
            }
            end.proceed()
        })
    }

    async fn on_execute<'exec>(
        &'exec self,
        payload: OnExecuteStartHookPayload<'exec>,
    ) -> OnExecuteStartHookResult<'exec> {
        let subscription = payload.query_plan.split_subscription().is_some();
        if subscription || !payload.context.contains::<Timings>() {
            return payload.proceed();
        }

        let context = payload.context;
        let started = Instant::now();
        payload.on_end(move |mut end| {
            let execute = started.elapsed();
            if let Some(diagnostics) =
                self.diagnostics(context, execute, end.demand_control_cost, end.has_next)
            {
                end.add_extension("diagnostics", diagnostics);
            }
            end.proceed()
        })
    }
}

impl DiagnosticsPlugin {
    fn diagnostics(
        &self,
        context: &PluginContext,
        execute: Duration,
        cost: Option<DemandControlCost>,
        partial: bool,
    ) -> Option<Diagnostics> {
        let duration = since_start(context);
        let mut timings = context.get_mut::<Timings>()?;
        let mut fetches = std::mem::take(&mut timings.fetches);
        fetches.sort_by_key(|fetch| fetch.start);

        let (request_id, trace_id) = identifiers();
        Some(Diagnostics {
            trace_url: request_id.as_deref().map(|id| self.trace_url(id)),
            request_id,
            trace_id,
            duration_ms: ms(duration),
            plan_ms: timings.plan.map(ms),
            execute_ms: ms(execute),
            subgraphs: fetches
                .into_iter()
                .map(|fetch| SubgraphTiming {
                    name: fetch.name,
                    start_ms: ms(fetch.start),
                    duration_ms: ms(fetch.duration),
                    errors: fetch.errors,
                    connections: fetch
                        .connections
                        .into_iter()
                        .map(|connection| Connection {
                            start_ms: ms(fetch.start) + connection.start_ms,
                            ..connection
                        })
                        .collect(),
                })
                .collect(),
            cost: cost.map(|cost| Cost {
                estimated: cost.estimated,
                actual: cost.actual,
                max: cost.max,
            }),
            partial,
        })
    }

    fn trace_url(&self, request_id: &str) -> String {
        let panes = json!({
            "trace": {
                "datasource": "tempo",
                "queries": [{
                    "refId": "A",
                    "datasource": { "type": "tempo", "uid": "tempo" },
                    "queryType": "traceqlSearch",
                    "filters": [{
                        "id": "request-id",
                        "operator": "=",
                        "scope": "span",
                        "tag": "guid:x-request-id",
                        "value": [request_id],
                        "valueType": "string",
                    }],
                }],
                "range": { "from": "now-1h", "to": "now" },
            },
        });

        let mut url = self.explore.clone();
        url.query_pairs_mut()
            .append_pair("schemaVersion", "1")
            .append_pair("panes", &panes.to_string());
        url.into()
    }
}

fn take_connections(extensions: &mut Option<Value<'_>>) -> Vec<Connection> {
    let Some(Value::Object(fields)) = extensions else {
        return Vec::new();
    };
    let Some(index) = fields.iter().position(|(key, _)| *key == "diagnostics") else {
        return Vec::new();
    };

    let (_, diagnostics) = fields.remove(index);
    if fields.is_empty() {
        *extensions = None;
    }

    serde_json::to_value(&diagnostics)
        .ok()
        .and_then(|mut value| value.get_mut("connections").map(serde_json::Value::take))
        .and_then(|value| serde_json::from_value(value).ok())
        .unwrap_or_default()
}

fn identifiers() -> (Option<String>, Option<String>) {
    REQUEST_IDENTIFIERS
        .try_with(|ids| {
            (
                Some(ids.req_id().to_owned()),
                ids.trace_id().map(str::to_owned),
            )
        })
        .unwrap_or_default()
}

fn since_start(context: &PluginContext) -> Duration {
    context
        .get_ref::<Started>()
        .map(|started| started.0.elapsed())
        .unwrap_or_default()
}

fn ms(duration: Duration) -> f64 {
    (duration.as_secs_f64() * 10_000.0).round() / 10.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn milliseconds_round_to_a_tenth() {
        assert_eq!(ms(Duration::from_micros(1_249)), 1.2);
        assert_eq!(ms(Duration::from_micros(1_260)), 1.3);
        assert_eq!(ms(Duration::ZERO), 0.0);
    }

    #[test]
    fn subgraph_connections_are_taken_from_extensions() {
        let connection = Value::Object(vec![
            ("name", Value::String("forgejo".into())),
            ("calls", Value::U64(7)),
            ("cached", Value::U64(3)),
            ("startMs", Value::F64(2.6)),
            ("durationMs", Value::F64(690.1)),
            ("errors", Value::U64(0)),
        ]);
        let diagnostics = |connections| Value::Object(vec![("connections", connections)]);

        let mut extensions = Some(Value::Object(vec![
            ("diagnostics", diagnostics(Value::Array(vec![connection]))),
            ("other", Value::Bool(true)),
        ]));
        assert_eq!(
            take_connections(&mut extensions),
            vec![Connection {
                name: "forgejo".into(),
                calls: 7,
                cached: 3,
                start_ms: 2.6,
                duration_ms: 690.1,
                errors: 0,
            }],
        );
        assert!(matches!(&extensions, Some(Value::Object(fields)) if fields.len() == 1));

        let mut malformed = Some(Value::Object(vec![(
            "diagnostics",
            diagnostics(Value::String("nope".into())),
        )]));
        assert!(take_connections(&mut malformed).is_empty());
        assert!(malformed.is_none());

        let mut absent = Some(Value::Object(vec![("other", Value::Null)]));
        assert!(take_connections(&mut absent).is_empty());
        assert!(absent.is_some());
        assert!(take_connections(&mut None).is_empty());
    }
}
