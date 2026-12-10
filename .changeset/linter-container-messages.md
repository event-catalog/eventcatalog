---
'@eventcatalog/linter': minor
---

feat(linter): accept `sends` and `receives` on containers (data stores), for messages they send or receive themselves (change data capture, storage notifications, sink connectors), and `detailsPanel.messages`. The linter checks their messages, channels (`to`/`from`) and `receives[].triggers` exist, as for services, and no longer reports a message only a container sends or receives as an orphan.
