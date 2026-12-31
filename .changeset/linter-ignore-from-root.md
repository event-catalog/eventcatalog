---
'@eventcatalog/linter': patch
---

fix(linter): match patterns with a slash in `ignorePatterns` (such as the default `dependencies/**`) and `overrides` from the catalog's root, as `.gitignore` does. A pattern such as `drafts/**` no longer matches nested `drafts` folders: use `drafts/` to match them at any depth
