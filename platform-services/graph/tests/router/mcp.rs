use reqwest::Method;
use serde_json::{Value, json};

use crate::setup::Stack;

fn rpc(id: u64, method: &str, params: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params })
}

#[tokio::test]
async fn the_resource_names_its_authorization_server() {
    let stack = Stack::spawn().await;

    for path in [
        "/.well-known/oauth-protected-resource",
        "/.well-known/oauth-protected-resource/v1/mcp",
    ] {
        let (status, text) = stack.get_text(path).await;
        assert_eq!(status, 200, "{path}");

        let metadata: Value = serde_json::from_str(&text).unwrap();
        assert_eq!(metadata["resource"], "https://graph.ortzi.test/v1/mcp");
        assert_eq!(metadata["authorization_servers"], json!([stack.issuer()]));
        assert_eq!(metadata["bearer_methods_supported"], json!(["header"]));
    }
}

#[tokio::test]
async fn callers_without_a_valid_token_are_challenged() {
    let stack = Stack::spawn().await;
    let initialize = rpc(1, "initialize", json!({ "protocolVersion": "2025-06-18" }));

    for token in [None, Some(stack.forged())] {
        let (status, challenge, _) = stack
            .mcp(Method::POST, token.as_deref(), initialize.clone())
            .await;
        assert_eq!(status, 401);

        let challenge = challenge.unwrap();
        assert!(challenge.starts_with("Bearer "), "{challenge}");
        assert!(
            challenge.contains(
                "resource_metadata=\"https://graph.ortzi.test/.well-known/oauth-protected-resource/v1/mcp\""
            ),
            "{challenge}"
        );
    }
}

#[tokio::test]
async fn only_top_level_tools_are_listed() {
    let stack = Stack::spawn().await;
    let token = stack.user();

    let (status, _, initialized) = stack
        .mcp(
            Method::POST,
            Some(&token),
            rpc(1, "initialize", json!({ "protocolVersion": "2025-06-18" })),
        )
        .await;
    assert_eq!(status, 200);
    assert_eq!(initialized["result"]["protocolVersion"], "2025-06-18");
    assert!(initialized["result"]["capabilities"]["tools"].is_object());

    let (status, _, _) = stack
        .mcp(
            Method::POST,
            Some(&token),
            json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }),
        )
        .await;
    assert_eq!(status, 202);

    let (_, _, listed) = stack
        .mcp(Method::POST, Some(&token), rpc(2, "tools/list", json!({})))
        .await;
    let tools = listed["result"]["tools"].as_array().unwrap();
    let names: Vec<&str> = tools
        .iter()
        .map(|tool| tool["name"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["whoami", "search", "execute"]);
    assert_eq!(tools[1]["annotations"]["readOnlyHint"], true);
    assert_eq!(tools[2]["annotations"]["readOnlyHint"], false);
}

#[tokio::test]
async fn search_finds_the_tools_that_are_not_listed() {
    let stack = Stack::spawn().await;
    let token = stack.user();

    let all = stack.call(&token, "search", json!({})).await;
    assert_eq!(
        all["result"]["structuredContent"],
        json!({
            "total": 2,
            "tools": [{ "name": "wait", "title": null }, { "name": "secret", "title": null }],
        })
    );

    let found = stack
        .call(&token, "search", json!({ "query": "waits" }))
        .await;
    let wait = &found["result"]["structuredContent"]["tools"][0];
    assert_eq!(wait["name"], "wait");
    assert_eq!(wait["annotations"]["readOnlyHint"], true);
    assert_eq!(
        wait["inputSchema"],
        json!({
            "type": "object",
            "properties": { "millis": { "type": "integer", "description": "How long." } },
            "additionalProperties": false,
            "required": ["millis"],
        })
    );
}

#[tokio::test]
async fn tools_run_their_operation_as_the_caller() {
    let stack = Stack::spawn().await;
    let token = stack.user();

    let whoami = stack.call(&token, "whoami", json!({})).await;
    assert_eq!(whoami["result"]["isError"], false);
    assert_eq!(
        whoami["result"]["structuredContent"],
        json!({ "result": "tester" })
    );

    let wait = stack.execute(&token, "wait", json!({ "millis": 1 })).await;
    assert_eq!(wait["result"]["structuredContent"], json!({ "slow": true }));
}

#[tokio::test]
async fn the_graph_still_decides_what_a_caller_may_see() {
    let stack = Stack::spawn().await;

    let user = stack.execute(&stack.user(), "secret", json!({})).await;
    assert_eq!(user["result"]["isError"], true, "{user}");

    let tester = stack.execute(&stack.tester(), "secret", json!({})).await;
    assert_eq!(
        tester["result"]["structuredContent"],
        json!({ "secret": "hunter2" })
    );
}

#[tokio::test]
async fn unknown_tools_and_arguments_are_refused() {
    let stack = Stack::spawn().await;
    let token = stack.user();

    let unknown = stack.call(&token, "NotATool", json!({})).await;
    assert!(
        unknown["error"].is_object() || unknown["result"]["isError"] == true,
        "{unknown}"
    );

    let hidden = stack.call(&token, "wait", json!({ "millis": 1 })).await;
    assert_eq!(hidden["error"]["code"], -32602, "{hidden}");
    assert!(
        hidden["error"]["message"]
            .as_str()
            .unwrap()
            .contains("execute")
    );

    for (tool, arguments) in [
        ("wait", json!({ "ms": 1 })),
        ("wait", json!("1")),
        ("whoami", json!({})),
        ("NotATool", json!({})),
    ] {
        let refused = stack.execute(&token, tool, arguments).await;
        assert_eq!(refused["result"]["isError"], true, "{refused}");
    }

    let (status, _, _) = stack.mcp(Method::GET, Some(&token), json!({})).await;
    assert_eq!(status, 405);
}
