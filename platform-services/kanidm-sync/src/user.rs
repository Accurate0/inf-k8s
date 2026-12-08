use crate::{kanidm_err, ControllerContext, Error, Reconcile, Result};
use kanidm_client::KanidmClient;
use kanidm_proto::v1::Entry;
use kanidm_sync::{Condition, KanidmUser, PosixAccount, SshPublicKey};
use std::collections::BTreeMap;

impl Reconcile for KanidmUser {
    const KIND: &'static str = "KanidmUser";
    const PROGRAMMED_OK: &'static str = "User provisioned in kanidm";
    const FINALIZER: &'static str = "kanidmuser.inf-k8s.net/cleanup";

    fn validate(&self) -> Result<(), String> {
        if self.spec.name.is_empty() {
            return Err("spec.name must not be empty".to_string());
        }
        Ok(())
    }

    fn existing_conditions(&self) -> Option<&Vec<Condition>> {
        self.status.as_ref().map(|s| &s.conditions)
    }

    async fn provision(&self, ctx: &ControllerContext) -> Result<()> {
        let spec = &self.spec;
        let kanidm = &ctx.kanidm;
        let name = spec.name.as_str();

        if kanidm
            .idm_person_account_get(name)
            .await
            .map_err(kanidm_err)?
            .is_none()
        {
            tracing::info!("creating person account {name}");
            kanidm
                .idm_person_account_create(name, &spec.display_name)
                .await
                .map_err(kanidm_err)?;
        }

        let mail = (!spec.mail.is_empty()).then_some(&spec.mail[..]);
        kanidm
            .idm_person_account_update(
                name,
                None,
                Some(&spec.display_name),
                spec.legal_name.as_deref(),
                mail,
            )
            .await
            .map_err(kanidm_err)?;

        let entry = kanidm
            .idm_person_account_get(name)
            .await
            .map_err(kanidm_err)?
            .ok_or_else(|| Error::Kanidm(format!("person {name} not found")))?;

        if let Some(posix) = &spec.posix {
            sync_posix(kanidm, name, &entry, posix).await?;
        }

        sync_ssh_keys(kanidm, name, &entry, &spec.ssh_public_keys).await
    }

    async fn cleanup(&self, ctx: &ControllerContext) -> Result<()> {
        let kanidm = &ctx.kanidm;
        let name = self.spec.name.as_str();

        if kanidm
            .idm_person_account_get(name)
            .await
            .map_err(kanidm_err)?
            .is_some()
        {
            tracing::info!("deleting person account {name}");
            kanidm
                .idm_person_account_delete(name)
                .await
                .map_err(kanidm_err)?;
        }

        Ok(())
    }
}

fn attr<'a>(entry: &'a Entry, name: &str) -> &'a [String] {
    entry.attrs.get(name).map(Vec::as_slice).unwrap_or_default()
}

async fn sync_posix(
    kanidm: &KanidmClient,
    name: &str,
    entry: &Entry,
    posix: &PosixAccount,
) -> Result<()> {
    let is_posix = attr(entry, "class").iter().any(|c| c == "posixaccount");
    let shell_ok = posix
        .login_shell
        .as_ref()
        .is_none_or(|shell| attr(entry, "loginshell").contains(shell));
    let gid_ok = posix
        .gid_number
        .is_none_or(|gid| attr(entry, "gidnumber").contains(&gid.to_string()));

    if is_posix && shell_ok && gid_ok {
        return Ok(());
    }

    tracing::info!("updating posix attributes of {name}");
    kanidm
        .idm_person_account_unix_extend(name, posix.gid_number, posix.login_shell.as_deref())
        .await
        .map_err(kanidm_err)
}

fn key_material(key: &str) -> String {
    key.split_whitespace().take(2).collect::<Vec<_>>().join(" ")
}

async fn sync_ssh_keys(
    kanidm: &KanidmClient,
    name: &str,
    entry: &Entry,
    desired: &[SshPublicKey],
) -> Result<()> {
    let current: BTreeMap<&str, String> = attr(entry, "ssh_publickey")
        .iter()
        .filter_map(|value| value.split_once(": "))
        .map(|(tag, key)| (tag, key_material(key)))
        .collect();

    let desired: BTreeMap<&str, &str> = desired
        .iter()
        .map(|k| (k.tag.as_str(), k.key.as_str()))
        .collect();

    for (tag, key) in &current {
        if desired
            .get(tag)
            .is_none_or(|want| key_material(want) != *key)
        {
            tracing::info!("removing ssh key {tag} from {name}");
            kanidm
                .idm_person_account_delete_ssh_pubkey(name, tag)
                .await
                .map_err(kanidm_err)?;
        }
    }

    for (tag, key) in &desired {
        if current
            .get(tag)
            .is_some_and(|have| *have == key_material(key))
        {
            continue;
        }

        tracing::info!("adding ssh key {tag} to {name}");
        kanidm
            .idm_person_account_post_ssh_pubkey(name, tag, key)
            .await
            .map_err(kanidm_err)?;
    }

    Ok(())
}
