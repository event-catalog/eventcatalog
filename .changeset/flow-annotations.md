---
'@eventcatalog/core': minor
'@eventcatalog/visualiser': minor
'@eventcatalog/linter': minor
'@eventcatalog/sdk': minor
---

Flows can pin notes to their steps with `annotations` in the frontmatter (a title, the steps it covers, and optionally a description and a colour). The flow diagram keeps those steps together and draws a tinted box around them, with the title above it and the description shown when the title is hovered or focused. Dragging the title moves the steps in the box. The linter reports annotations on steps that aren't in the flow, and the SDK's `Flow` type has `annotations`.

The flow walkthrough has a new look: it starts as a small "Walk through" button, shows a segment per step as progress, lists the ways on at a branch (click one or press its number), and shows the keys for Back and Next on their buttons.
