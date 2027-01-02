# Obsidian

Two Argo CD Applications share the obsidian namespace.
`obsidian-secrets` tracks `secrets/` at wave 0 and `obsidian` renders
`resources/` at wave 1.

CouchDB 3.5.0 runs on a 5 Gi
Longhorn RWO claim. CouchDB follows the CSI plugin selector
`storage.dejima.men/longhorn=true`. The pinned Quartz image requires linux/amd64. The Wiki
prefers a different host from CouchDB. No node names
or replica placement are configured here. Manual Git history stays on the
owner's device. Neither sync nor rendering depends on Forgejo.

## Before merging

1. Check that Longhorn and the non-default `longhorn-ssd-ha` class are healthy,
   the NAS export is writable by UID 5984 and both GHCR digests support the
   target nodes. The NAS claim requests 50 Gi. Monitor actual free space.
2. In dejima configure private HTTPS for `obsidian-sync.dejima.men` and
   `obsidian-wiki.dejima.men`. Preserve Host, CouchDB Authorization and CORS
   preflight. Restrict both routes to the owner and block direct access to
   Traefik from untrusted networks. Test both host headers from outside the
   allowed network. The Wiki has no application login. Anyone with direct
   access to its Service or Ingress can read the entire vault.
3. Use `secrets/credentials.secret.example` privately. Generate two different long
   hex passwords and an independent E2EE passphrase. Keep recovery copies
   outside the cluster. Set `sync-options` to a JSON object matching client
   settings such as path obfuscation, case sensitivity, Unicode normalization
   and encryption parameters. Use flat CLI keys only. Do not include remote
   profiles, credentials or setup URIs. Seal for Secret `obsidian` in namespace
   `obsidian`. Follow the sealing steps below. The workloads require this
   Secret to start. Never commit filled templates.
4. Run `kubectl kustomize apps/obsidian/resources` from the repository root. Review
   before merging. Argo CD automatically syncs and prunes. ConfigMap changes
   roll the affected pods. Restart affected deployments after Secret rotation.
   For an existing database change the member password in CouchDB too.
5. Connect Self-hosted LiveSync to the sync HTTPS URL, database and user
   both `obsidian`, using the sync password and E2EE passphrase. The server
   initializes the member and DB. Keep admin credentials off clients. Avoid
   deleting or rebuilding the remote DB during setup. Use a dummy vault
   first. Verify two-device edits, offline conflicts, images, rename, delete,
   reboot and restore before entering real notes.

## Sealing credentials

From the repository root, copy the template to a secure path outside Git.
Edit the copy and run the following commands against the intended cluster.

```bash
cp apps/obsidian/secrets/credentials.secret.example /secure/path/obsidian.secret.yaml
# Fill in the private copy before sealing.
kubeseal \
  --controller-name sealed-secrets-controller \
  --controller-namespace kube-system \
  --format yaml \
  < /secure/path/obsidian.secret.yaml \
  > apps/obsidian/secrets/credentials.sealed-secret.yaml
kubeseal --validate < apps/obsidian/secrets/credentials.sealed-secret.yaml
```

Remove the private copy after validation. Commit only the encrypted credentials
alongside the unfilled template. The secrets Application discovers the YAML
directly. Do not add it to the workload Kustomization.

## Wiki operation

The single wiki replica releases its CPU reservation before its replacement
starts. Wiki access pauses during rollouts until the new pod fetches and
builds the site. CouchDB continues serving sync requests.

The Wiki defaults match the first desktop client (LiveSync 1.0.59) with
NFC path identity (pathNormalizationVersion 1), case-insensitive paths,
E2EE v2, passphrase-derived IDs and `usePluginSyncV2: true`. The CLI checks
this compatibility flag even when plugin syncing is disabled. Explicit
sync-options take precedence.
If the CLI reports a path identity mismatch, compare the client and Wiki
settings before retrying. Do not rebuild the remote database to fix it.

The pinned [CLI](https://github.com/vrtmrz/obsidian-livesync/blob/main/src/apps/cli/README.md)
runs fetch against an empty vault on startup and after update_seq stays
unchanged for 30 seconds (5-second sampling). Fetch and build time are extra.
A loopback proxy limits forwarded methods and keeps device registration and
checkpoints in memory. The CLI receives placeholder credentials. The fetch
container itself has the member password and decryption key. Protect access
to pods, logs and nodes. Never run mirror, daemon or rebuild in this pod.

Quartz 5.6.0 renders all regular notes and supported attachments, excluding
hidden files and symlinks. Supply index.md for a custom home. Otherwise the
builder adds a home to its temporary copy. Analytics and remote fonts are
disabled. Nginx serves only the last successful build via a symlink. Failed
builds retry after a minute. Check fetch and quartz logs on stale content.
An empty database builds a placeholder home until the first client sync.
Full snapshots cost more as the vault grows. Monitor the separate emptyDir
limits (768 Mi CLI, 512 Mi input, 768 Mi for two site builds). Plaintext
exists on temporary node storage. A new pod must fetch and render again.

## Backup and recovery

The 05:20 UTC CronJob follows the CouchDB pod onto its node to read the RWO
claim. It stages a [live file copy](https://docs.couchdb.org/en/stable/maintenance/backups.html)
locally, validates the compressed archive and retains 14 successful archives
under /Pi-NAS/obsidian/obsidian-backups. Monitor failed or unscheduled Jobs.
NAS archives contain database files including user records and metadata.
E2EE protects note content. Restrict NAS access and keep an independent copy.
Back up device-only settings and unsynced files separately.

To rehearse recovery, isolate a fresh namespace and volume from clients.
With CouchDB stopped, extract a verified archive into the empty couchdb
subdirectory of the claim with owner 5984:5984. Restore the same credentials,
node identity and image. Start a single instance without external routes.
Check DB membership, fetch into an empty test vault with the saved passphrase,
and compare notes and attachments. Before production cutover stop client
sync and preserve the old volume. Reconnect one client at a time after
verification. Roll back by stopping writes and returning to the old volume.
