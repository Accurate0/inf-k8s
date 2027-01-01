pub mod catalog;
mod directive;
mod operation;
mod schema;

use std::collections::{HashMap, HashSet};

use hive_router::graphql_tools::{
    parser::{query, schema as sdl},
    static_graphql,
    validation::{rules::default_rules_validation_plan, validate::validate},
};
use serde_json::{Map, Value as Json, json};

use directive::QueryValue;
use operation::{Directive, Operation};
use schema::Types;

pub const DIRECTIVE: &str = "mcpTool";

#[derive(Clone, Debug, PartialEq)]
pub struct Tool {
    pub name: String,
    pub title: Option<String>,
    pub description: String,
    pub operation_name: String,
    pub document: String,
    pub input_schema: Json,
    pub annotations: Json,
    pub path: Vec<String>,
    pub args: Vec<Arg>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Arg {
    pub variable: String,
    pub name: String,
    pub hidden: bool,
    pub default: Option<Json>,
}

pub fn load(
    operations: &str,
    supergraph: &static_graphql::schema::Document,
) -> Result<Vec<Tool>, String> {
    let document = query::parse_query::<String>(operations)
        .map_err(|error| format!("cannot parse the mcp operations: {error}"))?
        .into_static();
    let supergraph = &with_builtin_scalars(supergraph);
    let types = Types::new(supergraph);

    let fragments: HashMap<String, static_graphql::query::FragmentDefinition> = document
        .definitions
        .iter()
        .filter_map(|definition| match definition {
            query::Definition::Fragment(fragment) => {
                Some((fragment.name.clone(), fragment.clone()))
            }
            query::Definition::Operation(_) => None,
        })
        .collect();

    let mut tools = Vec::new();
    let mut names = HashSet::new();
    for definition in &document.definitions {
        let query::Definition::Operation(operation) = definition else {
            continue;
        };
        let Some(directive) = operation::directives(operation)
            .iter()
            .find(|d| d.name == DIRECTIVE)
        else {
            continue;
        };
        let operation_name = operation::name(operation)
            .ok_or("an @mcpTool operation needs a name")?
            .to_owned();
        let tool = tool(
            operation,
            directive,
            &operation_name,
            &fragments,
            &types,
            supergraph,
        )
        .map_err(|error| format!("tool {operation_name}: {error}"))?;
        if !names.insert(tool.name.clone()) {
            return Err(format!("two tools are named {}", tool.name));
        }
        tools.push(tool);
    }

    Ok(tools)
}

fn with_builtin_scalars(
    supergraph: &static_graphql::schema::Document,
) -> static_graphql::schema::Document {
    let declared: HashSet<&str> = supergraph
        .definitions
        .iter()
        .filter_map(|definition| match definition {
            sdl::Definition::TypeDefinition(sdl::TypeDefinition::Scalar(scalar)) => {
                Some(scalar.name.as_str())
            }
            _ => None,
        })
        .collect();
    let missing: String = ["Int", "Float", "String", "Boolean", "ID"]
        .iter()
        .filter(|name| !declared.contains(*name))
        .map(|name| format!("scalar {name}\n"))
        .collect();

    let mut document = supergraph.clone();
    if let Ok(builtins) = sdl::parse_schema::<String>(&missing) {
        document
            .definitions
            .extend(builtins.into_static().definitions);
    }
    document
}

fn tool(
    operation: &Operation,
    directive: &Directive,
    operation_name: &str,
    fragments: &HashMap<String, static_graphql::query::FragmentDefinition>,
    types: &Types,
    supergraph: &static_graphql::schema::Document,
) -> Result<Tool, String> {
    let arguments: HashMap<&str, &QueryValue> = directive
        .arguments
        .iter()
        .map(|(name, value)| (name.as_str(), value))
        .collect();
    let known = [
        "name",
        "title",
        "description",
        "path",
        "readOnly",
        "destructive",
        "idempotent",
        "openWorld",
        "args",
    ];
    if let Some(unknown) = arguments.keys().find(|name| !known.contains(name)) {
        return Err(format!("unknown @mcpTool argument {unknown}"));
    }

    let string = |key: &str| -> Result<Option<String>, String> {
        match arguments.get(key) {
            None | Some(query::Value::Null) => Ok(None),
            Some(query::Value::String(value)) => Ok(Some(value.clone())),
            Some(_) => Err(format!("@mcpTool {key} must be a string")),
        }
    };
    let flag = |key: &str| -> Result<Option<bool>, String> {
        match arguments.get(key) {
            None | Some(query::Value::Null) => Ok(None),
            Some(query::Value::Boolean(value)) => Ok(Some(*value)),
            Some(_) => Err(format!("@mcpTool {key} must be a boolean")),
        }
    };

    let name = string("name")?.ok_or("@mcpTool needs a name")?;
    if name.is_empty()
        || name.len() > 64
        || !name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err(format!(
            "tool name {name:?} must be 1-64 letters, digits, _ or -"
        ));
    }
    let description = string("description")?.ok_or("@mcpTool needs a description")?;

