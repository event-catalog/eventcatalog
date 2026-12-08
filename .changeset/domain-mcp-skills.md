---
'@eventcatalog/core': minor
---

feat(core): domains and systems can publish Agent Skills on their MCP server (Skills over MCP, SEP-2640). Skills in a domain's or system's `skills/<name>/SKILL.md` are listed with `skills/list` and `skills/get` on `/docs/mcp/domains/<id>` and `/docs/mcp/systems/<id>`, and their files are served as `skill://` resources
