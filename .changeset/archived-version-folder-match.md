---
'@eventcatalog/core': patch
---

fix(core): a resource is treated as an older version only when it is inside a `versioned` folder. A current resource in a folder whose name contains "versioned", such as `services/unversioned-api/`, was left out of resource lists, ownership and diagrams.
