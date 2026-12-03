---
sidebar_position: 1
keywords:
- EventCatalog proposals
- architecture proposals
- RFC
- design proposals
sidebar_label: What are proposals?
title: What are proposals?
description: Document a change to your architecture before you build it, and follow it from draft to decision.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.21.0" />

A proposal is a document about a change that you want to make to your architecture. For example, a new service, a new event, or a change to how two domains communicate.

In EventCatalog, a proposal is a resource. It is in the same catalog as the [domains](/docs/development/guides/domains/introduction), [services](/docs/development/guides/resources/services/introduction) and [messages](/docs/development/guides/resources/messages/what-are-messages) that it changes.

![A proposal page in EventCatalog. The sidebar shows the resources that the proposal impacts, its diagrams, its authors and its owners](./img/proposal-overview.png)

## Why use proposals

Architects usually write proposals in wikis, slide decks or chat threads. These tools do not know about your architecture. When you document a proposal in EventCatalog, your team gets:

- **Context.** Reviewers see the problem, the proposed change and the impacted resources on one page.
- **The correct reviewers.** The [owners](/docs/development/guides/owners/what-are-teams-and-users) of the impacted resources are the teams that must review the proposal.
- **A record of each idea.** Accepted and rejected proposals stay in the catalog. A team can read why the organization accepted or rejected an idea.
- **A history.** A proposal can supersede an earlier proposal. A reader can follow an idea from the first proposal to the current plan.
- **Docs-as-code.** A proposal is a Markdown file in git. You write it and review it in a pull request.

## Proposals and ADRs

[Architecture decision records (ADRs)](/docs/development/guides/resources/adrs/introduction) and proposals do different jobs.

| | Proposal | ADR |
| --- | --- | --- |
| What it records | A change that you want to make | One decision and the reason for it |
| When you write it | Before the decision | When you make the decision |
| Size | It can contain many decisions | One decision |
| What comes after it | ADRs and changes to your architecture | The implementation |

The review of a proposal often produces ADRs. Link the proposal to these ADRs with the `decisions` field. Read [Link resources, ADRs and diagrams](/docs/development/guides/resources/proposals/link-resources).

## Lifecycle statuses

Each proposal must have a `status` field. Use one of these values:

| Status | What it means |
| --- | --- |
| `draft` | The author writes the proposal. It is not ready for review. |
| `in-review` | The owners of the impacted resources read the proposal and give feedback. |
| `accepted` | The teams agree to the change. |
| `rejected` | The teams do not agree to the change. The proposal stays in the catalog as a record. |

EventCatalog shows the status as a badge on the proposal page. A `rejected` proposal also shows a warning banner at the top of its page.

## Find proposals in your catalog

You can find proposals in these locations:

- **The sidebar.** Select **Browse** > **Proposals**. EventCatalog groups the proposals by status.
- **The discover page.** Select **Discover**, then select **Proposals** in **Kind**. Use the **Status** filter to show one status.
- **Search.** Search shows proposals with the type **Proposal**.
- **Domains and systems.** A domain or a system can list its proposals. Read [Add proposals to domains and systems](/docs/development/guides/resources/proposals/domains-and-systems).

![The Proposals discover page. A Status filter is on the left. The table shows each proposal with its summary, status and date](./img/discover-proposals.png)

## Next steps

- [Create a proposal](/docs/development/guides/resources/proposals/create-proposals)
- [Link resources, ADRs and diagrams](/docs/development/guides/resources/proposals/link-resources)
- [Model proposal relationships](/docs/development/guides/resources/proposals/relationships)
- [Proposals reference](/docs/development/guides/resources/proposals/reference)
