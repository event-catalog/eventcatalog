---
keywords:
- EventCatalog domains
- domain ADRs
- domain proposals
sidebar_position: 5.5
sidebar_label: Add ADRs and proposals to domains
title: Add ADRs and proposals to domains
description: Link architecture decision records and proposals to your domains.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

A domain can show the decisions that apply to it and the changes that teams propose for it:

- [Architecture decision records (ADRs)](/docs/development/guides/resources/adrs/introduction) record decisions and the reasons for them.
- [Proposals](/docs/development/guides/resources/proposals/introduction) document changes that teams want to make.

You link ADRs and proposals to a domain in different locations:

| Resource | Where you add the link | Where the domain shows it |
| --- | --- | --- |
| ADR | The `appliesTo` field of the ADR | **Decision Records** in the domain sidebar |
| Proposal | The `proposals` field of the domain | **Proposals** in Quick Reference |

## Add ADRs to a domain

Add the domain to the `appliesTo` field of the ADR. You do not change the domain file.

```md title="/adrs/choose-kafka/index.mdx"
---
id: choose-kafka
name: Choose Kafka for domain event distribution
version: 1.0.0
status: accepted
date: 2026-05-26
appliesTo:
  - type: domain
    id: Orders
---
```

The **Decision Records** section in the domain sidebar lists each ADR that applies to the domain. The domain [Resources page](/docs/development/guides/domains/add-resources-to-domains/domain-resources-page) also lists these ADRs, with the relationship **Governed by**.

For more information, read [Add ADRs to resources](/docs/development/guides/resources/adrs/linking-resources).

## Add proposals to a domain

<AddedIn version="5.21.0" />

Add the `proposals` field to the domain file. Give the `id` of each proposal:

```md title="/domains/Orders/index.mdx"
---
id: Orders
name: Orders
version: 1.0.0
proposals:
  - id: split-orders-across-warehouses
  - id: graphql-gateway-for-checkout
---
```

When the domain lists proposals, Quick Reference in the domain sidebar shows a **Proposals** link. The link opens a table of the proposals, with the status of each proposal.

![The Proposals page of the Ordering domain. Quick Reference in the sidebar has a Proposals link. The table shows each proposal with its status, version and summary](../../resources/proposals/img/domain-proposals.png)

EventCatalog uses the latest version of each proposal. When none of the listed proposals is in the catalog, EventCatalog does not show the **Proposals** link.

For more information, read [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems).
