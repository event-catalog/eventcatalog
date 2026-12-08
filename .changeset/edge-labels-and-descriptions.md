---
'@eventcatalog/core': minor
'@eventcatalog/sdk': minor
'@eventcatalog/linter': minor
'@eventcatalog/visualiser': minor
'@eventcatalog/exporters': patch
---

feat(core): set your own label and description on diagram edges with `edge`

A service's (or agent's) `sends` and `receives` entries take an `edge` with a `label`, shown on the edge in place of EventCatalog's wording (e.g. "publishes event"), and a `description`, shown when the label is hovered. Systems' `relationships` and `actors` take `edge` too; their flat `label` still works, and `edge.label` wins when both are given.

```yaml
sends:
  - id: payment-requested
    edge:
      label: charges card
      description: Asks Stripe to charge the customer once an order is confirmed.
```

The words show on service, message, channel, domain and system diagrams, in Mermaid exports and on Studio canvases (opened from a diagram or added from the catalog). The SDK keeps `edge` when adding messages to resources and in federation indexes, the linter accepts it, and the HTML export reads a system relationship's or actor's words from it.
