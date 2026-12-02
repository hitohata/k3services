# Forgejo

Forgejo is deployed with the official Helm chart, external PostgreSQL, and a
rootless Forgejo image pinned to version 17.0.2. The service is available at
`https://forgejo.dejima.men` through the TLS-terminating gateway.

The committed SealedSecret creates the initial `forgejo-admin` account. After
the first successful sync, retrieve the generated password with:

```sh
kubectl -n forgejo get secret forgejo-admin-credentials \
  -o jsonpath='{.data.password}' | base64 -d; echo
```

Forgejo initially supports HTTPS Git access only. SSH cloning and Forgejo
Actions are disabled until their required TCP ingress and runner security model
are deliberately configured.

Repository data and PostgreSQL use `local-path` on `n100`. A daily backup job
writes a compressed PostgreSQL dump together with Forgejo data to the NAS and
retains 14 archives. Before upgrading Forgejo, ensure a recent full backup is
available and review the [17.0 release notes](https://forgejo.org/2026-10-release-v17-0/).
In particular, inspect any configured action-run webhooks and migrate them to
workflow-run events if needed. See [the system structure guide](../../docs/structure.md)
for storage and recovery details.

To replace generated credentials, copy the corresponding `*.secret.example`
file to a secure path, edit it, and seal it for this cluster with `kubeseal`:

```sh
kubeseal \
  --controller-name sealed-secrets-controller \
  --controller-namespace kube-system \
  --format yaml \
  < /secure/path/forgejo-admin.secret.yaml \
  > apps/forgejo/secrets/admin.sealed-secret.yaml
```

Never commit the plaintext Secret. Changing database credentials in the
SealedSecret alone does not rotate credentials already stored in PostgreSQL.

## Database maintenance

The PostgreSQL server remains on its immutable Bitnami 18.6 image digest;
the backup client uses official PostgreSQL 18.7. A newer official PostgreSQL
server image cannot replace Bitnami in place without adapting the data layout
and startup scripts. Verify the next backup and a test restore after sync.

The backup archive container uses Alpine 3.22.8, a same-branch patch update.
