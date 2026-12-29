use std::collections::BTreeMap;

use hive_router::graphql_tools::{parser::query, static_graphql};
use serde_json::{Value as Json, json};

pub type QueryValue = static_graphql::query::Value;

#[derive(Default)]
pub struct Overrides {
    pub name: Option<String>,
    pub description: Option<String>,
    pub hidden: bool,
    pub default: Option<Json>,
}

pub fn overrides(value: Option<&QueryValue>) -> Result<BTreeMap<String, Overrides>, String> {
    let entries = match value {
        None | Some(query::Value::Null) => return Ok(BTreeMap::new()),
        Some(query::Value::Object(entries)) => entries,
        Some(_) => return Err("@mcpTool args must be an object keyed by variable name".to_owned()),
    };

    let mut overrides = BTreeMap::new();
    for (variable, value) in entries {
        let query::Value::Object(fields) = value else {
            return Err(format!("args.{variable} must be an object"));
        };
        let mut entry = Overrides::default();
        for (key, value) in fields {
            match (key.as_str(), value) {
                ("name", query::Value::String(name)) => entry.name = Some(name.clone()),
                ("description", query::Value::String(text)) => {
                    entry.description = Some(text.clone());
                }
                ("hidden", query::Value::Boolean(hidden)) => entry.hidden = *hidden,
                ("default", value) => entry.default = Some(json_value(value)),
                (key, _) => {
                    return Err(format!(
                        "args.{variable}.{key} is not one of name, description, hidden or default, or has the wrong type"
                    ));
                }
            }
        }
        overrides.insert(variable.clone(), entry);
    }
    Ok(overrides)
}

pub fn json_value(value: &QueryValue) -> Json {
    match value {
        query::Value::Variable(name) => json!(format!("${name}")),
        query::Value::Int(number) => number.as_i64().map_or(Json::Null, |n| json!(n)),
        query::Value::Float(number) => json!(number),
        query::Value::String(text) => json!(text),
        query::Value::Boolean(flag) => json!(flag),
        query::Value::Null => Json::Null,
        query::Value::Enum(name) => json!(name),
        query::Value::List(items) => Json::Array(items.iter().map(json_value).collect()),
        query::Value::Object(fields) => Json::Object(
            fields
                .iter()
                .map(|(key, value)| (key.clone(), json_value(value)))
                .collect(),
        ),
    }
}
