# Ansible — local

Provisions non-cluster home devices: the Proxmox host, its LXC guests running
the media stack behind an nginx reverse proxy, and the unraid storage VM.

## Layout

```
local/
├── ansible.cfg
├── inventory.yaml
├── group_vars/all.yml
├── playbooks/
│   ├── local.yaml           # everything: guests, unifi dns/clients, hosts
│   ├── proxmox-guests.yaml  # LXC guests + the unraid VM
│   └── unifi-dns.yaml       # dns records + client aliases
└── roles/
    ├── base/               # packages, janitor user + sudoers, sshd hardening
    ├── docker/             # docker engine + compose
    ├── forgejo-runner/     # forgejo actions runners on the pve nodes
    ├── forgejo-cache/      # shared actions cache server for every runner
    ├── jellyfin/ arr/ ...  # the media stack, one role per app
    ├── proxmox-nfs/        # unraid media share as proxmox-managed storage
    └── proxmox-*/ pbs/     # proxmox host config and backups
```

## The k3s guest

`k8s-pve-1` (vmid 210, `10.0.2.18`) is the one guest this tree creates but does not
configure. `proxmox-guests.yaml` builds it — Ubuntu 24.04 rather than the Debian
default, matching the rest of the cluster's nodes, with `swap: 0` because the
kubelet refuses to start otherwise, and `keyctl=1`/`fuse=1` on top of the usual
`nesting=1` so containerd works in an unprivileged container. Everything after that
belongs to `ansible/kubernetes`: it is an entry in that tree's `agent` group and is
configured by its `playbooks/cluster.yaml`. Deliberately no roles here, and no place
in the `local.yaml` guest pipeline.

It is excluded from the nightly PBS job (`proxmox_pbs_exclude_vmids`) on purpose —
it holds no state worth restoring, and is rebuilt from `proxmox-guests.yaml` plus
`cluster.yaml`.

## Cluster

`pve`, `pve-node-1` (`10.0.2.250`), `pve-node-2` (`10.0.2.251`) and
`pve-node-3` (`10.0.2.252`) form the `home` Proxmox cluster. Every node is managed from
`pve.internal`. HA is not configured, so guests never move between nodes on
their own; a guest only changes node if you migrate it by hand.

`roles/proxmox-cluster` creates the cluster on `pve`
(`proxmox_cluster_founder`), because `pve` already holds guests and only an
empty node can join. Every other node joins through the API
(`pvesh create /cluster/config/join`) using root@pam's `PROXMOX_PASSWORD`, one
node at a time (`serial: 1`). Before joining, the role checks that the node has
no guests, that its hostname resolves to `ansible_host`, and that it runs the
same major version as `pve`. A node's corosync address is fixed once it joins,
so put it on the 10.0.2 network before running the role.

`/etc/pve` is shared across the cluster: storage, users, the OIDC realm, ACLs
and backup jobs exist once for the whole cluster. The plays that write them
(`proxmox-oidc`, `proxmox-pbs`, `proxmox-nfs`, the guest plays) therefore run
only on `pve`. `proxmox-pve-exporter` is pve-only too. Its token belongs to the
cluster, so a second exporter would remove and reissue it, and one exporter
already covers every node through `/cluster/resources`. nginx, sysctl and
node-exporter run on every node.

When a node joins, its own `storage.cfg` is replaced by the cluster's copy.
The new nodes boot from small drives. `pve-node-2` keeps its guests on a 1TB
NVMe instead. `pve-node-1` and `pve-node-3` have no second disk, so
`roles/proxmox-local-lvm` registers their boot disks' `pve/data` thin pools as
`local-lvm`, limited to those nodes.
`roles/proxmox-ssd` builds a single-disk `ssd` pool on `proxmox_ssd_disk` and
registers one `ssd` zfspool storage limited to the nodes in its play. It also limits `local-zfs` to `pve`. The role refuses to
create a pool on a disk that still has partitions or signatures, so wipe a new
disk by hand first (`wipefs -a`, `sgdisk --zap-all`).

Each guest in `proxmox-guests.yaml` takes an optional `node` and `storage`
(default `pve` and `local-zfs`). `homeassistant`, `mirror`, `runner-2` and `build-cache` live
on `pve-node-2` on `ssd`; `runner-1` and `runner-3` live on `pve-node-1` and `pve-node-3` on `local-lvm`. When a guest's declared node differs
from where it runs, the play moves it with
`pct migrate --restart --target-storage`, which means a short outage while its
disk is copied. Nothing else ever moves a guest.

