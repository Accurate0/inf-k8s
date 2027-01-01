pub mod tools;

use std::sync::Arc;
use std::time::Duration;

use hive_router::{
    ArcSwap, async_trait,
    ntex::http::{
        Method, Response, StatusCode,
        header::{CONTENT_TYPE, HeaderValue},
    },
    plugins::{
        hooks::{
            on_http_request::{OnHttpRequestHookFuture, OnHttpRequestHookPayload},
            on_plugin_init::{OnPluginInitPayload, OnPluginInitResult},
            on_supergraph_load::{
                OnSupergraphLoadStartHookPayload, OnSupergraphLoadStartHookResult,
            },
        },
        plugin_trait::{RouterPlugin, StartHookPayload},
    },
    tracing,
};
use moka::future::Cache;
use serde::Deserialize;
use serde_json::{Map, Value as Json, json};

use tools::{
    Tool,
    catalog::{Catalog, EXECUTE, SEARCH},
};

const PROTOCOL_VERSIONS: &[&str] = &["2025-11-25", "2025-06-18", "2025-03-26"];
const METADATA_PATH: &str = "/.well-known/oauth-protected-resource";
const MAX_BODY: usize = 1 << 20;

#[derive(Deserialize)]
pub struct McpConfig {
    #[serde(default = "default_path")]
    path: String,
    resource: String,
    authorization_servers: Vec<String>,
    #[serde(default)]
    scopes: Vec<String>,
    operations: String,
    #[serde(default)]
    endpoint: Option<String>,
    #[serde(default)]
    allowed_origins: Vec<String>,
    #[serde(default = "default_name")]
    name: String,
    #[serde(default)]
    instructions: Option<String>,
    #[serde(default)]
    top_level: Vec<String>,
}

fn default_path() -> String {
    "/v1/mcp".to_owned()
}

fn default_name() -> String {
    "graph".to_owned()
}

pub struct McpPlugin {
    config: McpConfig,
    operations: String,
    endpoint: String,
    catalog: ArcSwap<Catalog>,
    verified: Cache<String, ()>,
    client: reqwest::Client,
}

#[async_trait]
impl RouterPlugin for McpPlugin {
    type Config = McpConfig;