    let mutation = matches!(operation, query::OperationDefinition::Mutation(_));
    if matches!(operation, query::OperationDefinition::Subscription(_)) {
        return Err("subscriptions cannot be tools".to_owned());
    }
    let read_only = flag("readOnly")?.unwrap_or(!mutation);
    if read_only && mutation {
        return Err("a mutation cannot be readOnly".to_owned());
    }
    let mut annotations = Map::new();
    annotations.insert("readOnlyHint".to_owned(), json!(read_only));
    if !read_only {
        annotations.insert(
            "destructiveHint".to_owned(),
            json!(flag("destructive")?.unwrap_or(false)),
        );
        annotations.insert(
            "idempotentHint".to_owned(),
            json!(flag("idempotent")?.unwrap_or(false)),
        );
    }
    annotations.insert(
        "openWorldHint".to_owned(),
        json!(flag("openWorld")?.unwrap_or(false)),
    );
    let title = string("title")?;
    if let Some(title) = &title {
        annotations.insert("title".to_owned(), json!(title));
    }

    let path = string("path")?
        .map(|path| path.split('.').map(str::to_owned).collect())
        .unwrap_or_default();
    let overrides = directive::overrides(arguments.get("args").copied())?;

    let variables = operation::variables(operation);
    if let Some(unknown) = overrides
        .keys()
        .find(|name| !variables.iter().any(|v| &v.name == *name))
    {
        return Err(format!(
            "args names ${unknown}, which the operation does not declare"
        ));
    }

    let mut properties = Map::new();
    let mut required = Vec::new();
    let mut args = Vec::new();
    for variable in variables {
        let custom = overrides.get(&variable.name);
        let name = custom
            .and_then(|o| o.name.clone())
            .unwrap_or_else(|| variable.name.clone());
        let hidden = custom.is_some_and(|o| o.hidden);
        let default = custom
            .and_then(|o| o.default.clone())
            .or_else(|| variable.default_value.as_ref().map(directive::json_value));
        let non_null = matches!(variable.var_type, query::Type::NonNullType(_));
        if hidden && non_null && default.is_none() {
            return Err(format!(
                "${} is required, so hiding it needs a default",
                variable.name
            ));
        }

        if !hidden {
            let mut property = types.schema(&variable.var_type, 0)?;
            if let Some(object) = property.as_object_mut() {
                if let Some(description) = custom.and_then(|o| o.description.clone()) {
                    object.insert("description".to_owned(), json!(description));
                }
                if let Some(default) = &default {
                    object.insert("default".to_owned(), default.clone());
                }
            }
            if properties.insert(name.clone(), property).is_some() {
                return Err(format!("two arguments are named {name}"));
            }
            if non_null && default.is_none() {
                required.push(json!(name));
            }
        }

        args.push(Arg {
            variable: variable.name.clone(),
            name,
            hidden,
            default,
        });
    }

    let mut input_schema = json!({
        "type": "object",
        "properties": properties,
        "additionalProperties": false,
    });
    if !required.is_empty() {
        input_schema["required"] = Json::Array(required);
    }

