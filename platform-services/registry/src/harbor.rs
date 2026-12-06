use std::{sync::Arc, time::Duration};

use chrono::{DateTime, Utc};
use registry_api::{
    HarborAccess, HarborAction,
    oci::{self, Credentials},
};
use reqwest::StatusCode;
use serde::Deserialize;
use serde_json::{Value, json};

use crate::{config::HarborConfig, error::ApiError};

impl From<oci::Error> for ApiError {
    fn from(e: oci::Error) -> Self {
        ApiError::Harbor(e.to_string())
    }
}

#[derive(Clone)]
pub struct Harbor {
    http: reqwest::Client,
    url: String,
    username: String,
    password: String,
    oci: Arc<oci::Client>,
}

#[derive(Debug, Deserialize)]
pub struct CreatedRobot {
    pub id: i64,
    pub name: String,
    pub secret: String,
    #[serde(default)]
    pub expires_at: Option<i64>,
}

#[derive(Debug, Deserialize)]
pub struct Robot {
    pub id: i64,
    pub name: String,
    #[serde(default)]
    pub expires_at: i64,
}

impl CreatedRobot {
    pub fn expiry(&self, fallback: DateTime<Utc>) -> DateTime<Utc> {
        self.expires_at
            .and_then(|at| DateTime::from_timestamp(at, 0))
            .unwrap_or(fallback)
    }
}

fn permissions(access: &[HarborAccess]) -> Value {
    access
        .iter()
        .map(|item| {
            let mut actions = vec![HarborAction::Pull];
            if item.actions.contains(&HarborAction::Push) {
                actions.push(HarborAction::Push);
            }

            json!({
                "kind": "project",
                "namespace": item.project,
                "access": actions
                    .iter()
                    .map(|action| json!({ "resource": "repository", "action": action }))
                    .collect::<Vec<_>>(),
            })
        })
        .collect()
}

impl Harbor {
    pub fn new(url: &str, username: String, password: String) -> Self {
        let transfers = reqwest::Client::builder()
            .connect_timeout(Duration::from_secs(10))
            .read_timeout(Duration::from_secs(120))
            .user_agent("registry")
            .build()
            .unwrap_or_default();
        let oci = oci::Client::new(
            transfers,
            url,
            Some(Credentials {
                username: username.clone(),
                password: password.clone(),
            }),
        )
        .expect("harbor url is valid");

        Self {
            http: reqwest::Client::builder()
                .timeout(Duration::from_secs(20))
                .user_agent("registry")
                .build()
                .unwrap_or_default(),
            url: url.trim_end_matches('/').to_owned(),
            username,
            password,
            oci: Arc::new(oci),
        }
    }

    pub fn oci(&self) -> &oci::Client {
        &self.oci
    }

    pub fn from_env(config: &HarborConfig) -> Option<Self> {
        let (Ok(username), Ok(password)) = (
            std::env::var("HARBOR_USERNAME"),
            std::env::var("HARBOR_PASSWORD"),
        ) else {
            tracing::warn!("HARBOR_USERNAME/HARBOR_PASSWORD unset; harbor token exchange disabled");
            return None;
        };
        Some(Self::new(&config.url, username, password))
    }

    fn request(&self, method: reqwest::Method, path: &str) -> reqwest::RequestBuilder {
        self.http
            .request(method, format!("{}/api/v2.0{path}", self.url))
            .basic_auth(&self.username, Some(&self.password))
    }

    pub async fn create_robot(
        &self,
        name: &str,
        description: &str,
        duration_days: i64,
        access: &[HarborAccess],
    ) -> Result<CreatedRobot, ApiError> {
        let response = self
            .request(reqwest::Method::POST, "/robots")
            .json(&json!({
                "name": name,
                "description": description,
                "duration": duration_days,
                "level": "system",
                "disable": false,
                "permissions": permissions(access),
            }))
            .send()
            .await
            .map_err(|e| ApiError::Harbor(format!("creating robot: {e}")))?;

        let status = response.status();
        if !status.is_success() {
            let body = response.text().await.unwrap_or_default();
            return Err(ApiError::Harbor(format!(
                "creating robot failed ({status}): {body}"
            )));
        }

        response
            .json()
            .await
            .map_err(|e| ApiError::Harbor(format!("reading created robot: {e}")))
    }

    pub async fn list_robots(&self, name_prefix: &str) -> Result<Vec<Robot>, ApiError> {
        const PAGE_SIZE: usize = 100;

        let mut robots = Vec::new();
        for page in 1.. {
            let response = self
                .request(
                    reqwest::Method::GET,
                    &format!("/robots?q=name%3D~{name_prefix}&page={page}&page_size={PAGE_SIZE}"),
                )
                .send()
                .await
                .map_err(|e| ApiError::Harbor(format!("listing robots: {e}")))?;

            let status = response.status();
            if !status.is_success() {
                let body = response.text().await.unwrap_or_default();
                return Err(ApiError::Harbor(format!(
                    "listing robots failed ({status}): {body}"
                )));
            }

            let batch: Vec<Robot> = response
                .json()
                .await
                .map_err(|e| ApiError::Harbor(format!("reading robots: {e}")))?;
            let done = batch.len() < PAGE_SIZE;
            robots.extend(batch);
            if done {
                break;
            }
        }

        Ok(robots)
    }

    pub async fn delete_robot(&self, id: i64) -> Result<(), ApiError> {
        let response = self
            .request(reqwest::Method::DELETE, &format!("/robots/{id}"))
            .send()
            .await
            .map_err(|e| ApiError::Harbor(format!("deleting robot {id}: {e}")))?;

        let status = response.status();
        if status.is_success() || status == StatusCode::NOT_FOUND {
            return Ok(());
        }
        let body = response.text().await.unwrap_or_default();
        Err(ApiError::Harbor(format!(
            "deleting robot {id} failed ({status}): {body}"
        )))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn push_implies_pull() {
        let permissions = permissions(&[HarborAccess {
            project: "containers".to_owned(),
            actions: vec![HarborAction::Push],
            package: None,
        }]);
        assert_eq!(
            permissions,
            json!([{
                "kind": "project",
                "namespace": "containers",
                "access": [
                    { "resource": "repository", "action": "pull" },
                    { "resource": "repository", "action": "push" },
                ],
            }])
        );
    }
}
