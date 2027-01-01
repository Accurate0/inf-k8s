use serde_json::{Map, Value as Json, json};

use super::Tool;

pub const SEARCH: &str = "search";
pub const EXECUTE: &str = "execute";

const DEFAULT_LIMIT: u64 = 10;
const MAX_LIMIT: u64 = 50;
const MIN_PREFIX: usize = 3;
const FILLER: &[&str] = &[
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does", "for", "from", "how",
    "i", "in", "into", "is", "it", "its", "me", "my", "of", "on", "or", "that", "the", "this",
    "to", "was", "what", "when", "where", "which", "who", "with",
];

#[derive(Default)]
pub struct Catalog {
    listed: Vec<Tool>,
    hidden: Vec<Tool>,
    missing: Vec<String>,
}

impl Catalog {
    pub fn new(tools: Vec<Tool>, top_level: &[String]) -> Result<Self, String> {
        if top_level.is_empty() {
            return Ok(Self {
                listed: tools,
                ..Self::default()
            });
        }
        if let Some(tool) = tools
            .iter()
            .find(|tool| tool.name == SEARCH || tool.name == EXECUTE)
        {
            return Err(format!("the tool name {} is reserved", tool.name));
        }

        let (mut listed, hidden): (Vec<_>, Vec<_>) = tools
            .into_iter()
            .partition(|tool| top_level.contains(&tool.name));
        listed.sort_by_key(|tool| top_level.iter().position(|name| *name == tool.name));
        let missing = top_level
            .iter()
            .filter(|name| !listed.iter().any(|tool| tool.name == **name))
            .cloned()
            .collect();

        Ok(Self {
            listed,
            hidden,
            missing,
        })
    }

    pub fn listed(&self) -> &[Tool] {
        &self.listed
    }

    pub fn hidden(&self) -> &[Tool] {
        &self.hidden
    }

    pub fn missing(&self) -> &[String] {
        &self.missing
    }

    pub fn list(&self) -> Json {
        let mut tools: Vec<Json> = self.listed.iter().map(describe).collect();
        if !self.hidden.is_empty() {
            tools.push(self.search_tool());
            tools.push(execute_tool());
        }
        json!({ "tools": tools })
    }

    pub fn search(&self, arguments: &Map<String, Json>) -> Result<Json, String> {
        if let Some(unknown) = arguments
            .keys()
            .find(|key| !["query", "limit"].contains(&key.as_str()))
        {
            return Err(format!("unknown argument {unknown}"));
        }
        let query = match arguments.get("query") {
            None | Some(Json::Null) => "",
            Some(Json::String(query)) => query.trim(),
            Some(_) => return Err("query must be a string".to_owned()),
        };
        let limit = match arguments.get("limit") {
            None | Some(Json::Null) => DEFAULT_LIMIT,
            Some(limit) => limit
                .as_u64()
                .filter(|limit| (1..=MAX_LIMIT).contains(limit))
                .ok_or_else(|| format!("limit must be an integer from 1 to {MAX_LIMIT}"))?,
        };

        if query.is_empty() {
            let tools: Vec<Json> = self
                .hidden
                .iter()
                .map(|tool| json!({ "name": tool.name, "title": tool.title }))
                .collect();
            return Ok(json!({ "total": tools.len(), "tools": tools }));
        }

        let mut terms = words(query);
        terms.retain(|term| !FILLER.contains(&term.as_str()));
        let mut found: Vec<(u32, &Tool)> = self
            .hidden
            .iter()
            .map(|tool| (score(tool, query, &terms), tool))
            .filter(|(score, _)| *score > 0)
            .collect();
        found.sort_by_key(|(score, _)| std::cmp::Reverse(*score));

        let tools: Vec<Json> = found
            .iter()
            .take(limit as usize)
            .map(|(_, tool)| describe(tool))
            .collect();
        Ok(json!({ "total": found.len(), "tools": tools }))
    }