    let document = operation::executable(operation, fragments)?;
    let parsed = query::parse_query::<String>(&document)
        .map_err(|error| format!("stripped operation does not parse: {error}"))?
        .into_static();
    let errors = validate(supergraph, &parsed, &default_rules_validation_plan());
    if !errors.is_empty() {
        let messages: Vec<_> = errors.iter().map(|error| error.message.clone()).collect();
        return Err(messages.join("; "));
    }

    Ok(Tool {
        name,
        title,
        description,
        operation_name: operation_name.to_owned(),
        document,
        input_schema,
        annotations: Json::Object(annotations),
        path,
        args,
    })
}

impl Tool {
    pub fn variables(&self, arguments: &Map<String, Json>) -> Result<Map<String, Json>, String> {
        let names: HashSet<&str> = self
            .args
            .iter()
            .filter(|arg| !arg.hidden)
            .map(|arg| arg.name.as_str())
            .collect();
        if let Some(unknown) = arguments.keys().find(|key| !names.contains(key.as_str())) {
            return Err(format!("unknown argument {unknown}"));
        }

        let mut variables = Map::new();
        for arg in &self.args {
            let value = if arg.hidden {
                arg.default.clone()
            } else {
                arguments
                    .get(&arg.name)
                    .cloned()
                    .or_else(|| arg.default.clone())
            };
            if let Some(value) = value {
                variables.insert(arg.variable.clone(), value);
            }
        }
        Ok(variables)
    }

    pub fn narrow(&self, data: Json) -> Json {
        self.path.iter().fold(data, |value, key| match value {
            Json::Object(mut object) => object.remove(key).unwrap_or(Json::Null),
            other => other,
        })
    }
}

#[cfg(test)]
mod tests {
    use hive_router::graphql_tools::parser::schema::parse_schema;
    use serde_json::json;

    use super::{catalog::Catalog, load};

    fn supergraph(sdl: &str) -> hive_router::graphql_tools::static_graphql::schema::Document {
        parse_schema::<String>(sdl).unwrap().into_static()
    }

    const SDL: &str = r#"
        type Query { task(ref: String!): Task tasks(filter: Filter!, first: Int = 50): [Task!]! }
        type Mutation { move(ref: String!, status: Status!): Task }
        type Task { ref: String! title: String! status: Status! }
        "Which tasks to return."
        input Filter { board: String! status: [Status!] "Free text." search: String }
        enum Status { TODO DONE }
    "#;

    #[test]
    fn the_committed_tools_fit_the_committed_supergraph() {
        let root = env!("CARGO_MANIFEST_DIR");
        let operations = std::fs::read_to_string(format!("{root}/supergraph/mcp.graphql")).unwrap();
        let sdl = std::fs::read_to_string(format!("{root}/supergraph/supergraph.graphql")).unwrap();

        let tools = load(&operations, &supergraph(&sdl)).unwrap();
        let config =
            std::fs::read_to_string(format!("{root}/supergraph/router.base.yaml")).unwrap();
        let config: serde_yaml::Value = serde_yaml::from_str(&config).unwrap();
        let top_level: Vec<String> =
            serde_yaml::from_value(config["plugins"]["mcp"]["config"]["top_level"].clone())
                .unwrap();

        let catalog = Catalog::new(tools, &top_level).unwrap();
        assert!(!catalog.listed().is_empty());
        assert!(!catalog.hidden().is_empty());
        assert!(catalog.missing().is_empty(), "{:?}", catalog.missing());
    }

