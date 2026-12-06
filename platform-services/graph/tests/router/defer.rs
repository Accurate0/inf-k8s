use insta::assert_yaml_snapshot;
use serde_json::Value;

use crate::setup::Stack;

const LEGACY: &str = "multipart/mixed;deferSpec=20220824, application/json";

fn query_fields(part: &Value) -> Vec<String> {
    let types = part["incremental"][0]["data"]["__schema"]["types"]
        .as_array()
        .unwrap();
    types.iter().find(|ty| ty["name"] == "Query").unwrap()["fields"]
        .as_array()
        .unwrap()
        .iter()
        .map(|field| field["name"].as_str().unwrap().to_owned())
        .collect()
}

#[tokio::test(flavor = "multi_thread")]
async fn deferred_fragments_arrive_in_later_parts() {
    let stack = Stack::spawn().await;

    let response = stack
        .multipart(
            Some(&stack.user()),
            "{ whoami ... @defer(label: \"slow\") { slow(ms: 50) } }",
            LEGACY,
        )
        .await;
    assert_eq!(response.status, 200);
    assert!(
        response.content_type.starts_with("multipart/mixed"),
        "{}",
        response.content_type
    );
    assert_yaml_snapshot!(response.bodies());
}

#[tokio::test(flavor = "multi_thread")]
async fn a_denied_subgraph_fails_only_its_fragment() {
    let stack = Stack::spawn().await;

    let response = stack
        .multipart(
            Some(&stack.user()),
            "{ whoami ... @defer(label: \"secret\") { secret } }",
            LEGACY,
        )
        .await;
    assert_eq!(response.status, 200);
    assert_yaml_snapshot!(response.bodies());
}

#[tokio::test(flavor = "multi_thread")]
async fn json_only_clients_cannot_take_deferred_parts() {
    let stack = Stack::spawn().await;

    let response = stack
        .multipart(
            Some(&stack.user()),
            "{ whoami ... @defer { slow(ms: 1) } }",
            "application/json",
        )
        .await;
    assert_eq!(response.status, 406);
    assert_eq!(
        response.parts[0]["errors"][0]["extensions"]["code"],
        "DEFER_TRANSPORT_NOT_SUPPORTED"
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn deferred_introspection_is_pruned_like_the_primary_part() {
    let stack = Stack::spawn().await;
    let query = "{ whoami ... @defer { __schema { types { name fields { name } } } } }";

    let user = stack.multipart(Some(&stack.user()), query, LEGACY).await;
    assert!(!query_fields(&user.parts[1]).contains(&"secret".to_owned()));

    let tester = stack.multipart(Some(&stack.tester()), query, LEGACY).await;
    assert!(query_fields(&tester.parts[1]).contains(&"secret".to_owned()));
}

#[tokio::test(flavor = "multi_thread")]
async fn deferred_operations_pay_their_estimate() {
    const THINGS: &str = r#"{ whoami ... @defer { a: node(id: "open:thing:1") { id } b: node(id: "open:thing:2") { id } } }"#;
    let stack = Stack::spawn_with_budget(1).await;
    let token = stack.user();

    let first = stack.multipart(Some(&token), THINGS, LEGACY).await;
    assert_eq!(first.status, 200, "{:?}", first.parts);
    let diagnostics = &first.parts[0]["extensions"]["diagnostics"];
    assert_eq!(diagnostics["partial"], true, "{diagnostics}");
    assert!(
        diagnostics["cost"]["estimated"].as_u64().unwrap() > 1,
        "{diagnostics}"
    );

    let limited = stack.multipart(Some(&token), THINGS, LEGACY).await;
    assert_eq!(limited.status, 429, "{:?}", limited.parts);
}