    pub fn executable(&self, name: &str) -> Result<&Tool, String> {
        if let Some(tool) = self.hidden.iter().find(|tool| tool.name == name) {
            return Ok(tool);
        }
        if name == SEARCH || name == EXECUTE || self.listed.iter().any(|tool| tool.name == name) {
            return Err(format!("{name} is a top-level tool; call it directly"));
        }
        Err(format!("unknown tool {name}; find tools with {SEARCH}"))
    }

    fn search_tool(&self) -> Json {
        let names: Vec<&str> = self.hidden.iter().map(|tool| tool.name.as_str()).collect();
        json!({
            "name": SEARCH,
            "title": "Search tools",
            "description": format!(
                "Finds tools that are not listed here and returns their descriptions and input schemas; run one with {EXECUTE}. Leave query out to list them all by name. Available: {}.",
                names.join(", ")
            ),
            "inputSchema": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "What the tool should do, or its name.",
                    },
                    "limit": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": MAX_LIMIT,
                        "default": DEFAULT_LIMIT,
                    },
                },
                "additionalProperties": false,
            },
            "annotations": {
                "title": "Search tools",
                "readOnlyHint": true,
                "openWorldHint": false,
            },
        })
    }
}

fn execute_tool() -> Json {
    json!({
        "name": EXECUTE,
        "title": "Run a tool",
        "description": format!(
            "Runs a tool found with {SEARCH}, by name, with arguments matching its inputSchema. Tools listed at the top level are called directly instead."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": { "type": "string", "description": "The tool's name." },
                "arguments": {
                    "type": "object",
                    "description": "The tool's arguments, as its inputSchema describes them.",
                },
            },
            "additionalProperties": false,
            "required": ["name"],
        },
        "annotations": {
            "title": "Run a tool",
            "readOnlyHint": false,
            "destructiveHint": true,
            "idempotentHint": false,
            "openWorldHint": false,
        },
    })
}

fn describe(tool: &Tool) -> Json {
    let mut entry = json!({
        "name": tool.name,
        "description": tool.description,
        "inputSchema": tool.input_schema,
        "annotations": tool.annotations,
    });
    if let Some(title) = &tool.title {
        entry["title"] = json!(title);
    }
    entry
}

fn words(text: &str) -> Vec<String> {
    text.split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .map(str::to_lowercase)
        .collect()
}

fn score(tool: &Tool, query: &str, terms: &[String]) -> u32 {
    if tool.name.eq_ignore_ascii_case(query) {
        return u32::MAX;
    }

    let name = words(&tool.name);
    let title = words(tool.title.as_deref().unwrap_or_default());
    let mut rest = words(&tool.description);
    rest.extend(tool.args.iter().flat_map(|arg| words(&arg.name)));

    terms
        .iter()
        .map(|term| {
            matched(&name, term, 12, 6) + matched(&title, term, 4, 2) + matched(&rest, term, 1, 1)
        })
        .sum()
}

