use crate::error::{Error, Result};
use ipnet::IpNet;
use serde::Deserialize;
use std::str::FromStr;

const SELECTOR: &str = r#"kubernetes.pod_namespace:="envoy-gateway-system" kubernetes.container_name:="envoy" caller:"coraza/config.go""#;

const RE_CLIENT: &str = r#"| extract_regexp `\[client "(?P<client_ip>[^"]*)"\]`"#;
const RE_ID: &str = r#"| extract_regexp `\[id "(?P<rule_id>\d+)"\]`"#;
const RE_MSG: &str = r#"| extract_regexp `\[msg "(?P<rule_msg>[^"]*)"\]`"#;
const RE_URI: &str = r#"| extract_regexp `\[uri "(?P<uri>[^"]*)"\]`"#;

const STRIP_SCORE: &str = r#"| replace_regexp (` \(Total Score: [0-9]+\)`, ``) at rule_msg"#;

const ACCESS_SELECTOR: &str = r#"kubernetes.pod_namespace:="envoy-gateway-system" kubernetes.container_name:="envoy" "x-forwarded-for":*"#;

const RE_XFF: &str = r#"| extract_regexp `^(?P<client_ip>[^,]*)` from "x-forwarded-for""#;

const FMT_PATH: &str = r#"| copy "x-envoy-origin-path" as path"#;

#[derive(Debug, Clone)]
pub struct Candidate {
    pub client_ip: String,
    pub detections: u64,
}

#[derive(Debug, Clone)]
pub struct UriHit {
    pub uri: String,
    pub count: u64,
}

#[derive(Debug, Clone)]
pub struct RuleHit {
    pub rule_id: String,
    pub rule_msg: String,
    pub severity: String,
    pub count: u64,
}

pub struct Logs {
    client: reqwest::Client,
    base_url: String,
}

impl Logs {
    pub fn new(base_url: impl Into<String>) -> Self {
        Self {
            client: reqwest::Client::new(),
            base_url: base_url.into().trim_end_matches('/').to_string(),
        }
    }

    pub async fn top_client_ips(&self, window: &str, limit: usize) -> Result<Vec<Candidate>> {
        let query = format!(
            "_time:{window} {SELECTOR} {RE_CLIENT} \
             | stats by (client_ip) count() detections | sort by (detections desc) | limit {limit}"
        );

        self.candidates_from(&query).await
    }

    pub async fn top_client_ips_by_distinct_rules(
        &self,
        window: &str,
        limit: usize,
    ) -> Result<Vec<Candidate>> {
        let ranked = format!(
            "_time:{window} {SELECTOR} {RE_CLIENT} {RE_ID} \
             | stats by (client_ip) count_uniq(rule_id) rules | sort by (rules desc) | limit {limit}"
        );

        let selected = self.candidates_from(&ranked).await?;

        if selected.is_empty() {
            return Ok(Vec::new());
        }

        let totals = format!(
            "_time:{window} {SELECTOR} {RE_CLIENT} | stats by (client_ip) count() detections"
        );

        let totals: std::collections::BTreeMap<String, u64> = self
            .candidates_from(&totals)
            .await?
            .into_iter()
            .map(|c| (c.client_ip, c.detections))
            .collect();

        let mut candidates: Vec<Candidate> = selected
            .into_iter()
            .map(|c| Candidate {
                detections: totals.get(&c.client_ip).copied().unwrap_or(c.detections),
                client_ip: c.client_ip,
            })
            .collect();

        candidates.sort_by_key(|c| std::cmp::Reverse(c.detections));
        Ok(candidates)
    }

    pub async fn candidates_from(&self, query: &str) -> Result<Vec<Candidate>> {
        let mut candidates: Vec<Candidate> = self
            .stats(query)
            .await?
            .into_iter()
            .filter_map(|s| {
                let client_ip = s.metric.get("client_ip")?.clone();
                if client_ip.is_empty() {
                    return None;
                }

                Some(Candidate {
                    client_ip,
                    detections: s.count,
                })
            })
            .collect();

        candidates.sort_by_key(|c| std::cmp::Reverse(c.detections));
        Ok(candidates)
    }

