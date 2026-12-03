---
sidebar_position: 2
keywords:
- EventCatalog proposals
- create a proposal
sidebar_label: Create a proposal
title: Create a proposal
description: Add a proposal for a change to your architecture to your catalog.
---

import AddedIn from '@site/src/components/MDX/AddedIn';
import PromptBox from '@site/src/components/MDX/PromptBox';
import ProjectTree from '@site/src/components/MDX/ProjectTree';

<AddedIn version="5.21.0" />

A proposal documents a change that you want to make to your architecture. This page shows you how to add a proposal to your catalog.

![A proposal page in EventCatalog with its title, summary, status badge and date](./img/proposal-overview.png)

## Create a proposal

### Create a proposal with an AI agent

<PromptBox preview="Create a new EventCatalog proposal">
Read https://www.eventcatalog.dev/docs/development/guides/resources/proposals/create-proposals.md and https://www.eventcatalog.dev/docs/development/guides/resources/proposals/reference.md then help me create a new EventCatalog proposal in my catalog.

Ask me for the problem, the proposed change, the open questions, the status, the date, the authors, and the resources that the change impacts. Ask me if the proposal belongs at the root of the catalog or inside a domain or a system. Then create the correct proposals/{'{Proposal Name}'}/index.mdx, domains/{'{Domain Name}'}/proposals/{'{Proposal Name}'}/index.mdx, or systems/{'{System Name}'}/proposals/{'{Proposal Name}'}/index.mdx file with frontmatter and starter markdown.

If I do not know the status, use draft. If I do not give a date, use today's date. If the proposal changes resources that are in the catalog, add them to impacts.
</PromptBox>

Copy this prompt into your coding agent. The agent asks you for the details of the proposal. Then it creates the folder and the first draft of the proposal.

### Create a proposal manually

Proposals are in `proposals` folders. EventCatalog finds each `index.mdx` file in a `proposals` folder. The `proposals` folder can be at any location in your catalog.

You can put a proposal at the root of your catalog:

<ProjectTree
  items={[
    {
      name: 'proposals',
      type: 'folder',
      defaultOpen: true,
      children: [
        {
          name: 'split-orders-across-warehouses',
          type: 'folder',
          defaultOpen: true,
          children: [{ name: 'index.mdx', highlight: true }],
        },
      ],
    },
  ]}
/>

You can also put a proposal in the folder of the domain or the system that it changes:

<ProjectTree
  items={[
    {
      name: 'domains',
      type: 'folder',
      defaultOpen: true,
      children: [
        {
          name: 'Ordering',
          type: 'folder',
          defaultOpen: true,
          children: [
            { name: 'index.mdx' },
            {
              name: 'proposals',
              type: 'folder',
              defaultOpen: true,
              children: [
                {
                  name: 'split-orders-across-warehouses',
                  type: 'folder',
                  defaultOpen: true,
                  children: [{ name: 'index.mdx', highlight: true }],
                },
              ],
            },
          ],
        },
      ],
    },
  ]}
/>

The folder does not link the proposal to the domain or the system. To show a proposal on the page of a domain or a system, read [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems).

## Create the proposal file

Create an `index.mdx` file for the proposal. This example has all the required fields:

```md title="proposals/split-orders-across-warehouses/index.mdx"
---
# Unique identifier for the proposal. EventCatalog uses it for URLs and references.
id: split-orders-across-warehouses

# Display name of the proposal.
name: Split orders across warehouses

# Version of the proposal.
version: 0.1.0

# Lifecycle status: draft, in-review, accepted or rejected.
status: draft
---

## Problem

When no warehouse has every item in stock, we cancel the order.

## Proposal

Split the order into shipments. One warehouse fulfils each shipment.

## Open questions

- Do we charge delivery once for each order or once for each shipment?
```

## Add optional fields

Add a summary, a date, authors, owners and the resources that the change impacts:

```md title="proposals/split-orders-across-warehouses/index.mdx"
---
id: split-orders-across-warehouses
name: Split orders across warehouses
version: 0.1.0
status: in-review

# Short summary. EventCatalog shows it in lists, in search and at the top of the page.
summary: Let one order be fulfilled from more than one warehouse.

# Date of the proposal. EventCatalog shows it on the page and sorts proposals by it.
date: 2026-11-18

# Teams or users that wrote the proposal.
authors:
  - dboyne

# Teams or users that own the proposal.
owners:
  - ordering-platform

# Resources that the change impacts.
impacts:
  - type: service
    id: order-service
  - type: event
    id: order-fulfilment-started

# Badges on the proposal page.
badges:
  - content: Fulfilment
    backgroundColor: blue
    textColor: blue
---
```

For each field, read the [proposals reference](/docs/development/guides/resources/proposals/reference).

## Recommended body structure

EventCatalog does not require a body structure. Many teams use these sections:

- **Problem.** The problem that the change solves.
- **Proposal.** The change that you propose, and how it works.
- **Alternatives.** The other approaches that you examined, and why you did not select them.
- **Open questions.** The questions that the review must answer.
- **Outcome.** When the review is complete, add the decision and the reason for it.

You can use all Markdown content and MDX components in the body. For example, headings, tables, code blocks and diagrams.

## Next steps

- [Link resources, ADRs and diagrams](/docs/development/guides/resources/proposals/link-resources)
- [Model proposal relationships](/docs/development/guides/resources/proposals/relationships)
- [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems)
