---
'@eventcatalog/create-eventcatalog': patch
---

fix(create-eventcatalog): skip prompts when nothing can answer them, and accept `--skills` or `--no-skills`

A terminal that is not a TTY, or a run with `CI` set, no longer waits for the organization name or the skills question. Skills are left out unless `--skills` is passed. `--no-skills` skips them on an interactive terminal too.
