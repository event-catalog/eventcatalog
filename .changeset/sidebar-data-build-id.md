---
'@eventcatalog/core': patch
---

fix(core): load the sidebar and search data for the current deploy. Browsers and CDNs cache them for up to a day, so after a deploy the sidebar could show the previous deploy's data (e.g. without a schema added since) until the cache expired. Their URLs now include the build, so each deploy fetches its own.