While the cluster has only two nodes, each needs the other to keep quorum. If
one node is down, the other can still run its guests, but it can't start them
or change any config. If that happens, `pvecm expected 1` on the surviving node
restores quorum. With three nodes, any single node can be down.

## Forgejo runners

`runner-1` (vmid 211, `10.0.2.19`) on `pve-node-1`, `runner-2` (vmid 212,
`10.0.2.20`) on `pve-node-2` and `runner-3` (vmid 213, `10.0.2.21`) on
`pve-node-3` are Forgejo Actions runners, one LXC per node. They run in guests rather than on the nodes so docker's iptables rules
stay off the hypervisors. `roles/forgejo-runner` runs the runner in compose
with the docker executor and mounts the guest's docker socket into jobs.

They advertise every label the in-cluster runner does (`ubuntu-latest`,
`default`, `docker`, `multiarch`), so jobs go to whichever runner is free. An unprivileged LXC can't register binfmt handlers, so
`roles/proxmox-binfmt` installs `qemu-user-binfmt` on every node except
pve. Its handlers are registered with the fix-binary flag, so job
containers in the guests can use them.

Each runner registers offline. A Forgejo runner's 40-hex secret is also its
identity, so each one gets its own secret,
`sha1("$FORGEJO_ACTIONS_SECRET:<hostname>")`. The role writes `.runner` once.
Delete `/opt/forgejo-runner/data/.runner` to register again. Register each on
Forgejo before the play runs:

```fish
for n in runner-1 runner-2 runner-3
    set s (printf '%s:%s' $FORGEJO_ACTIONS_SECRET $n | sha1sum | cut -d' ' -f1)
    kubectl -n forgejo exec deploy/forgejo -c forgejo -- forgejo forgejo-cli actions register --name $n --secret $s
end
```

All are left out of the PBS job. They hold no state.

### Build cache

`build-cache` (vmid 214, `10.0.2.22`) on `pve-node-2`'s `ssd` runs
`forgejo-runner cache-server` (`roles/forgejo-cache`). Every runner, including
the in-cluster one, points `cache.external_server` at it, so an `actions/cache`
entry saved on one runner is restored on any other. Each runner's cache proxy
signs requests with the shared `CACHE_SECRET`; anything without it is rejected.
The cache can be thrown away, so it is left out of the PBS job. If it is down,
jobs only miss the cache.

The secret lives in OpenBao next to the in-cluster runner's registration:

```fish
openssl rand -hex 32 | ortzi secrets set forgejo/runner CACHE_SECRET
set -x FORGEJO_CACHE_SECRET (ortzi secrets get forgejo/runner CACHE_SECRET)
```

## Storage

Bulk storage lives on **unraid**, a VM on the Proxmox host at `10.0.2.25`
(`nas.internal`). Unraid manages its own network config — set the static
address in its webgui after first boot.

The SAS HBAs are handed to it whole. `roles/proxmox-vfio` blacklists `mpt3sas`
on the host and binds the controllers to `vfio-pci` by PCI id
(`proxmox_vfio_ids`), so the host never enumerates the drives behind them and
Unraid drives the controllers directly — real models, serials, and SMART data,
no QEMU layer in between. This replaced the earlier per-disk `scsiblock=1`
passthrough, which was only necessary while the media drives shared the chipset
SATA controller with the `rpool` boot SSD; the add-in HBAs are on their own
IOMMU groups, so the host keeps its root disk.

Drives that do sit on the chipset controller (`proxmox_unraid_disks`, the two
1TB Crucial SSDs) still go through per-disk `scsiblock=1`. That hands Unraid the
raw SCSI device, so it sees the real model and serial and can read SMART.

`intel_iommu=on,sp_off` on the kernel command line is load-bearing: without
`sp_off` this platform's IOMMU superpage support corrupts the mappings and the
HBAs fail under the guest.

`iommu=pt` sits next to it, so host devices skip IOMMU translation and only
the VFIO-bound HBAs keep it, along with `sp_off`.

