---
'@eventcatalog/core': patch
---

fix(core): the assistant can leave out a resource's version, so its tool calls aren't rejected and retried

getResource, getMessagesProducedOrConsumedByResource, getSchemaForResource, getDataProductInputs, getDataProductOutputs and getArchitectureDiagramAsMermaid now use the latest version when none is given, as the MCP server's tools already did.
