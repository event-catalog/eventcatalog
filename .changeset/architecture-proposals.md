---
'@eventcatalog/core': minor
'@eventcatalog/linter': minor
'@eventcatalog/sdk': patch
---

Add proposals, a new resource for documenting a change to your architecture before you build it. Put a proposal in any `proposals/` folder (at the root, or inside a domain or system) and give it a `status` (`draft`, `in-review`, `accepted` or `rejected`). Link it to the resources it `impacts`, the ADRs that came from its review (`decisions`), its `diagrams`, and the proposals it `supersedes`; each shows in the proposal's sidebar, and a superseded proposal shows a banner linking to its replacement. Domains and systems can list their `proposals`, which adds a Proposals page to their Quick Reference. Proposals are in Browse (grouped by status), Discover (with a status filter), search, team and user Owned Resources pages, llms.txt, and the MCP server and AI chat, including domain and system scoped MCP servers. The linter validates proposals and their references, and the SDK no longer reads proposals nested in a domain or system as domains or systems.
