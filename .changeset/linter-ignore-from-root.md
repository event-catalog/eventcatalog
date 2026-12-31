---
'@eventcatalog/linter': patch
---

fix(linter): match ignore patterns with a slash (such as the default `dependencies/**`) from the catalog's root, as `.gitignore` does. A pattern such as `drafts/**` no longer skips nested `drafts` folders: use `drafts/` to skip them at any depth. Patterns in `overrides` still match at any depth