    #[test]
    fn only_tagged_operations_become_tools() {
        let tools = load(
            r#"
            query Hidden { task(ref: "x") { ref } }
            fragment Bits on Task { ref title }
            query Show($ref: String!) @mcpTool(name: "show", description: "One task.", path: "task", args: {ref: {name: "id", description: "Like k8s-1."}}) {
              task(ref: $ref) { ...Bits }
            }
            "#,
            &supergraph(SDL),
        )
        .unwrap();

        assert_eq!(tools.len(), 1);
        let show = &tools[0];
        assert_eq!(show.name, "show");
        assert_eq!(show.annotations["readOnlyHint"], true);
        assert_eq!(show.path, vec!["task"]);
        assert!(!show.document.contains("mcpTool"));
        assert!(show.document.contains("fragment Bits"));
        assert_eq!(
            show.input_schema,
            json!({
                "type": "object",
                "properties": { "id": { "type": "string", "description": "Like k8s-1." } },
                "additionalProperties": false,
                "required": ["id"],
            })
        );

        let arguments = json!({ "id": "k8s-1" });
        assert_eq!(
            show.variables(arguments.as_object().unwrap()).unwrap(),
            *json!({ "ref": "k8s-1" }).as_object().unwrap()
        );
        assert!(
            show.variables(json!({ "ref": "k8s-1" }).as_object().unwrap())
                .is_err()
        );
        assert_eq!(
            show.narrow(json!({ "task": { "ref": "k8s-1" } })),
            json!({ "ref": "k8s-1" })
        );
    }

    #[test]
    fn inputs_follow_the_schema_and_hidden_arguments_take_their_default() {
        let tools = load(
            r#"
            query List($filter: Filter!, $first: Int) @mcpTool(name: "list", description: "Tasks.", args: {first: {hidden: true, default: 10}}) {
              tasks(filter: $filter, first: $first) { ref }
            }
            mutation Move($ref: String!, $status: Status!) @mcpTool(name: "move", description: "Moves.", idempotent: true) {
              move(ref: $ref, status: $status) { ref }
            }
            "#,
            &supergraph(SDL),
        )
        .unwrap();

        let list = &tools[0];
        assert_eq!(
            list.input_schema["properties"]["filter"],
            json!({
                "type": "object",
                "description": "Which tasks to return.",
                "properties": {
                    "board": { "type": "string" },
                    "status": { "type": "array", "items": { "type": "string", "enum": ["TODO", "DONE"] } },
                    "search": { "type": "string", "description": "Free text." },
                },
                "additionalProperties": false,
                "required": ["board"],
            })
        );
        assert!(list.input_schema["properties"].get("first").is_none());
        assert_eq!(
            list.variables(json!({ "filter": { "board": "k8s" } }).as_object().unwrap())
                .unwrap()["first"],
            json!(10)
        );

        let annotations = &tools[1].annotations;
        assert_eq!(annotations["readOnlyHint"], false);
        assert_eq!(annotations["idempotentHint"], true);
        assert_eq!(annotations["destructiveHint"], false);
    }

    #[test]
    fn mistakes_are_refused() {
        let refused = |operations: &str| load(operations, &supergraph(SDL)).unwrap_err();

        assert!(
            refused(r#"query A @mcpTool(name: "a") { task(ref: "x") { ref } }"#)
                .contains("description")
        );
        assert!(
            refused(
                r#"query A @mcpTool(name: "a b", description: "d") { task(ref: "x") { ref } }"#
            )
            .contains("letters")
        );
        assert!(
            refused(r#"query A @mcpTool(name: "a", description: "d") { task(ref: "x") { nope } }"#)
                .contains("nope")
        );
        assert!(refused(r#"query A @mcpTool(name: "a", description: "d", color: "red") { task(ref: "x") { ref } }"#).contains("color"));
        assert!(refused(r#"query A($ref: String!) @mcpTool(name: "a", description: "d", args: {ref: {hidden: true}}) { task(ref: $ref) { ref } }"#).contains("default"));
        assert!(refused(r#"query A @mcpTool(name: "a", description: "d", args: {nope: {}}) { task(ref: "x") { ref } }"#).contains("$nope"));
        assert!(refused(r#"mutation A($ref: String!, $status: Status!) @mcpTool(name: "a", description: "d", readOnly: true) { move(ref: $ref, status: $status) { ref } }"#).contains("readOnly"));
        assert!(
            refused(
                r#"query A @mcpTool(name: "a", description: "d") { task(ref: "x") { ref } }
               query B @mcpTool(name: "a", description: "d") { task(ref: "y") { ref } }"#
            )
            .contains("two tools")
        );
    }
}
