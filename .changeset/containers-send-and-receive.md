---
"@eventcatalog/core": minor
"@eventcatalog/sdk": minor
---

feat(core,sdk): containers (data stores) can send and receive messages themselves, for change data capture, storage notifications and sink connectors. Add `sends` and `receives` to a container, with optional channels, `delivery_mode` and `edge` labels, as for services. EventCatalog shows them on its diagrams, sidebars and Resources pages, and in the MCP and AI tools (linter, CLI DSL and Studio on the web support follows). In the SDK, use `addEventToDataStore`, `addCommandToDataStore` or `addQueryToDataStore`. Federation indexes, resolves and hydrates them, and now accepts `delivery_mode` on `sends[].to` and `receives[].from` channels.
