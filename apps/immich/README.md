# Immich

Immich is prepared for a one-time migration from the live NixOS service. It
will be available at `https://immich.dejima.men` through the TLS-terminating
gateway and directly on the LAN at `http://immich.n100.lan` after cutover.

The application mounts the existing NAS directories directly:

```text
/Pi-NAS/immich/
├── storage/    # existing Immich upload, thumbnail, profile, and video data
└── db_backup/  # NixOS PostgreSQL dumps
```

The official Immich Helm chart (pinned to `0.13.4`) deploys the server and
machine-learning workloads. The server and machine-learning images are pinned
to Immich `v4.0.0`. The server runs on `n100`, alongside PostgreSQL. Its NFS
media mount currently fails on `p41`, so keep the server on the node where the
existing mount works. The ML worker can run on any eligible cluster node.
PostgreSQL remains on `n100` because its `local-path` storage is node-local.
The Immich media directory remains NFS-backed so it stays exactly where the
NixOS service wrote it.

Immich v4 supports the existing PostgreSQL 18 database. The server mounts
`/cache` using pod-local ephemeral storage for downloadable cache data.
See the [v4 migration guide](https://immich.app/blog/v4-migration) for breaking
changes, including the new default ML model revision and mobile app compatibility.

Server upgrades stop the old pod before starting its replacement
(`maxSurge: 0`, `maxUnavailable: 1`). This avoids requiring CPU for two server
pods on `n100` during a rollout and causes a brief outage while the replacement
starts. The node must still have capacity for one server pod.

The Immich server sends machine-learning requests directly to the worker Service
at `http://immich-machine-learning:3003`. The Kubernetes HPA scales the worker
between one and three replicas with a target of 750m average CPU usage per pod.
Workers close HTTP connections after each response so each request gets a
new chance to use any ready worker.
Kubernetes prefers to place workers on different nodes and allows them to share
a node when needed. The model cache uses pod-local ephemeral storage, so model files are
downloaded again if the pod is replaced. The cache contains no user photos or
recognition results.

## Future work

- Once shared persistent storage is introduced, move the machine-learning
  model cache to a shared PV so model files survive pod replacement and can be
  reused across workers.
