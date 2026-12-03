---
keywords:
- EventCatalog proposals
- proposal frontmatter
sidebar_label: Reference
title: Proposals reference
description: Frontmatter fields, paths and routes for proposals in EventCatalog.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.21.0" />

This page lists the fields, paths and routes for proposals.

## Paths

You can create a proposal in any `proposals` folder:

```txt
/proposals/{Proposal Name}/index.mdx
/domains/{Domain Name}/proposals/{Proposal Name}/index.mdx
/systems/{System Name}/proposals/{Proposal Name}/index.mdx
```

Versioned proposals use this path:

```txt
/proposals/{Proposal Name}/versioned/{version}/index.mdx
```

## Routes

| Route | Description |
|-------|-------------|
| `/docs/proposals/{proposal-id}/{version}` | The page of the proposal. |
| `/docs/domains/{domain-id}/{version}/proposals` | The proposals that a domain lists. Read [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems). |
| `/docs/systems/{system-id}/{version}/proposals` | The proposals that a system lists. |
| `/discover/proposals` | All the proposals in the catalog, with a status filter. |

## Required fields

### `id` {#id}

- Type: `string`

The unique id of the proposal. EventCatalog uses it for URLs and references.

```md title="Example"
---
id: split-orders-across-warehouses
---
```

### `name` {#name}

- Type: `string`

The display name of the proposal.

```md title="Example"
---
name: Split orders across warehouses
---
```

### `version` {#version}

- Type: `string`

The version of the proposal.

```md title="Example"
---
version: 0.1.0
---
```

### `status` {#status}

- Type: `draft`, `in-review`, `accepted` or `rejected`

The lifecycle status of the proposal. EventCatalog shows the status on the page of the proposal. The sidebar and the discover page group and filter proposals by status.

```md title="Example"
---
status: in-review
---
```

## Optional fields

### `summary` {#summary}

- Type: `string`

A short summary. EventCatalog shows it in lists, in search and at the top of the page.

```md title="Example"
---
summary: Let one order be fulfilled from more than one warehouse.
---
```

### `date` {#date}

- Type: `date`

The date of the proposal. EventCatalog shows it on the page of the proposal. It sorts proposals by date, with the newest proposal first.

```md title="Example"
---
date: 2026-11-18
---
```

### `authors` {#authors}

- Type: `array`

The teams or users that wrote the proposal. The **Authors** section in the sidebar lists them.

```md title="Example"
---
authors:
  - dboyne
---
```

### `owners` {#owners}

- Type: `array`

The teams or users that own the proposal.

```md title="Example"
---
owners:
  - ordering-platform
---
```

### `impacts` {#impacts}

- Type: `array`

The resources that the change impacts. Each item has a `type`, an `id` and an optional `version`. Read [Link resources, ADRs and diagrams](/docs/development/guides/resources/proposals/link-resources).

```md title="Example"
---
impacts:
  - type: service
    id: order-service
  - type: event
    id: order-fulfilment-started
    version: 1.0.0
---
```

The supported resource types are `domain`, `system`, `service`, `agent`, `event`, `command`, `query`, `channel`, `flow`, `entity`, `container`, `data-product`, `diagram`, `team` and `user`.

### `decisions` {#decisions}

- Type: `array`

The [ADRs](/docs/development/guides/resources/adrs/introduction) that came from the review of the proposal.

```md title="Example"
---
decisions:
  - id: adr-001-use-transactional-outbox
---
```

### `diagrams` {#diagrams}

- Type: `array`

The [diagrams](/docs/development/bring-your-own-documentation/diagrams/introduction) that belong to the proposal.

```md title="Example"
---
diagrams:
  - id: split-orders-current-vs-proposed
---
```

### `supersedes` {#supersedes}

- Type: `array`

The proposals that this proposal replaces. Read [Model proposal relationships](/docs/development/guides/resources/proposals/relationships).

```md title="Example"
---
supersedes:
  - id: hourly-search-reindex
---
```

### `supersededBy` {#supersededBy}

- Type: `array`

The proposals that replace this proposal.

```md title="Example"
---
supersededBy:
  - id: real-time-search-indexing
---
```

### `badges` {#badges}

- Type: `array`

Badges on the page of the proposal.

```md title="Example"
---
badges:
  - content: Fulfilment
    backgroundColor: blue
    textColor: blue
---
```

### `repository` {#repository}

- Type: `object`

A code repository for the proposal. The **Code** section in the sidebar links to it.

```md title="Example"
---
repository:
  url: https://github.com/acme/split-orders-spike
  language: TypeScript
---
```

### `attachments` {#attachments}

- Type: `array`

Links to other documents, for example a whiteboard or a spreadsheet. The **Attachments** section in the sidebar lists them.

```md title="Example"
---
attachments:
  - url: https://miro.com/app/board/split-orders
    title: Split orders whiteboard
---
```

### `detailsPanel` {#detailsPanel}

- Type: `object`

Shows or hides sections in the sidebar of the proposal. Each section is visible when you do not set it.

```md title="Example"
---
detailsPanel:
  impacts:
    visible: true
  decisions:
    visible: true
  diagrams:
    visible: true
  relationships:
    visible: false
  authors:
    visible: true
  owners:
    visible: true
  repository:
    visible: true
  changelog:
    visible: true
---
```

## Custom sidebar

You can replace the sidebar of a proposal with a `sidebar.json` file next to its `index.mdx`. Read [Customize the resource sidebar](/docs/development/customization/resource-sidebar).

A proposal has these predefined sections:

| Token | Section |
| --- | --- |
| `$quick-reference` | Quick Reference |
| `$impacts` | Impacts |
| `$decision-records` | Decision records |
| `$diagrams` | Diagrams |
| `$supersedes` | Supersedes |
| `$superseded-by` | Superseded by |
| `$authors` | Authors |
| `$owners` | Owners |
| `$code` | Code |
| `$attachments` | Attachments |

## Custom properties

You can add metadata for your organization with frontmatter fields that start with `x-`. Read [Custom properties on resources](/docs/development/customization/custom-properties).
