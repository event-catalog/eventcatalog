---
'@eventcatalog/core': patch
---

fix(core): the assistant and MCP tools find a resource from its name, acronym or a differently written id

When exactly one resource matches (for example `OrdersService` for `orders-service`), the tools return it with a note giving its real id, instead of failing with a list of suggestions. `getResources` searches every collection in one call when given a search term and no collection. `getResource` gives the real version of the resources a page points at, in place of `latest`. Custom documentation tools now return a `link` for each page, so answers no longer link to pages that don't exist.
