# Stirling PDF

Stirling PDF is a self-hosted PDF editor available at
`https://stirling-pdf.dejima.men` through the TLS-terminating gateway and at
`http://stirling-pdf.n100.lan` on the LAN. It uses local accounts so that saved
documents can be kept and shared between users.

The application runs on `n100`. Its configuration, user database, and settings
changed from the web UI are stored on the `stirling-pdf-config` `local-path`
PVC. Saved documents use the separate 20 Gi `stirling-pdf-storage`
`nfs-client-stirling-pdf` PVC backed by the NAS at
`/Pi-NAS/stirling-pdf/stirling-pdf-storage`. Saved documents are retained
across pod recreation; the cluster does not make an additional backup of this
PVC. Files uploaded only for a PDF operation and container logs remain
ephemeral.

Saved files and direct user-to-user sharing are enabled. Sign in, save a
document from **My Files**, then share it with the other user's account. This
is distinct from an ordinary editor upload, which stays in the browser session.

The application image is pinned to Stirling PDF 3.5.0. It has a 100 MiB upload
limit and uses the `en-CA` locale by default. Change those settings in
`deployment.yaml` when needed; review the
[upstream release notes](https://github.com/Stirling-Tools/Stirling-PDF/releases)
before updating the image version. Version 3.5.0 replaces LibreOffice with Stirling Office
Convert in the container, changing document conversion behavior. Back up the
`stirling-pdf-config` PVC before upgrading and verify saved files, accounts, and
conversion workflows afterward.

Stirling PDF runs continuously with one replica managed by Argo CD. Both
Ingress routes forward directly to the Stirling PDF Service. Its local
configuration PVC is `ReadWriteOnce`, so the Deployment uses the Recreate
strategy. See [KEDA retirement](../keda/README.md) for the migration procedure.