    pub async fn rules_for_ip(&self, client_ip: &str, window: &str) -> Result<Vec<RuleHit>> {
        let ip = Self::sanitise(client_ip)?;
        let query = format!(
            "_time:{window} {SELECTOR} {} {RE_CLIENT} {} {RE_ID} {RE_MSG} {STRIP_SCORE} \
             | stats by (rule_id, rule_msg, severity) count() hits | sort by (hits desc) | limit 20",
            Self::prefilter(&ip),
            Self::exact_client(&ip),
        );

        let mut hits: Vec<RuleHit> = self
            .stats(&query)
            .await?
            .into_iter()
            .filter_map(|s| {
                let rule_id = s.metric.get("rule_id")?.clone();
                if rule_id.is_empty() {
                    return None;
                }

                Some(RuleHit {
                    rule_id,
                    rule_msg: s.metric.get("rule_msg").cloned().unwrap_or_default(),
                    severity: s.metric.get("severity").cloned().unwrap_or_default(),
                    count: s.count,
                })
            })
            .collect();

        hits.sort_by_key(|h| std::cmp::Reverse(h.count));
        Ok(hits)
    }

    pub async fn uris_for_ip(&self, client_ip: &str, window: &str) -> Result<Vec<UriHit>> {
        let ip = Self::sanitise(client_ip)?;
        let query = format!(
            "_time:{window} {SELECTOR} {} {RE_CLIENT} {} {RE_URI} | filter uri:!\"\" \
             | stats by (uri) count() hits | sort by (hits desc) | limit 20",
            Self::prefilter(&ip),
            Self::exact_client(&ip),
        );

        let mut hits: Vec<UriHit> = self
            .stats(&query)
            .await?
            .into_iter()
            .filter_map(|s| {
                Some(UriHit {
                    uri: s.metric.get("uri")?.clone(),
                    count: s.count,
                })
            })
            .collect();

        hits.sort_by(|a, b| b.count.cmp(&a.count).then_with(|| a.uri.cmp(&b.uri)));
        Ok(hits)
    }

    pub async fn recent_lines(
        &self,
        client_ip: &str,
        window: &str,
        limit: usize,
    ) -> Result<Vec<String>> {
        let ip = Self::sanitise(client_ip)?;
        let query = format!(
            "_time:{window} {SELECTOR} {} {RE_CLIENT} {} {RE_ID} {RE_MSG} {RE_URI} \
             | sort by (_time desc) | limit {limit} \
             | format \"[<severity>] <rule_id> <rule_msg> <uri>\" as line | fields line",
            Self::prefilter(&ip),
            Self::exact_client(&ip),
        );

        let body = self
            .client
            .get(self.url("query", &[("query", &query)]))
            .send()
            .await?
            .error_for_status()?
            .text()
            .await?;

        let mut lines = Vec::new();
        for raw in body.lines().filter(|l| !l.trim().is_empty()) {
            let entry: Line = serde_json::from_str(raw)
                .map_err(|e| Error::Upstream(format!("victorialogs line {raw:?}: {e}")))?;
            lines.push(entry.line);
        }

        lines.truncate(limit);
        Ok(lines)
    }

    pub async fn scalar(&self, query: &str) -> Result<u64> {
        Ok(self.stats(query).await?.iter().map(|s| s.count).sum())
    }

    pub fn fragments() -> std::collections::BTreeMap<&'static str, &'static str> {
        [
            ("selector", SELECTOR),
            ("re_client", RE_CLIENT),
            ("re_id", RE_ID),
            ("re_msg", RE_MSG),
            ("re_uri", RE_URI),
            ("strip_score", STRIP_SCORE),
            ("access_selector", ACCESS_SELECTOR),
            ("re_xff", RE_XFF),
            ("fmt_path", FMT_PATH),
        ]
        .into_iter()
        .collect()
    }