fn matched(words: &[String], term: &str, exact: u32, prefix: u32) -> u32 {
    if words.iter().any(|word| word == term) {
        exact
    } else if term.chars().count() >= MIN_PREFIX && words.iter().any(|word| word.starts_with(term))
    {
        prefix
    } else {
        0
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{Value as Json, json};

    use super::{Catalog, Tool};

    fn tool(name: &str, title: &str, description: &str) -> Tool {
        Tool {
            name: name.to_owned(),
            title: Some(title.to_owned()),
            description: description.to_owned(),
            operation_name: name.to_owned(),
            document: String::new(),
            input_schema: json!({ "type": "object" }),
            annotations: json!({}),
            path: Vec::new(),
            args: Vec::new(),
        }
    }

    fn tools() -> Vec<Tool> {
        vec![
            tool("workflow_runs", "List runs", "Recent runs of a workflow."),
            tool("workflow_rerun", "Rerun a run", "Runs its jobs again."),
            tool("pages_tree", "List pages", "The table of contents."),
            tool("tasks_get", "Get tasks", "Tasks in full."),
            tool("tasks_list", "List tasks", "Tasks in board order."),
        ]
    }

    fn catalog(top_level: &[&str]) -> Catalog {
        let top_level: Vec<String> = top_level.iter().map(|name| name.to_string()).collect();
        Catalog::new(tools(), &top_level).unwrap()
    }

    fn names(result: &Json) -> Vec<&str> {
        result["tools"]
            .as_array()
            .unwrap()
            .iter()
            .map(|tool| tool["name"].as_str().unwrap())
            .collect()
    }

    fn search(arguments: Json) -> Result<Json, String> {
        catalog(&["tasks_list", "tasks_get"]).search(arguments.as_object().unwrap())
    }

    #[test]
    fn without_top_level_every_tool_is_listed() {
        let listed = catalog(&[]).list();
        assert_eq!(names(&listed).len(), 5);
        assert!(!names(&listed).contains(&"search"));
    }

    #[test]
    fn top_level_tools_come_first_in_config_order() {
        let catalog = catalog(&["tasks_list", "nope", "tasks_get"]);
        let listed = catalog.list();

        assert_eq!(
            names(&listed),
            ["tasks_list", "tasks_get", "search", "execute"]
        );
        assert_eq!(catalog.missing(), ["nope"]);

        let description = listed["tools"][2]["description"].as_str().unwrap();
        assert!(description.contains("workflow_runs, workflow_rerun, pages_tree"));
    }

    #[test]
    fn search_ranks_names_over_descriptions() {
        let found = search(json!({ "query": "Rerun workflow" })).unwrap();
        assert_eq!(names(&found), ["workflow_rerun", "workflow_runs"]);
        assert!(found["tools"][0]["inputSchema"].is_object());

        let exact = search(json!({ "query": "workflow_runs", "limit": 1 })).unwrap();
        assert_eq!(names(&exact), ["workflow_runs"]);
        assert_eq!(exact["total"], 2);

        let nothing = search(json!({ "query": "zebra" })).unwrap();
        assert_eq!(nothing, json!({ "total": 0, "tools": [] }));
    }

    #[test]
    fn filler_words_and_short_prefixes_match_nothing() {
        let found = search(json!({ "query": "what is in a table of contents" })).unwrap();
        assert_eq!(names(&found), ["pages_tree"]);

        for query in ["a", "the of", "wo"] {
            assert_eq!(search(json!({ "query": query })).unwrap()["total"], 0);
        }
        assert_eq!(search(json!({ "query": "wor" })).unwrap()["total"], 2);
    }

    #[test]
    fn search_without_a_query_names_every_hidden_tool() {
        let all = search(json!({ "limit": 1 })).unwrap();
        assert_eq!(
            names(&all),
            ["workflow_runs", "workflow_rerun", "pages_tree"]
        );
        assert!(all["tools"][0].get("inputSchema").is_none());
    }

    #[test]
    fn bad_search_arguments_are_refused() {
        assert!(search(json!({ "query": 1 })).is_err());
        assert!(search(json!({ "limit": 0 })).is_err());
        assert!(search(json!({ "limit": 51 })).is_err());
        assert!(search(json!({ "q": "x" })).is_err());
    }

    #[test]
    fn only_hidden_tools_are_executable() {
        let catalog = catalog(&["tasks_get"]);
        assert_eq!(catalog.executable("pages_tree").unwrap().name, "pages_tree");
        assert!(
            catalog
                .executable("tasks_get")
                .unwrap_err()
                .contains("directly")
        );
        assert!(catalog.executable("nope").unwrap_err().contains("search"));
    }

    #[test]
    fn reserved_names_are_refused() {
        let tools = || vec![tool("search", "Search", "Searches.")];
        assert!(Catalog::new(tools(), &["tasks_get".to_owned()]).is_err());
        assert!(Catalog::new(tools(), &[]).is_ok());
    }
}
