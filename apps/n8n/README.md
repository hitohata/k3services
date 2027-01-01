# n8n

n8n is deployed as a single persistent workflow-automation instance. It is
available through the TLS-terminating gateway at
`https://n8n.dejima.men` and directly on the LAN at `http://n8n.n100.lan`.

The application image is pinned to n8n 3.7.9. Task runners are explicitly
enabled.

Before the v3 rollout, back up the full `n8n-data` PVC. After syncing, verify
that the pod becomes ready and the editor loads through the public URL. To
roll back to v2, restore the pre-upgrade PVC data along with the v2 image.
See the [v3 breaking changes](https://docs.n8n.io/changelog/v30-breaking-changes).

The n8n data directory is stored on a `local-path` PVC pinned to `n100`. It
contains workflows, credentials, the SQLite database, and n8n's generated
encryption key. Keep this PVC together with a backup before moving or
recreating the workload; losing it makes saved credentials unreadable.

The public URL is configured explicitly for editor links and webhooks. The
gateway terminates TLS and n8n trusts one forwarded-proxy hop, so webhook URLs
continue to use HTTPS even though Traefik connects to the pod over HTTP.

## Longhorn migration

The [staged migration](../../infrastructure/longhorn/migration.md) retains
`n8n-data` and copies its contents to `n8n-data-longhorn` (10 Gi).
The alternative deployment prefers p41 with n100 as fallback.

Argo CD now targets `infrastructure/longhorn/pause-n8n` (zero replicas).
The editor, webhooks and scheduled runs are unavailable during the pause.
Keep senders paused and wait for the old pod to exit before running
`infrastructure/longhorn/copies/n8n.yaml` once. The new claim can remain
Pending until the Job starts. Require a successful copy, including the
original config and SQLite files, and volume release before switching to
`infrastructure/longhorn/n8n`. To cancel before cutover, wait for the copy
pod to exit and restore the source path to `apps/n8n`.
