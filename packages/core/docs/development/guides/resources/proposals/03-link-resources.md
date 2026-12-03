---
sidebar_position: 3
keywords:
- EventCatalog proposals
- proposal impacts
- link proposal to ADR
sidebar_label: Link resources, ADRs and diagrams
title: Link resources, ADRs and diagrams
description: Show the resources that a proposal impacts, and link the ADRs and diagrams that belong to it.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.21.0" />

A proposal can link to three things:

| Field | What it links to | Sidebar section |
| --- | --- | --- |
| `impacts` | The resources that the change impacts | **Impacts** |
| `decisions` | The ADRs that came from the review | **Decision records** |
| `diagrams` | Diagrams of the proposed architecture | **Diagrams** |

## Show the resources that a proposal impacts

![The Impacts section in the sidebar of a proposal. It lists the Ordering domain, two services, an event, an entity and a data store](./img/proposal-impacts.png)

Add the `impacts` field to the frontmatter. Give the `type` and the `id` of each resource that the change impacts:

```yaml title="proposals/split-orders-across-warehouses/index.mdx"
impacts:
  # The change impacts the Ordering domain
  - type: domain
    id: ordering
  # The change impacts the Order Service
  - type: service
    id: order-service
  # The change impacts the Order Fulfilment Started event
  - type: event
    id: order-fulfilment-started
```

A proposal can impact these resource types: `domain`, `system`, `service`, `agent`, `event`, `command`, `query`, `channel`, `flow`, `entity`, `container`, `data-product`, `diagram`, `team` and `user`.

The **Impacts** section in the sidebar lists each impacted resource. Select a resource to open its page. EventCatalog does not show a resource that is not in the catalog.

### Link to a specific version

EventCatalog links to the latest version of a resource. To link to a specific version, add the `version` field:

```yaml
impacts:
  - type: service
    id: order-service
    version: 1.0.0
  - type: event
    id: order-fulfilment-started
    version: latest # The same as no version
```

## Link ADRs and diagrams

![The sidebar of a proposal. The Decision records section lists two ADRs. The Diagrams section lists one diagram](./img/proposal-decisions-and-diagrams.png)

### Link ADRs

The review of a proposal often produces [architecture decision records (ADRs)](/docs/development/guides/resources/adrs/introduction). Add the `decisions` field to link these ADRs:

```yaml title="proposals/real-time-search-indexing/index.mdx"
decisions:
  - id: adr-001-use-transactional-outbox
  - id: adr-003-offload-async-work-to-worker
```

The **Decision records** section in the sidebar lists each ADR. A reader of the proposal can open each decision that came from it.

### Link diagrams

Add the `diagrams` field to link [diagrams](/docs/development/bring-your-own-documentation/diagrams/introduction). For example, a diagram that compares the current architecture with the proposed architecture:

```yaml title="proposals/real-time-search-indexing/index.mdx"
diagrams:
  - id: real-time-indexing-pipeline
```

The **Diagrams** section in the sidebar lists each diagram.

You can keep a diagram in the folder of its proposal:

```txt
proposals/
  real-time-search-indexing/
    index.mdx
    diagrams/
      real-time-indexing-pipeline/
        index.mdx
```

## Hide a section

To hide a section in the sidebar, use `detailsPanel`:

```yaml
detailsPanel:
  impacts:
    visible: false
  decisions:
    visible: false
  diagrams:
    visible: false
```

## Next steps

- [Model proposal relationships](/docs/development/guides/resources/proposals/relationships)
- [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems)