It uses **internal boot** (7.3+): the VM boots from `scsi0`, a virtual disk on
`local-zfs`, rather than reading the OS off the flash every boot. First boot
still comes off the flash — `boot: order=scsi0;usb0` falls through while
`scsi0` is empty — then *Settings → Onboarding Wizard → internal boot* copies
the config across.

The USB flash still has to stay attached, so `UNRAID_USB_ID` (the stick's
`vendor:product` id from `lsusb` on `pve`) remains required. Boot method and
licensing are separate choices, and the TPM-based licensing that would let you
pull the stick is bare-metal only — a VM cannot use a vTPM for it, so this VM
stays on flash licensing with the stick as a licence anchor only. Back up
`/boot` from within Unraid: it holds the array config, and PBS backups of the
VM will not capture the passed-through flash.

The old mergerfs pool is gone — its member drives were released to Unraid, and
the role that retired it has been removed now that the migration is done.

The drives form a parity-protected **array**, not a pool: the 4TB IronWolf is
parity and every other drive is an XFS data disk. That trades the old btrfs
raid1 pool's checksums for growing one disk at a time — any size up to parity,
which keeps parity valid while Unraid clears the new disk. A drive larger than
parity has to replace parity first. `media` and `storage` live on the array
only, with high-water allocation and a 50GB minimum free. `media` splits only
at the top two levels, so each show stays on one disk and the *arr hardlinks
stay valid. With a single data disk, *Tunable (md_write_method)* is set to
reconstruct write, so a write needs no read before it updates parity.

Rebuilding the shares onto new disks leaves the Proxmox host's NFS mount
stale even though `fsid` is pinned: the handles point at files that no longer
exist. Containers then fail to start with `lxc.hook.pre-start` status 116.
`umount -f -l /mnt/pve/unraid` and Proxmox remounts it.

The share comes back from Unraid over NFS, mounted by the Proxmox host rather
than by the guests — unprivileged LXC cannot mount NFS in its own namespace, so
the host mounts once and the guests keep their existing `mp0` bind. `roles/
proxmox-nfs` registers it as Proxmox-managed storage (`pvesm add nfs`), so
Proxmox owns the mount, reconnects it, and surfaces its state in the GUI
instead of it being a hand-written fstab line. It mounts at
`/mnt/pve/<proxmox_nfs_id>` with `vers=4.2,hard,noatime`, and sets `mkdir 0`
and `create-subdirs 0` so Proxmox never writes its own `dump/`, `images/` or
`template/` directories into the media share.

The role no-ops with a message until the export actually exists, so it is safe
to run before the array is built. `proxmox_media_source` selects what the
guests bind; it points at `/mnt/pve/unraid`.

The `mp0` binds deliberately carry no `idmap=passthrough`. Idmapped mounts are
a filesystem-level kernel feature and NFS does not implement them, so the LXC
mount hook rejects the bind with `EINVAL` (`run_buffer: Script exited with
status 22`) and the container will not start.

### One identity for every writer

Three things write to this share — Unraid's own SMB, the media guests over the
`mp0` bind, and a workstation mounting the export directly (see
[`nfs-client`](../../nfs-client)). They used to land three different owners,
with no group in common, so a file created down one path was read-only down the
others.

The export now carries `all_squash,anonuid=99,anongid=100` on *every* rule, so
the NFS server maps every request — root included — to Unraid's native
`nobody:users`, which is exactly what SMB writes as. Permission checks for NFS
happen server-side (the client's `nfs_permission()` issues an ACCESS RPC rather
than judging from cached mode bits), so the uid a client happens to run as stops
mattering. Nothing needs chowning per directory any more, and `roles/proxmox-nfs`
no longer tries — under `all_squash` a client cannot chown at all. It still sets
mode `02775`; the setgid bit is load-bearing, because it propagates gid 100 into
every new subdirectory and keeps the scheme self-sustaining.

The SMB side is pinned to match in *Settings → SMB → Samba extra configuration*
(`force user = nobody`, `force group = users`, `create mask = 0664`,
`directory mask = 2775`), so neither protocol depends on the other's defaults.

That alone is enough to make everything interoperate, but it would leave the
share reading as `nobody:nogroup` inside the guests — host uid 99 and gid 100
fall outside the unprivileged userns map — which is confusing to debug and
trips any app that stat-checks writability instead of just attempting the write.
So the three media guests also carry a gid-only `lxc.idmap` (in
`playbooks/proxmox-guests.yaml`, applied through the existing `extra_config`
mechanism):

