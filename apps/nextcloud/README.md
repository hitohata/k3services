# Nextcloud secrets

The Nextcloud Helm release is declared in `root-app/apps.yaml`. This directory
is a separate Argo CD source for the encrypted credentials it consumes.

After the Sealed Secrets controller is healthy, copy the example to a secure
local location, replace every placeholder with a unique generated password, and
seal it for this cluster:

```sh
cp apps/nextcloud/secrets/credentials.secret.example /secure/path/credentials.secret.yaml
# Edit /secure/path/credentials.secret.yaml. Do not commit it.
kubeseal \
  --controller-name sealed-secrets-controller \
  --controller-namespace kube-system \
  --format yaml \
  < /secure/path/credentials.secret.yaml \
  > apps/nextcloud/secrets/credentials.sealed-secret.yaml
```

Commit only the resulting `credentials.sealed-secret.yaml`; do not commit the
plaintext input file. The sealed file is cluster-specific. It must contain a
Secret named `nextcloud-credentials` in the `nextcloud` namespace.

See [the system structure guide](../../docs/structure.md) for the deployed
components, storage layout, backup policy, upgrades, and recovery process.

The Nextcloud Helm chart remains pinned to 9.3.0; the application image is
explicitly pinned to 35.0.3 so both the Deployment and CronJob use the current
maintenance release. Chart 9.4.5 includes this image version, while chart 9.4.0
changes the default object storage from MinIO to Silo. Keep the chart unchanged
until that chart-level behavior is reviewed. Back up the Nextcloud data and
database before syncing the app image update, then verify the web UI and next
scheduled database backup.

## Database backup client

The `nextcloud-db-backup` CronJob pins its `mariadb-dump` client to
`mariadb:12.3.4` (LTS). The live MariaDB server remains pinned to `12.0.2`;
changing a backup client does not upgrade the database. The job uses Bash
`pipefail` so dump errors fail the job, writes to a `.partial` file, and only
publishes a `.sql.gz` backup and prunes old dumps after successful compression.
Use a recent MariaDB client for restores because dumps include a sandbox-mode
command that older clients and the MySQL client may reject. After syncing,
check the next scheduled backup and test a restore against MariaDB 12.0.2.

## Database maintenance

MariaDB remains on Bitnami Legacy 12.0.2 and Redis on the chart's Legacy
8.0.1 image. Legacy images receive no updates. Updating the chart does not
upgrade these dependencies to maintained images. MariaDB 12.3 LTS requires a
planned image/data migration with a verified dump, restore rehearsal, preserved
original PVC, and a maintenance window. Official MariaDB uses `/var/lib/mysql`,
whereas this Bitnami deployment uses `/bitnami/mariadb`; changing only the image
is not a migration. Redis is ephemeral but still requires a compatible image
and startup configuration. These migrations are not implemented by this PR.
