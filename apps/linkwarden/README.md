# Linkwarden

The application image is pinned to `v2.17.0`; PostgreSQL and Meilisearch
versions are unchanged. Review the [release notes](https://github.com/linkwarden/linkwarden/releases/tag/v2.17.0)
and verify a recent database backup before syncing. Password changes now revoke
other sessions and access tokens, so extensions and integrations may need to
sign in again. After sync, check login, search, and link preservation.

Linkwarden, PostgreSQL, and Meilisearch are deployed from this directory.
PostgreSQL and Meilisearch remain pinned to `n100` because they use
`local-path`; the NFS-backed Linkwarden web application is schedulable on any
node and prefers a node that does not already run Mealie or Linkwarden. The web
application is available through the TLS-terminating gateway at
`https://linkwarden.dejima.men`.

Before the first sync, copy the credential template to a secure path,
replace every placeholder, and seal it for this cluster. Repeat this process
when rotating credentials:

```sh
cp apps/linkwarden/secrets/credentials.secret.example /secure/path/linkwarden-credentials.secret.yaml
kubeseal \
  --controller-name sealed-secrets-controller \
  --controller-namespace kube-system \
  --format yaml \
  < /secure/path/linkwarden-credentials.secret.yaml \
  > apps/linkwarden/secrets/credentials.sealed-secret.yaml
```

Generate each password with the following command, then paste it directly into
the secure plaintext Secret. It uses the system entropy source and emits only
URL-safe characters, which is required for `db-password` because the
deployment embeds it in Linkwarden's PostgreSQL connection URL:

```sh
head -c 48 /dev/urandom | base64 | tr '+/' '-_' | tr -d '=\n'; echo
```

Use a distinct generated value for `db-password`, `postgres-password`,
`nextauth-secret`, and `meili-master-key`. Commit only
`credentials.sealed-secret.yaml`; never commit the plaintext Secret.
Changing database credentials in the SealedSecret alone does not rotate
credentials already stored in PostgreSQL.

Link archives are kept on the NAS; PostgreSQL and Meilisearch indices use
`local-path` storage on `n100`. A daily compressed PostgreSQL dump is retained
for 14 days on the NAS.

## Database maintenance

The PostgreSQL server remains on its immutable Bitnami 18.6 image digest;
the backup client is updated to official PostgreSQL 18.7. Meilisearch remains
on 1.13.3: changing its version requires a supported index upgrade or dump/import,
not an image-only update. Plan those migrations with a verified database and
archive backup, and verify the next scheduled database backup after sync.
