# KEDA retirement

Stirling PDF now uses one continuously running replica and direct Ingress
routing. Immich machine learning uses a standard Kubernetes HPA.

The two existing KEDA Applications target an empty Kustomize package and
have automated sync disabled. They must stay until their tracked resources
are pruned, since neither Application has a cascading deletion finalizer.

After the root Application has synchronized this revision:

1. Wait for Stirling PDF to be Synced and Healthy. Verify that its Deployment
   has one ready replica, both Ingress routes work directly, and its
   ScaledObject, InterceptorRoute, ExternalName Service, and KEDA-generated
   HPA have been removed. Argo CD self-heal now manages its replica count.
2. Check that no other KEDA custom resources are in use across the cluster.
3. In Argo CD, manually synchronize `keda-http-add-on` with pruning enabled.
   Confirm all its tracked resources have been removed.
4. Manually synchronize `keda` with pruning enabled. Confirm its remaining
   workloads, CRDs, webhooks, and external metrics APIService are gone.
   If any resources remain, inspect their resource tracking and prune policy
   before deleting them.
5. Once both Applications are empty, remove their definitions from
   `root-app/apps.yaml` and this retirement package. The empty `keda`
   namespace can also be deleted after confirming it contains no workloads.

Traefik rolls out its changed configuration during the migration, which may
briefly interrupt Ingress traffic. Stirling PDF's existing PVCs retain its
configuration and documents.
