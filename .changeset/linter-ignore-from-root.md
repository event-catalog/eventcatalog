---
'@eventcatalog/linter': patch
---

fix(linter): match ignore patterns with a slash (such as the default `dependencies/**`) from the catalog's root, as `.gitignore` does. Start a pattern with `**/` to match it at any depth
