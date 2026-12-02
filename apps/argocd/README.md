# Argo CD

Argo CD **v3.6.4** runs in namespace `argocd` using the upstream non-HA
installation manifests. The controllers are installed directly, not by Helm
or an Application in this repository. `root-app/apps.yaml` manages only their
CRDs through `argocd-crds`, pinned to the same version with pruning disabled.

For upgrades, review the upstream release notes and the intervening minor
version upgrade guides. Validate the pinned upstream `manifests/install.yaml`
against the live installation before applying it. Preserve the server's
`ARGOCD_SERVER_INSECURE=true` setting for the existing HTTP ingress and its
`kubernetes.io/hostname: n100` node selector. Do not overwrite existing Secrets.
Update the CRD revision in Git alongside the controllers so self-heal cannot
restore an older CRD schema. Use server-side apply for CRDs because their size
exceeds the client-side apply annotation limit.

After updating, check all Argo CD Deployment and StatefulSet rollouts, the
server version endpoint, and Application sync, health, and error conditions.

- [v3.6.4 release](https://github.com/argoproj/argo-cd/releases/tag/v3.6.4)
- [v3.5 to v3.6 upgrade guide](https://argo-cd.readthedocs.io/en/stable/operator-manual/upgrading/3.5-3.6/)
