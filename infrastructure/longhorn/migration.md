# Moving local application data to Longhorn

Move one application at a time. Substitute wud or n8n for APP below.
Keep p51 out of this path. Only p41 and n100 have Longhorn CSI. Verify both
nodes, two healthy pilot replicas, spare SSD space and p41 memory under load.
Confirm the pinned image supports ARM64. Repair and verify p41 SSD stability
before any migration. Keep the ntfy recovery procedure separate.

1. Schedule downtime. Pause incoming events and drain n8n executions. Back up
   the entire source, including hidden files and the n8n encryption key.
2. Change only the application's source path in root-app/apps.yaml to
   `infrastructure/longhorn/pause-APP`. After sync verify zero replicas and
   no pods mounting the original claim. The new claim waits for a consumer.
3. During the approved outage run the standalone Job in
   `infrastructure/longhorn/copies/APP.yaml` once. It mounts the source
   read-only on n100 and refuses a populated target. Wait for Complete,
   check logs and verify both replicas are healthy. A failed or partial
   copy requires inspection. Never start the application on a partial copy.
4. After the copy pod releases the volume, switch to
   `infrastructure/longhorn/APP`. Verify placement, restart persistence,
   WUD login/discovery or n8n credentials and a test workflow
   as appropriate. Resume traffic only after validation.
5. Before new writes, roll back to `apps/APP` if needed. After new writes,
   stop and reconcile data before reverting. Both claims are retained.
