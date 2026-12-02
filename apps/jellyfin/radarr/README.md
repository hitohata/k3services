# Radarr

The LinuxServer image is pinned to `7.0.3.10918-ls329`
([upstream release](https://github.com/Radarr/Radarr/releases/tag/v7.0.3.10918)).
This upgrades Radarr from v6 to v7. Before syncing, export a native backup and
keep it off-node. If rollback is needed after database migrations, restore the
v6 backup with the previous image rather than reusing the migrated database.
After sync, check authentication, indexers, download clients, and a movie import.

CPU reservation is 50m with a two-core limit. This keeps the media suite
schedulable on `n100` while allowing bursts during imports and scans.

Radarr manages movies at `http://radarr.n100.lan`. The shared
[media package](../README.md) deploys it into the `jellyfin`
namespace and mounts the existing `jellyfin-media`
PVC at `/media`. The root folder is `/media/movies`; intake is `/media/staging`.

The single replica uses Recreate updates on `n100`, with a 5 Gi
`radarr-config` PVC on `local-path` for SQLite. The pinned LinuxServer image
initializes as root and runs Radarr with PUID/PGID 1000,
`TZ=America/Vancouver`, and `UMASK=002`. A non-root init container creates
missing media directories without changing NAS ownership.

Complete authentication setup and configure naming, indexers, download clients,
and quality profiles using [the media setup guide](../../../docs/media-stack.md).
Configure scheduled backups under Settings → General and download/copy backups
off-node; the Jellyfin backup job does not include this PVC. Restore through
Radarr's System → Backup with the same image version and media paths.
