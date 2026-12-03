use serde::{Deserialize, Serialize};
use serde_json::Value as Json;
use std::collections::BTreeMap;

#[derive(Serialize, Deserialize)]
pub struct FlagDoc {
    pub key: String,
    #[serde(rename = "type")]
    pub value_type: String,
    #[serde(default)]
    pub enabled: bool,
    pub default: String,
    #[serde(default)]
    pub variants: BTreeMap<String, Json>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub rules: Vec<RuleDoc>,
}

#[derive(Serialize, Deserialize, Default)]
pub struct RuleDoc {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub segment: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub variant: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub distributions: Vec<DistDoc>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub constraints: Vec<ConstraintDoc>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub constraint_groups: Vec<Vec<ConstraintDoc>>,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub bucket_salt: String,
}

#[derive(Serialize, Deserialize)]
pub struct DistDoc {
    pub variant: String,
    pub weight: u32,
}

#[derive(Serialize, Deserialize)]
pub struct ConstraintDoc {
    pub attribute: String,
    pub operator: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub values: Vec<Json>,
}

#[derive(Serialize, Deserialize)]
pub struct SegmentDoc {
    pub key: String,
    #[serde(default)]
    pub name: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub constraints: Vec<ConstraintDoc>,
}