    fn plugin_name() -> &'static str {
        "mcp"
    }

    fn on_plugin_init(payload: OnPluginInitPayload<Self>) -> OnPluginInitResult<Self> {
        let config = payload.config()?;
        let operations = std::fs::read_to_string(&config.operations)
            .map_err(|error| format!("cannot read {}: {error}", config.operations))?;
        let endpoint = config.endpoint.clone().unwrap_or_else(|| {
            let port = std::env::var("PORT").unwrap_or_else(|_| "4000".to_owned());
            format!("http://127.0.0.1:{port}/v1/graphql")
        });

        payload.initialize_plugin(Self {
            config,
            operations,
            endpoint,
            catalog: ArcSwap::default(),
            verified: Cache::builder()
                .max_capacity(1_000)
                .time_to_live(Duration::from_secs(60))
                .build(),
            client: reqwest::Client::builder()
                .timeout(Duration::from_secs(30))
                .build()
                .map_err(|error| error.to_string())?,
        })
    }

    fn on_supergraph_reload<'exec>(
        &'exec self,
        payload: OnSupergraphLoadStartHookPayload,
    ) -> OnSupergraphLoadStartHookResult<'exec> {
        let catalog = tools::load(&self.operations, &payload.new_ast)
            .and_then(|tools| Catalog::new(tools, &self.config.top_level));
        match catalog {
            Ok(catalog) => {
                if !catalog.missing().is_empty() {
                    tracing::warn!(missing = ?catalog.missing(), "mcp top_level names unknown tools");
                }
                tracing::info!(
                    listed = catalog.listed().len(),
                    hidden = catalog.hidden().len(),
                    "mcp tools loaded"
                );
                self.catalog.store(Arc::new(catalog));
            }
            Err(error) => {
                tracing::error!(%error, "mcp tools do not fit the new supergraph; keeping the old ones");
            }
        }
        payload.proceed()
    }

    fn on_http_request<'req>(
        &'req self,
        mut payload: OnHttpRequestHookPayload<'req>,
    ) -> OnHttpRequestHookFuture<'req> {
        Box::pin(async move {
            let request = &payload.router_http_request;
            let path = request.path().to_owned();

            if path == METADATA_PATH || path == format!("{METADATA_PATH}{}", self.config.path) {
                return payload.end_with_response(self.metadata());
            }
            if path != self.config.path {
                return payload.proceed();
            }

            if let Some(origin) = request
                .headers()
                .get("origin")
                .and_then(|v| v.to_str().ok())
                && !self
                    .config
                    .allowed_origins
                    .iter()
                    .any(|allowed| allowed == origin)
            {
                return payload
                    .end_with_response(plain(StatusCode::FORBIDDEN, "origin not allowed"));
            }

            if request.method() != Method::POST {
                let mut response = plain(StatusCode::METHOD_NOT_ALLOWED, "use POST");
                response
                    .headers_mut()
                    .insert("allow".parse().unwrap(), HeaderValue::from_static("POST"));
                return payload.end_with_response(response);
            }

            let token = request
                .headers()
                .get("authorization")
                .and_then(|value| value.to_str().ok())
                .and_then(|value| {
                    value
                        .strip_prefix("Bearer ")
                        .or(value.strip_prefix("bearer "))
                })
                .map(str::to_owned);
            let Some(token) = token else {
                return payload.end_with_response(self.challenge(None));
            };
            let real_ip = request
                .headers()
                .get("x-real-ip")
                .and_then(|value| value.to_str().ok())
                .map(str::to_owned);

            let caller = Caller { token, real_ip };
            match self.verify(&caller).await {
                Ok(true) => {}
                Ok(false) => {
                    return payload.end_with_response(self.challenge(Some("invalid_token")));
                }
                Err(error) => {
                    tracing::warn!(%error, "mcp could not verify a token");
                    return payload.end_with_response(plain(
                        StatusCode::BAD_GATEWAY,
                        "cannot verify the token",
                    ));
                }
            }

            let mut body = payload.router_http_request.take_payload();
            let mut bytes = Vec::new();
            while let Some(chunk) = body.recv().await {
                let Ok(chunk) = chunk else {
                    return payload
                        .end_with_response(plain(StatusCode::BAD_REQUEST, "unreadable body"));
                };
                bytes.extend_from_slice(&chunk);
                if bytes.len() > MAX_BODY {
                    return payload
                        .end_with_response(plain(StatusCode::PAYLOAD_TOO_LARGE, "body too large"));
                }
            }

            let response = match self.handle(&caller, &bytes).await {
                Reply::Accepted => Response::builder(StatusCode::ACCEPTED).build(),
                Reply::Json(body) => json_response(StatusCode::OK, &body),
                Reply::Unauthenticated => self.challenge(Some("invalid_token")),
            };
            payload.end_with_response(response)
        })
    }
}

struct Caller {
    token: String,
    real_ip: Option<String>,
}

enum Reply {
    Accepted,
    Json(Json),
    Unauthenticated,
}

#[derive(Deserialize)]
struct Message {
    #[serde(default)]
    id: Option<Json>,
    #[serde(default)]
    method: Option<String>,
    #[serde(default)]
    params: Option<Json>,
}

impl McpPlugin {
    fn metadata(&self) -> Response {
        let mut metadata = json!({
            "resource": self.config.resource,
            "authorization_servers": self.config.authorization_servers,
            "bearer_methods_supported": ["header"],
            "resource_name": self.config.name,
        });
        if !self.config.scopes.is_empty() {
            metadata["scopes_supported"] = json!(self.config.scopes);
        }
        json_response(StatusCode::OK, &metadata)
    }

    fn challenge(&self, error: Option<&str>) -> Response {
        let base = self.config.resource.trim_end_matches(&self.config.path);
        let mut value = format!(
            "Bearer resource_metadata=\"{base}{METADATA_PATH}{}\"",
            self.config.path
        );
        if !self.config.scopes.is_empty() {
            value.push_str(&format!(", scope=\"{}\"", self.config.scopes.join(" ")));
        }
        if let Some(error) = error {
            value.push_str(&format!(", error=\"{error}\""));
        }

        let mut response = json_response(
            StatusCode::UNAUTHORIZED,
            &json!({ "error": error.unwrap_or("unauthorized") }),
        );
        if let Ok(header) = HeaderValue::from_str(&value) {
            response
                .headers_mut()
                .insert("www-authenticate".parse().unwrap(), header);
        }
        response
    }

