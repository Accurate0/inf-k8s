use std::collections::HashMap;

use hive_router::graphql_tools::{
    parser::{query, schema},
    static_graphql,
};
use serde_json::{Map, Value as Json, json};

pub struct Types<'a> {
    inputs: HashMap<&'a str, &'a static_graphql::schema::InputObjectType>,
    enums: HashMap<&'a str, &'a static_graphql::schema::EnumType>,
    scalars: HashMap<&'a str, &'a static_graphql::schema::ScalarType>,
}

const MAX_DEPTH: usize = 8;

impl<'a> Types<'a> {
    pub fn new(supergraph: &'a static_graphql::schema::Document) -> Self {
        let mut types = Self {
            inputs: HashMap::new(),
            enums: HashMap::new(),
            scalars: HashMap::new(),
        };
        for definition in &supergraph.definitions {
            if let schema::Definition::TypeDefinition(definition) = definition {
                match definition {
                    schema::TypeDefinition::InputObject(input) => {
                        types.inputs.insert(&input.name, input);
                    }
                    schema::TypeDefinition::Enum(e) => {
                        types.enums.insert(&e.name, e);
                    }
                    schema::TypeDefinition::Scalar(scalar) => {
                        types.scalars.insert(&scalar.name, scalar);
                    }
                    _ => {}
                }
            }
        }
        types
    }

    pub fn schema(&self, kind: &static_graphql::query::Type, depth: usize) -> Result<Json, String> {
        match kind {
            query::Type::NonNullType(inner) => self.schema(inner, depth),
            query::Type::ListType(inner) => Ok(json!({
                "type": "array",
                "items": self.schema(inner, depth)?,
            })),
            query::Type::NamedType(name) => self.named(name, depth),
        }
    }

    fn input_schema(
        &self,
        kind: &static_graphql::schema::Type,
        depth: usize,
    ) -> Result<Json, String> {
        match kind {
            schema::Type::NonNullType(inner) => self.input_schema(inner, depth),
            schema::Type::ListType(inner) => Ok(json!({
                "type": "array",
                "items": self.input_schema(inner, depth)?,
            })),
            schema::Type::NamedType(name) => self.named(name, depth),
        }
    }

    fn named(&self, name: &str, depth: usize) -> Result<Json, String> {
        match name {
            "Int" => return Ok(json!({ "type": "integer" })),
            "Float" => return Ok(json!({ "type": "number" })),
            "String" | "ID" => return Ok(json!({ "type": "string" })),
            "Boolean" => return Ok(json!({ "type": "boolean" })),
            _ => {}
        }

        if let Some(e) = self.enums.get(name) {
            let mut schema = json!({
                "type": "string",
                "enum": e.values.iter().map(|v| v.name.clone()).collect::<Vec<_>>(),
            });
            if let Some(description) = &e.description {
                schema["description"] = json!(description);
            }
            return Ok(schema);
        }

        if let Some(scalar) = self.scalars.get(name) {
            let mut schema = json!({});
            schema["description"] = json!(
                scalar
                    .description
                    .clone()
                    .unwrap_or_else(|| format!("a {name}"))
            );
            return Ok(schema);
        }

        let input = self
            .inputs
            .get(name)
            .ok_or_else(|| format!("unknown input type {name}"))?;
        if depth >= MAX_DEPTH {
            return Ok(json!({ "type": "object", "description": format!("a {name}") }));
        }

        let mut properties = Map::new();
        let mut required = Vec::new();
        for field in &input.fields {
            let mut property = self.input_schema(&field.value_type, depth + 1)?;
            if let Some(object) = property.as_object_mut() {
                if let Some(description) = &field.description {
                    object.insert("description".to_owned(), json!(description));
                }
                if let Some(default) = &field.default_value {
                    object.insert("default".to_owned(), schema_json(default));
                }
            }
            if matches!(field.value_type, schema::Type::NonNullType(_))
                && field.default_value.is_none()
            {
                required.push(json!(field.name));
            }
            properties.insert(field.name.clone(), property);
        }

        let mut schema = json!({
            "type": "object",
            "properties": properties,
            "additionalProperties": false,
        });
        if !required.is_empty() {
            schema["required"] = Json::Array(required);
        }
        if let Some(description) = &input.description {
            schema["description"] = json!(description);
        }
        Ok(schema)
    }
}

fn schema_json(value: &static_graphql::schema::Value) -> Json {
    match value {
        schema::Value::Variable(name) => json!(format!("${name}")),
        schema::Value::Int(number) => number.as_i64().map_or(Json::Null, |n| json!(n)),
        schema::Value::Float(number) => json!(number),
        schema::Value::String(text) => json!(text),
        schema::Value::Boolean(flag) => json!(flag),
        schema::Value::Null => Json::Null,
        schema::Value::Enum(name) => json!(name),
        schema::Value::List(items) => Json::Array(items.iter().map(schema_json).collect()),
        schema::Value::Object(fields) => Json::Object(
            fields
                .iter()
                .map(|(key, value)| (key.clone(), schema_json(value)))
                .collect(),
        ),
    }
}
