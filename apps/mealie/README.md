# Mealie

Mealie is deployed by the Helm sources declared in `root-app/apps.yaml`.
The image is pinned to v3.31.0 in `values.yaml`. This release includes security
fixes ([official release notes](https://github.com/mealie-recipes/mealie/releases/tag/v3.31.0)).
Requests larger than `MAX_UPLOAD_SIZE_MB` (default 1024 MiB) now fail;
raise the setting before importing larger backups. Password reset links expire
after one hour by default. Existing recipe `cookTime` data is migrated to
`performTime`.

Application settings are in `values.yaml`; PostgreSQL settings are in
`postgresql-values.yaml`. PostgreSQL remains pinned to `n100` because it uses
`local-path`; the NFS-backed Mealie application prefers `p51` and can fall back to
`n100`. Keep `p41` excluded until its NAS mount is verified.

Before syncing the application, create the encrypted database credentials:

```sh
cp apps/mealie/secrets/credentials.secret.example /secure/path/mealie-credentials.secret.yaml
# Edit /secure/path/mealie-credentials.secret.yaml. Do not commit it.
kubeseal \
  --controller-name sealed-secrets-controller \
  --controller-namespace kube-system \
  --format yaml \
  < /secure/path/mealie-credentials.secret.yaml \
  > apps/mealie/secrets/credentials.sealed-secret.yaml
```

Commit only `credentials.sealed-secret.yaml`; it is encrypted for this cluster.
The plaintext input file must remain outside this repository. The generated
Secret must be named `mealie-postgresql-credentials` in the `mealie` namespace.

See [the system structure guide](../../docs/structure.md) for storage,
database backup, recovery, and upgrade details.

## Database maintenance

PostgreSQL is explicitly pinned to the immutable digest observed in the
running cluster on 2026-12-02 (18.6), replacing the chart's moving `latest`.
The backup client uses official PostgreSQL 18.7. The server remains on its
existing Bitnami image pending a compatible patch image or a planned migration;
an official-image replacement requires reviewing its data layout and startup
scripts. Verify the next scheduled backup and a test restore after sync.