    async fn verify(&self, caller: &Caller) -> Result<bool, String> {
        if self.verified.contains_key(&caller.token) {
            return Ok(true);
        }

        let (status, body) = self
            .graphql(
                caller,
                "query McpCaller { __typename }",
                "McpCaller",
                &Map::new(),
            )
            .await?;
        let ok = status != 401 && !unauthenticated(&body) && body["data"]["__typename"].is_string();
        if ok {
            self.verified.insert(caller.token.clone(), ()).await;
        }
        Ok(ok)
    }

    async fn graphql(
        &self,
        caller: &Caller,
        document: &str,
        operation_name: &str,
        variables: &Map<String, Json>,
    ) -> Result<(u16, Json), String> {
        let mut request = self
            .client
            .post(&self.endpoint)
            .bearer_auth(&caller.token)
            .header("x-graph-client-name", "mcp")
            .json(&json!({
                "query": document,
                "operationName": operation_name,
                "variables": variables,
            }));
        if let Some(ip) = &caller.real_ip {
            request = request.header("x-real-ip", ip);
        }

        let response = request.send().await.map_err(|error| error.to_string())?;
        let status = response.status().as_u16();
        let body = response.json::<Json>().await.unwrap_or(Json::Null);
        Ok((status, body))
    }

    async fn handle(&self, caller: &Caller, bytes: &[u8]) -> Reply {
        let value: Json = match serde_json::from_slice(bytes) {
            Ok(value) => value,
            Err(_) => return Reply::Json(failure(Json::Null, -32700, "parse error")),
        };
        if value.is_array() {
            return Reply::Json(failure(Json::Null, -32600, "batches are not supported"));
        }
        let Ok(message) = serde_json::from_value::<Message>(value) else {
            return Reply::Json(failure(Json::Null, -32600, "invalid request"));
        };

        let (Some(id), Some(method)) = (message.id.clone(), message.method.as_deref()) else {
            return Reply::Accepted;
        };
        let params = message.params.unwrap_or(Json::Null);

        let result = match method {
            "initialize" => Ok(self.initialize(&params)),
            "ping" => Ok(json!({})),
            "tools/list" => Ok(self.catalog.load().list()),
            "tools/call" => match self.call(caller, &params).await {
                Ok(Some(result)) => Ok(result),
                Ok(None) => return Reply::Unauthenticated,
                Err(error) => Err(error),
            },
            _ => Err((-32601, format!("method {method} not found"))),
        };

        Reply::Json(match result {
            Ok(result) => json!({ "jsonrpc": "2.0", "id": id, "result": result }),
            Err((code, message)) => failure(id, code, &message),
        })
    }

    fn initialize(&self, params: &Json) -> Json {
        let requested = params["protocolVersion"].as_str().unwrap_or_default();
        let version = PROTOCOL_VERSIONS
            .iter()
            .find(|v| **v == requested)
            .unwrap_or(&PROTOCOL_VERSIONS[0]);

        let mut result = json!({
            "protocolVersion": version,
            "capabilities": { "tools": { "listChanged": false } },
            "serverInfo": { "name": self.config.name, "version": env!("CARGO_PKG_VERSION") },
        });
        if let Some(instructions) = &self.config.instructions {
            result["instructions"] = json!(instructions);
        }
        result
    }

