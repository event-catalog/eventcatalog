---
'@eventcatalog/core': minor
---

feat(core): add a `/api/health` endpoint for load balancers and Kubernetes liveness and readiness probes. It answers 200 with `{"status":"ok"}` and needs no sign-in.