    pub fn client_filters(client_ip: &str) -> Result<(String, String, String)> {
        let ip = Self::sanitise(client_ip)?;
        Ok((Self::prefilter(&ip), Self::exact_client(&ip), ip))
    }

    async fn stats(&self, query: &str) -> Result<Vec<Sample>> {
        let body: Envelope = self
            .client
            .get(self.url("stats_query", &[("query", query)]))
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;

        let Data::Vector(samples) = body.data else {
            return Err(Error::Upstream(format!(
                "expected a vector result for {query:?}"
            )));
        };

        Ok(samples
            .into_iter()
            .map(|s| Sample {
                count: s.value.1.parse::<f64>().map(|v| v as u64).unwrap_or(0),
                metric: s.metric,
            })
            .collect())
    }

    fn url(&self, path: &str, params: &[(&str, &str)]) -> String {
        let query = serde_urlencoded::to_string(params).unwrap_or_default();
        format!("{}/select/logsql/{path}?{query}", self.base_url)
    }

    // a phrase filter on the message, so only lines mentioning the address are unpacked
    fn prefilter(ip: &str) -> String {
        format!("\"{ip}\"")
    }

    fn exact_client(ip: &str) -> String {
        format!("| filter client_ip:=\"{ip}\"")
    }

    pub fn sanitise(client_ip: &str) -> Result<String> {
        let trimmed = client_ip.trim();

        if let Ok(addr) = std::net::IpAddr::from_str(trimmed) {
            return Ok(addr.to_string());
        }

        if let Ok(net) = IpNet::from_str(trimmed) {
            return Ok(net.trunc().to_string());
        }

        Err(Error::InvalidCidr(
            client_ip.to_string(),
            "not an ip address or cidr".to_string(),
        ))
    }
}

struct Sample {
    metric: std::collections::HashMap<String, String>,
    count: u64,
}

#[derive(Deserialize)]
struct Envelope {
    data: Data,
}

#[derive(Deserialize)]
#[serde(tag = "resultType", content = "result")]
enum Data {
    #[serde(rename = "vector")]
    Vector(Vec<VectorSample>),
    #[serde(other)]
    Other,
}

#[derive(Deserialize)]
struct VectorSample {
    metric: std::collections::HashMap<String, String>,
    value: (serde_json::Value, String),
}

#[derive(Deserialize)]
struct Line {
    #[serde(default)]
    line: String,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitise_accepts_plain_addresses_and_cidrs() {
        assert_eq!(Logs::sanitise("203.0.113.4").unwrap(), "203.0.113.4");
        assert_eq!(Logs::sanitise("  203.0.113.4  ").unwrap(), "203.0.113.4");
        assert_eq!(Logs::sanitise("2001:db8::1").unwrap(), "2001:db8::1");
        assert_eq!(Logs::sanitise("203.0.113.0/24").unwrap(), "203.0.113.0/24");
        assert_eq!(Logs::sanitise("203.0.113.4/24").unwrap(), "203.0.113.0/24");
    }

    #[test]
    fn sanitise_rejects_anything_that_could_reshape_a_query() {
        for hostile in [
            "",
            "   ",
            "203.0.113.4`",
            "`",
            "203.0.113.4` | drop client_ip | `",
            "203.0.113.4\" | delete client_ip | \"",
            "203.0.113.4\n| json",
            "{namespace=\"kube-system\"}",
            "}",
            "not-an-ip",
        ] {
            assert!(
                Logs::sanitise(hostile).is_err(),
                "expected {hostile:?} to be rejected"
            );
        }
    }

    #[test]
    fn client_filters_quote_the_sanitised_address() {
        let (prefilter, exact, ip) = Logs::client_filters(" 2001:db8::1 ").unwrap();
        assert_eq!(ip, "2001:db8::1");
        assert_eq!(prefilter, "\"2001:db8::1\"");
        assert_eq!(exact, "| filter client_ip:=\"2001:db8::1\"");
    }
}
