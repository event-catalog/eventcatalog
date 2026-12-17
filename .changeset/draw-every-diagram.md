---
'@eventcatalog/core': patch
---

fix(core): draw Mermaid and PlantUML diagrams on every page that renders markdown

Diagrams in guides, runbooks and other resource docs, teams, users, changelogs and examples stayed on "Loading graph...". They are now drawn on every page, and a Mermaid diagram that can't be drawn shows the error instead of loading forever.
