---
keywords:
- EventCatalog domains
- domain skills
- Agent Skills
- MCP Server
sidebar_position: 5.7
sidebar_label: Add skills to domains
title: Add skills to domains
description: Put skill folders in a domain. The MCP server of the domain gives the skills to the agents that connect to it.
---

import AddedIn from '@site/src/components/MDX/AddedIn';
import { SkillsFlow } from '@site/src/components/SkillsFlow';

<AddedIn version="5.23.0" />

A [skill](https://modelcontextprotocol.io/extensions/skills/overview) gives an AI agent instructions for a task. The agent reads the skill only when the task needs it. A skill is a folder with a `SKILL.md` file, in the [Agent Skills](https://agentskills.io/specification) format. The folder can also contain other files, for example a checklist or a template.

In EventCatalog, you can add skills to domains. The [MCP server of the domain](/docs/development/ask-your-architecture/mcp-server/getting-started#connect-to-a-domain-or-system) gives the skills to the agents that connect to it. For example, the Payments domain can have a skill that tells an agent how the Payments team handles refunds.

<SkillsFlow />

:::note Skills are not a resource in EventCatalog
Skills are not a resource in EventCatalog yet. You do not add them to the frontmatter of the domain, and the domain page does not show them. Put the skill folders in the folder of the domain. The MCP server of the domain finds them.
:::

## Add a skill to a domain

1. Make a `skills` folder in the folder of the domain. Put it next to the `index.mdx` file of the domain.
2. Make a folder for the skill in the `skills` folder. The folder name is the name of the skill.
3. Add a `SKILL.md` file to the skill folder.
4. Optional: add other files that the skill uses, for example in a `references` folder.

```text
domains/Payments/
├── index.mdx
├── ubiquitous-language.mdx
└── skills/
    ├── handle-refunds/
    │   ├── SKILL.md
    │   └── references/
    │       └── refund-checklist.md
    └── raise-an-incident/
        └── SKILL.md
```

You do not change the `index.mdx` file of the domain.

## Write the SKILL.md file

:::info The standard skill format
The `SKILL.md` file uses the standard [Agent Skills format](https://agentskills.io/specification). It is not an EventCatalog format. The fields and the structure are the same as for skills that you use with Claude Code and other agents.
:::

Start the `SKILL.md` file with a `name` and a `description` in the frontmatter. Write the instructions for the agent after the frontmatter.

```md title="domains/Payments/skills/handle-refunds/SKILL.md"
---
name: handle-refunds
description: How the Payments team handles refunds. Use when you build, change or debug anything that refunds a customer.
---

# Handling refunds

- A refund is always for an existing payment.
- Amounts are integers in minor units (cents for USD).
- Use the `ReturnReceived` id as the idempotency key.

Before you change a refund event, read `references/refund-checklist.md`.
```

- The `name` must be the same as the name of the skill folder. Use lowercase letters, numbers and hyphens.
- The `description` tells the agent when to use the skill. Name the tasks that the skill is for.

For all the rules and limits, read [Publish skills from a domain or system](/docs/development/ask-your-architecture/mcp-server/skills#write-the-skillmd-file).

## Skills in versioned domains and subdomains

- **Versioned domains:** Put the `skills` folder next to the `index.mdx` file of each version. Each version of the domain has its own skills.
- **Subdomains:** A subdomain has its own `skills` folder, next to its own `index.mdx` file. The MCP server of the subdomain gives these skills to agents. The MCP server of the parent domain does not.

## Give agents access to the skills

The skills of a domain are on the MCP server of that domain. The MCP server needs EventCatalog to run in [server mode](/docs/development/deployment/build-ssr-mode).

1. Get the URL of the MCP server of the domain. Use one of these:
   - On the domain page, select **Connect to MCP server**.
   - Open **Settings > MCP**. Find the domain under **Domain MCP Servers**.
   - Use the pattern `https://your-eventcatalog.com/docs/mcp/domains/{domain-id}`.
2. Add the URL to your MCP client. For example, with Claude Code:

   ```bash
   claude mcp add --transport http payments https://your-eventcatalog.com/docs/mcp/domains/payments
   ```

3. Ask the agent to do a task that a skill describes.

The agent gets the name and the description of each skill when it connects. It reads a skill only when the task matches the description.

To make sure that EventCatalog found the skills, open the URL of the MCP server in your browser. The `skills` field lists the URI of each skill, for example `skill://handle-refunds/SKILL.md`. When a skill is not in the list, look for a warning in the server log.

:::tip Skills for systems
A system can also have skills. Put the `skills` folder next to the `index.mdx` file of the system. The MCP server of the system gives these skills to agents.
:::