    async fn call(&self, caller: &Caller, params: &Json) -> Result<Option<Json>, (i64, String)> {
        let name = params["name"]
            .as_str()
            .ok_or((-32602, "tools/call needs a name".to_owned()))?;
        let empty = Map::new();
        let arguments = match &params["arguments"] {
            Json::Null => &empty,
            Json::Object(arguments) => arguments,
            _ => return Err((-32602, "arguments must be an object".to_owned())),
        };

        let catalog = self.catalog.load_full();
        if let Some(tool) = catalog.listed().iter().find(|tool| tool.name == name) {
            return Ok(self.run(caller, tool, arguments).await);
        }
        if catalog.hidden().is_empty() {
            return Err((-32602, format!("unknown tool {name}")));
        }

        match name {
            SEARCH => Ok(Some(match catalog.search(arguments) {
                Ok(found) => tool_result(found, &[], false),
                Err(error) => tool_error(&error),
            })),
            EXECUTE => {
                if let Some(unknown) = arguments
                    .keys()
                    .find(|key| !["name", "arguments"].contains(&key.as_str()))
                {
                    return Ok(Some(tool_error(&format!(
                        "unknown argument {unknown}; the tool's own arguments go in arguments"
                    ))));
                }
                let Some(target) = arguments.get("name").and_then(Json::as_str) else {
                    return Ok(Some(tool_error("execute needs the name of a tool")));
                };
                let inner = match arguments.get("arguments") {
                    None | Some(Json::Null) => &empty,
                    Some(Json::Object(inner)) => inner,
                    Some(_) => return Ok(Some(tool_error("arguments must be an object"))),
                };
                match catalog.executable(target) {
                    Ok(tool) => Ok(self.run(caller, tool, inner).await),
                    Err(error) => Ok(Some(tool_error(&error))),
                }
            }
            _ if catalog.hidden().iter().any(|tool| tool.name == name) => Err((
                -32602,
                format!("{name} is not a top-level tool; run it with {EXECUTE}"),
            )),
            _ => Err((-32602, format!("unknown tool {name}"))),
        }
    }

    async fn run(
        &self,
        caller: &Caller,
        tool: &Tool,
        arguments: &Map<String, Json>,
    ) -> Option<Json> {
        let variables = match tool.variables(arguments) {
            Ok(variables) => variables,
            Err(error) => return Some(tool_error(&error)),
        };

        let (status, body) = match self
            .graphql(caller, &tool.document, &tool.operation_name, &variables)
            .await
        {
            Ok(response) => response,
            Err(error) => {
                return Some(tool_error(&format!("the graph did not answer: {error}")));
            }
        };
        if status == 401 || unauthenticated(&body) {
            self.verified.invalidate(&caller.token).await;
            return None;
        }

        let errors: Vec<String> = body["errors"]
            .as_array()
            .map(|errors| {
                errors
                    .iter()
                    .map(|error| {
                        let message = error["message"].as_str().unwrap_or("error");
                        match error["extensions"]["code"].as_str() {
                            Some(code) => format!("{code}: {message}"),
                            None => message.to_owned(),
                        }
                    })
                    .collect()
            })
            .unwrap_or_default();
        let data = body.get("data").cloned().unwrap_or(Json::Null);
        if data.is_null() {
            let message = if errors.is_empty() {
                format!("the graph answered {status} with no data")
            } else {
                errors.join("\n")
            };
            return Some(tool_error(&message));
        }

        let narrowed = tool.narrow(data);
        let failed = !errors.is_empty() && only_nulls(&narrowed);
        Some(tool_result(narrowed, &errors, failed))
    }
}

fn tool_result(value: Json, errors: &[String], failed: bool) -> Json {
    let structured = match value {
        Json::Object(_) => value,
        other => json!({ "result": other }),
    };
    let mut text = serde_json::to_string_pretty(&structured).unwrap_or_default();
    if !errors.is_empty() {
        text.push_str("\n\nerrors:\n");
        text.push_str(&errors.join("\n"));
    }
    json!({
        "content": [{ "type": "text", "text": text }],
        "structuredContent": structured,
        "isError": failed,
    })
}

fn only_nulls(value: &Json) -> bool {
    match value {
        Json::Null => true,
        Json::Object(fields) => fields.values().all(only_nulls),
        _ => false,
    }
}

fn unauthenticated(body: &Json) -> bool {
    body["errors"].as_array().is_some_and(|errors| {
        errors
            .iter()
            .any(|error| error["extensions"]["code"] == "UNAUTHENTICATED")
    })
}

fn tool_error(message: &str) -> Json {
    json!({
        "content": [{ "type": "text", "text": message }],
        "isError": true,
    })
}

fn failure(id: Json, code: i64, message: &str) -> Json {
    json!({
        "jsonrpc": "2.0",
        "id": id,
        "error": { "code": code, "message": message },
    })
}

fn json_response(status: StatusCode, body: &Json) -> Response {
    Response::builder(status)
        .header(CONTENT_TYPE, "application/json")
        .body(body.to_string())
}

fn plain(status: StatusCode, message: &'static str) -> Response {
    Response::builder(status)
        .header(CONTENT_TYPE, "text/plain")
        .body(message)
}
