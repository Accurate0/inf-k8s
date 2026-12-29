use std::collections::HashMap;

use hive_router::graphql_tools::{parser::query, static_graphql};

use super::DIRECTIVE;

pub type Operation = static_graphql::query::OperationDefinition;
pub type Directive = static_graphql::query::Directive;

pub fn directives(operation: &Operation) -> &[Directive] {
    match operation {
        query::OperationDefinition::Query(q) => &q.directives,
        query::OperationDefinition::Mutation(m) => &m.directives,
        query::OperationDefinition::Subscription(s) => &s.directives,
        query::OperationDefinition::SelectionSet(_) => &[],
    }
}

pub fn name(operation: &Operation) -> Option<&str> {
    match operation {
        query::OperationDefinition::Query(q) => q.name.as_deref(),
        query::OperationDefinition::Mutation(m) => m.name.as_deref(),
        query::OperationDefinition::Subscription(s) => s.name.as_deref(),
        query::OperationDefinition::SelectionSet(_) => None,
    }
}

pub fn variables(operation: &Operation) -> &[static_graphql::query::VariableDefinition] {
    match operation {
        query::OperationDefinition::Query(q) => &q.variable_definitions,
        query::OperationDefinition::Mutation(m) => &m.variable_definitions,
        query::OperationDefinition::Subscription(s) => &s.variable_definitions,
        query::OperationDefinition::SelectionSet(_) => &[],
    }
}

pub fn executable(
    operation: &Operation,
    fragments: &HashMap<String, static_graphql::query::FragmentDefinition>,
) -> Result<String, String> {
    let mut stripped = operation.clone();
    match &mut stripped {
        query::OperationDefinition::Query(q) => q.directives.retain(|d| d.name != DIRECTIVE),
        query::OperationDefinition::Mutation(m) => m.directives.retain(|d| d.name != DIRECTIVE),
        query::OperationDefinition::Subscription(s) => s.directives.retain(|d| d.name != DIRECTIVE),
        query::OperationDefinition::SelectionSet(_) => {}
    }

    let selection = match operation {
        query::OperationDefinition::Query(q) => &q.selection_set,
        query::OperationDefinition::Mutation(m) => &m.selection_set,
        query::OperationDefinition::Subscription(s) => &s.selection_set,
        query::OperationDefinition::SelectionSet(s) => s,
    };

    let mut used = Vec::new();
    let mut pending = vec![selection.clone()];
    while let Some(set) = pending.pop() {
        for item in set.items {
            match item {
                query::Selection::Field(field) => pending.push(field.selection_set),
                query::Selection::InlineFragment(inline) => pending.push(inline.selection_set),
                query::Selection::FragmentSpread(spread) => {
                    if used.contains(&spread.fragment_name) {
                        continue;
                    }
                    let fragment = fragments
                        .get(&spread.fragment_name)
                        .ok_or_else(|| format!("unknown fragment {}", spread.fragment_name))?;
                    used.push(spread.fragment_name.clone());
                    pending.push(fragment.selection_set.clone());
                }
            }
        }
    }

    let mut document = static_graphql::query::Document {
        definitions: vec![query::Definition::Operation(stripped)],
    };
    for name in used {
        document
            .definitions
            .push(query::Definition::Fragment(fragments[&name].clone()));
    }
    Ok(document.to_string())
}
