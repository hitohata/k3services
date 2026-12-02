# n8n

n8n is deployed as a single persistent workflow-automation instance. It is
available through the TLS-terminating gateway at
`https://n8n.dejima.men` and directly on the LAN at `http://n8n.n100.lan`.

The application image is pinned to n8n 2.49.9. Task runners are explicitly
enabled, as required by n8n 2.x.

The latest stable release is n8n 3.4.2, but this update stays on the 2.x line
until the instance-specific migration report and test upgrade are reviewed.
Before moving to 3.x, open Settings > Migration Report, resolve or explicitly
accept all reported workflow and instance issues, and test on a copy of the data
PVC. n8n 3 removes legacy nodes including Cron and Function, changes some node
behavior, and reduces the default Code task runner timeout from five minutes to
one minute. The [3.0 breaking changes](https://github.com/n8n-io/n8n-docs/blob/main/docs/changelog/v30-breaking-changes.md)
and [Migration Report guide](https://github.com/n8n-io/n8n-docs/blob/main/docs/changelog/v30-migration-tool.md)
describe the checks.

Back up the full data PVC before upgrading, then verify scheduled workflows,
webhooks, and credential-backed executions. A 3.x rollback requires restoring
the pre-upgrade data together with the old image; an image downgrade alone may
not reverse database migrations. See the [3.4.2 release notes](https://github.com/n8n-io/n8n/releases/tag/n8n%403.4.2)
for the current stable release.

The n8n data directory is stored on a `local-path` PVC pinned to `n100`. It
contains workflows, credentials, the SQLite database, and n8n's generated
encryption key. Keep this PVC together with a backup before moving or
recreating the workload; losing it makes saved credentials unreadable.

The public URL is configured explicitly for editor links and webhooks. The
gateway terminates TLS and n8n trusts one forwarded-proxy hop, so webhook URLs
continue to use HTTPS even though Traefik connects to the pod over HTTP.