```
lxc.idmap: u 0 100000 65536
lxc.idmap: g 0 100000 1100
lxc.idmap: g 1100 100 1
lxc.idmap: g 1101 101101 64435
```

This is `lxc.idmap`, a user-namespace mapping — orthogonal to the
`idmap=passthrough` mount option ruled out above, and unaffected by NFS. It maps
container gid 1100 onto host gid 100, and the roles put each service user in a
`nasmedia` group at that gid, so `/data` reads as `nobody:nasmedia` and is
group-writable. Container gid 1100 is deliberately a *fresh* gid rather than the
container's existing gid 100 — remapping that one would silently change the
group of anything on the container rootfs owned by host gid 100100. The host
needs `root:100:1` in `/etc/subgid` for the mapping to be permitted; the
playbook adds it. The three gid ranges must total exactly 65536.

Keep downloads and the library on this one share so the *arr apps can hardlink
imports instead of copying them.

## Metrics

The Proxmox host exports to the cluster's Prometheus. Two exporters run on `pve`,
installed by `roles/proxmox-node-exporter` and `roles/proxmox-pve-exporter`:

| Port | Exporter | What it covers |
|---|---|---|
| 9100 | `prometheus-node-exporter` | CPU, memory, ZFS ARC, disk IO, filesystems, hwmon temperatures, and SMART via the `smartmon` textfile collector |
| 9221 | `prometheus-pve-exporter` | The PVE API — guest state, per-storage usage, node and cluster status |

`prometheus-pve-exporter` is not packaged for Debian, so the role installs it
from PyPI into a virtualenv at `/opt/prometheus-pve-exporter` — pinned by
`proxmox_pve_exporter_version` — and ships its own systemd unit. The node
exporter is a plain Debian package.

Both bind to the host's LAN address, not `0.0.0.0`. Prometheus runs on
`k8s-pve-1`, an LXC on this same host and subnet, so the scrape is a plain LAN
hop — no Tailscale, unlike the haproxy job. The two jobs live in
`additionalScrapeConfigs` in `kubernetes/monitoring/app/helmrelease.yaml`, and
`kubernetes/monitoring/config/proxmox-dashboard.configmap.yaml` provisions the
Grafana dashboard.

`proxmox-pve-exporter` issues its own read-only API token (`prometheus@pve`,
`PVEAuditor`) the first time it runs and writes it to `/etc/prometheus/pve.yml`.
The secret is only returned at creation, so the role keys off that file: delete
it and the next run reissues the token. Nothing needs to be passed in through
the environment.

## Dependencies

Requires these collections on the control machine:

```sh
ansible-galaxy collection install community.general ansible.posix community.docker
```

## Environment

`playbooks/local.yaml` reads secrets from the environment:

| Variable | Used by |
|---|---|
| `PROMOX_API_KEY`, `PROXMOX_PASSWORD` | `playbooks/proxmox-guests.yaml`, `roles/proxmox-cluster` (join) |
| `UNRAID_USB_ID` | `playbooks/proxmox-guests.yaml` |
| `UNIFI_API_KEY` | `playbooks/unifi-dns.yaml` |
| `SONARR_API_KEY`, `RADARR_API_KEY` | `roles/recyclarr`, `roles/lettarrboxd` (Radarr only) |
| `PVE_OIDC_CLIENT_SECRET` | `roles/proxmox-oidc` |
| `FORGEJO_ACTIONS_SECRET` | `roles/forgejo-runner` |
| `FORGEJO_CACHE_SECRET` | `roles/forgejo-cache`, `roles/forgejo-runner` |
| `TAILSCALE_CI_AUTH_KEY` | `roles/tailscale` on the runners (reusable, pre-approved, `tag:ci`), so jobs reach `*.ortzi.cloud` |

The Proxmox OIDC client secret is generated by kanidm-sync in the cluster:

```sh
export PVE_OIDC_CLIENT_SECRET=$(kubectl -n kanidm get secret kanidm-pve-oidc \
  -o jsonpath='{.data.clientSecret}' | base64 -d)
```

## Running

```sh
just ansible local all                        # everything
just ansible local run proxmox-guests proxmox # guests + the unraid VM
just ansible local ping media_servers         # connectivity check
```

Direct invocation works too: `ansible-playbook playbooks/local.yaml`.
