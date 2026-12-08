---
sidebar_position: 3
keywords:
- MCP Server
- Agent Skills
- Skills over MCP
sidebar_label: Publish skills
title: Publish skills from a domain or system
description: Add Agent Skills to a domain or a system. Its MCP server gives the skills to the agents that connect to it.
---

import AddedIn from '@site/src/components/MDX/AddedIn';

<AddedIn version="5.23.0" />

A domain or a system can publish skills on its MCP server. A skill tells an agent how the team does a task in that domain or system. For example, a skill can tell an agent how the Payments team handles refunds.

Agents that connect to the [MCP server of the domain or system](/docs/development/ask-your-architecture/mcp-server/getting-started#connect-to-a-domain-or-system) get its skills. They also get the resources and the tools of that domain or system.

## What is a skill?

A skill is a folder that contains a `SKILL.md` file. The `SKILL.md` file has instructions for an agent. The folder can also contain other files that the instructions refer to, for example a checklist, a template or a script.

EventCatalog uses the [Agent Skills](https://agentskills.io/specification) format. Claude Code and other agents use the same format for skills on your computer.

EventCatalog gives the skills to agents with the [Skills over MCP](https://modelcontextprotocol.io/extensions/skills/overview) extension of the Model Context Protocol (SEP-2640).

## Add a skill

1. Make a `skills` folder in the folder of the domain or the system. Put it next to the `index.mdx` file.
2. Make a folder for the skill in the `skills` folder. The folder name is the name of the skill.
3. Add a `SKILL.md` file to the skill folder.
4. Add other files that the skill uses, for example in a `references` folder.

```text
domains/Payments/
├── index.mdx
└── skills/
    └── handle-refunds/
        ├── SKILL.md
        └── references/
            └── refund-checklist.md
```

For a system, add the `skills` folder to the folder of the system:

```text
domains/Payments/systems/payment-processing-system/
├── index.mdx
└── skills/
    └── debug-failed-payments/
        └── SKILL.md
```

For a versioned domain or system, put the `skills` folder next to the `index.mdx` file of that version. Each version then has its own skills.

## Write the SKILL.md file

The `SKILL.md` file starts with frontmatter. The frontmatter must have a `name` and a `description`. The instructions for the agent come after the frontmatter.

```md title="domains/Payments/skills/handle-refunds/SKILL.md"
---
name: handle-refunds
description: How the Payments team handles refunds. Use when you build, change or debug anything that refunds a customer.
---

# Handling refunds

1. Fulfilment publishes `ReturnReceived` when a returned order arrives.
2. The Payment API turns it into a `RefundRequested` event.
3. The Payment Worker issues the refund at Stripe.

Before you change a refund event, read `references/refund-checklist.md`.
```

| Field | Required | Rules |
|---|---|---|
| `name` | Yes | Lowercase letters, numbers and hyphens, 64 characters or fewer. It must be the same as the name of the skill folder |
| `description` | Yes | 1024 characters or fewer. Tell the agent what the skill does and when to use it |

The agent reads the `description` to decide when to use the skill. Write a description that names the tasks that the skill is for.

Refer to other files with paths from the skill folder, for example `references/refund-checklist.md`.

### Limits

EventCatalog does not publish a skill that breaks one of these rules:

- The skill folder has no `SKILL.md` file.
- The `name` or the `description` is missing or is not correct.
- The skill has more than 512 files.
- The files of the skill are larger than 16 MiB in total.

EventCatalog writes a warning to the server log for each skill that it does not publish.

## Connect an agent

Connect your MCP client to the MCP server of the domain or the system. Use the URL from [Connect to a domain or system](/docs/development/ask-your-architecture/mcp-server/getting-started#connect-to-a-domain-or-system). For example, with Claude Code:

```bash
claude mcp add --transport http payments https://your-eventcatalog.com/docs/mcp/domains/payments
```

Ask the agent to do a task that a skill describes. For example: "I need to add partial refunds to the Payment Worker. What do I need to know?"

The agent gets a list of the skills when it connects. It reads a skill only when the task matches the description of the skill.

### Clients that do not support Skills over MCP

Some MCP clients do not support the Skills over MCP extension yet. These clients can use the skills too:

- The server instructions list each skill with its description and its URI.
- The client reads the `SKILL.md` file and the other files with `resources/read`.

## How the server shows skills

The MCP server of a domain or system with skills does these things:

- It declares the `io.modelcontextprotocol/skills` extension in its capabilities.
- It lists the skills with `skills/list`, and returns one skill with `skills/get`.
- It gives each file of a skill as a resource with a `skill://` URI, for example `skill://handle-refunds/references/refund-checklist.md`.
- It adds the list of skills to the server instructions.

For each skill, `skills/list` returns the frontmatter of the skill. It also returns the SHA-256 digest and the size of each file. The client uses the digests to make sure that the files that it reads are the files in the list.

```json
{
  "skills": [
    {
      "uri": "skill://handle-refunds/SKILL.md",
      "frontmatter": {
        "name": "handle-refunds",
        "description": "How the Payments team handles refunds. Use when you build, change or debug anything that refunds a customer."
      },
      "resources": [
        { "uri": "skill://handle-refunds/SKILL.md", "digest": "sha256:5910d7e7…", "size": 1267 },
        { "uri": "skill://handle-refunds/references/refund-checklist.md", "digest": "sha256:dc7cec7a…", "size": 395 }
      ]
    }
  ]
}
```

The [health response](/docs/development/ask-your-architecture/mcp-server/getting-started#verify-the-server) of the server also lists the URI of each skill in `skills`.

:::note Skills are only on domain and system servers
The MCP server of the whole catalog (`/docs/mcp`) does not publish skills.
:::

:::tip Trust and approval
MCP clients treat skills from an MCP server as content that they do not trust. A client can ask the user before it runs a script from a skill. A client can also ask the user before it gives a skill more permissions, for example with `allowed-tools`.
:::
