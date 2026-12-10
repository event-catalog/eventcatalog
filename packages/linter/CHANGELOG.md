# @eventcatalog/linter

## 1.7.0

### Minor Changes

- ee1cb45: feat(linter): accept `sends` and `receives` on containers (data stores), for messages they send or receive themselves (change data capture, storage notifications, sink connectors), and `detailsPanel.messages`. The linter checks their messages, channels (`to`/`from`) and `receives[].triggers` exist, as for services, and no longer reports a message only a container sends or receives as an orphan.

### Patch Changes

- Updated dependencies [438a904]
  - @eventcatalog/sdk@2.35.0

## 1.6.0

### Minor Changes

- 0ef2884: feat(core): set your own label and description on diagram edges with `edge`

  A service's (or agent's) `sends` and `receives` entries take an `edge` with a `label`, shown on the edge in place of EventCatalog's wording (e.g. "publishes event"), and a `description`, shown when the label is hovered. Systems' `relationships` and `actors` take `edge` too; their flat `label` still works, and `edge.label` wins when both are given.

  ```yaml
  sends:
    - id: payment-requested
      edge:
        label: charges card
        description: Asks Stripe to charge the customer once an order is confirmed.
  ```

  The words show on service, message, channel, domain and system diagrams, in Mermaid exports and on Studio canvases (opened from a diagram or added from the catalog). The SDK keeps `edge` when adding messages to resources and in federation indexes, the linter accepts it, and the HTML export reads a system relationship's or actor's words from it.

- 547f6f5: Flows can pin notes to their steps with `annotations` in the frontmatter (a title, the steps it covers, and optionally a description and a colour). The flow diagram keeps those steps together and draws a tinted box around them, with the title above it and the description shown when the title is hovered or focused. Dragging the title moves the steps in the box. The linter reports annotations on steps that aren't in the flow, and the SDK's `Flow` type has `annotations`.

  The flow walkthrough has a new look: it starts as a small "Walk through" button, shows a segment per step as progress, lists the ways on at a branch (click one or press its number), and shows the keys for Back and Next on their buttons.

### Patch Changes

- Updated dependencies [0ef2884]
- Updated dependencies [547f6f5]
  - @eventcatalog/sdk@2.34.0

## 1.5.1

### Patch Changes

- b50344d: chore(deps): update dependencies with security fixes (glob 14, @astrojs/node, rimraf, cross-spawn)
- Updated dependencies [b50344d]
  - @eventcatalog/sdk@2.33.2

## 1.5.0

### Minor Changes

- 908bd74: Add proposals, a new resource for documenting a change to your architecture before you build it. Put a proposal in any `proposals/` folder (at the root, or inside a domain or system) and give it a `status` (`draft`, `in-review`, `accepted` or `rejected`). Link it to the resources it `impacts`, the ADRs that came from its review (`decisions`), its `diagrams`, and the proposals it `supersedes`; each shows in the proposal's sidebar, and a superseded proposal shows a banner linking to its replacement. Domains and systems can list their `proposals`, which adds a Proposals page to their Quick Reference. Proposals are in Browse (grouped by status), Discover (with a status filter), search, team and user Owned Resources pages, llms.txt, and the MCP server and AI chat, including domain and system scoped MCP servers. The linter validates proposals and their references, and the SDK no longer reads proposals nested in a domain or system as domains or systems.

### Patch Changes

- Updated dependencies [908bd74]
  - @eventcatalog/sdk@2.33.1

## 1.4.0

### Minor Changes

- e6aa9f4: feat(core): channels can have a `type` of `queue`, `topic` or `stream`, for how they deliver messages. Each type has its own label and icon on its card in diagrams and Studio, and its own icon in the sidebar, and is shown in `<ChannelInformation />`. A dead letter channel with a type is labelled as one, e.g. "Dead Letter Queue".
- e6aa9f4: feat(core): document dead letter channels. A channel can point to the channel it sends undeliverable messages to with `deadLetterChannel`, which is then drawn with a red border and a dark "Dead Letter Channel" badge with a stop sign icon (in diagrams and Studio), given a stop sign icon and "Dead Letter Channel" and "Dead Letters From" sections in the sidebar, and joined to its source channels by a dashed red "dead-letters to" edge that leaves the bottom of the channel and turns right into the dead letter channel, laid out below the channel's consumers, and linked from `<ChannelInformation />`. Federation carries `deadLetterChannel` through the catalog index and resolves it like `routes`, so a missing dead letter channel is reported.

### Patch Changes

- Updated dependencies [e6aa9f4]
- Updated dependencies [e6aa9f4]
  - @eventcatalog/sdk@2.33.0

## 1.3.3

### Patch Changes

- c8b2e85: Allow `QUERY`, `HEAD` and `OPTIONS` as the `operation.method` of a message, so endpoints that use the HTTP `QUERY` method (OpenAPI 3.2 `query` operations) can be documented
- Updated dependencies [c8b2e85]
  - @eventcatalog/sdk@2.32.2

## 1.3.2

### Patch Changes

- Updated dependencies [adfd873]
  - @eventcatalog/sdk@2.32.1

## 1.3.1

### Patch Changes

- 87dfb50: fix(linter): users and teams synced from `directory.sources` in `eventcatalog.config.js` (for example `githubDirectory()`) no longer fail `refs/owner-exists`. The linter loads the catalog's `.env` and runs each directory source the same way EventCatalog does. If a source can't be loaded (no token or no network), it uses the users and teams that source synced into `.eventcatalog/store/directory.json` the last time EventCatalog ran. If there are none, it skips `refs/owner-exists` and prints a warning instead of reporting every synced owner as missing

## 1.3.0

### Minor Changes

- de4a87a: feat(core): attach any specification file to a service, domain or message with `type: generic`, such as a WSDL, an XML Schema, or a JSON or YAML contract. Each gets a page that shows its source (XML, JSON and YAML are highlighted) and is listed in the sidebar, the resource's badges, the Schema Explorer and the visualiser, with an optional custom `icon`

  feat(core): the Schema Explorer filters list every format in the catalog (XML, YAML, GraphQL and more) with counts that follow the selected types, in a compact redesign; specification pages show their source in the Schema Explorer's code box

### Patch Changes

- Updated dependencies [de4a87a]
  - @eventcatalog/sdk@2.32.0

## 1.2.4

### Patch Changes

- Updated dependencies [20f3ed3]
  - @eventcatalog/sdk@2.31.2

## 1.2.3

### Patch Changes

- ec9d224: Remove the `hidden` frontmatter field from resources, resource docs, users and teams. Resources that set `hidden: true` are now shown in the catalog, MCP server, API catalog, search and exports; the linter reports `hidden` as an unknown field.
- Updated dependencies [ec9d224]
  - @eventcatalog/sdk@2.31.1

## 1.2.2

### Patch Changes

- Updated dependencies [234b262]
  - @eventcatalog/sdk@2.31.0

## 1.2.1

### Patch Changes

- 0ffe246: Upgrade zod from 3 to 4.6.6, which fixes a denial of service (SNYK-JS-ZOD-20510278). Lint messages and rules are unchanged.

## 1.2.0

### Minor Changes

- eb79ef0: Flow steps can reference channels (`channel: { id, version }`), drawn as channel nodes with a link to their docs. A step's `title` is now optional and defaults to the name of what it references (or the actor, external system or custom node's name, or the step's id); a custom node's `title` defaults to the step's title. Mistakes in flows no longer fail silently: unknown step properties fail the build (custom ones must start with `x-`), steps that use two node types or both `next_step` and `next_steps` fail with a message naming the step and what to change, and a `next_step` to a step that doesn't exist, or a reference to a resource that isn't in the catalog, logs a warning naming the flow and step. The step `type` field is still accepted but ignored. The linter checks the same rules, adds `refs/flow-step-exists` for next steps that aren't in the flow, and checks channel references in flow steps. The SDK adds `FlowBuilder.addChannelStep`, `channel` on `FlowStep`, an optional `title`, and accepts system and channel references when parsing an index.

### Patch Changes

- eb79ef0: Explain a missing or invalid ADR `status` or `date` clearly. A missing `date` was reported as `` Expected type `"date"`, received `"object"`  `` (with the field name garbled) by the build, and as `Invalid date` by the linter. The build now reports `Required: a date, e.g. 2026-06-01` or `Invalid date: use a date, e.g. 2026-06-01`, and a missing status lists the allowed values. The linter reports a missing date as missing.
- eb79ef0: Fix several `npm audit` findings in new catalogs: upgrade `astro-seo` to 1.x (it no longer installs `@astrojs/check`) and `hono` to a version with the `hono/jsx` XSS fix, remove `shelljs` from core, and replace `fast-glob` with `glob` in the linter.
- eb79ef0: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- eb79ef0: Stop `structure/unrecognised-file` reporting usage examples in a message's `examples/` folder (events, commands and queries, including versioned ones). They're loaded by EventCatalog as examples, not resources.
- eb79ef0: fix(linter): treat a resource id such as `__proto__` as any other id, rather than crashing
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
  - @eventcatalog/sdk@2.30.0

## 1.2.0-beta.5

### Patch Changes

- Updated dependencies [f70805e]
  - @eventcatalog/sdk@2.30.0-beta.2

## 1.2.0-beta.4

### Patch Changes

- d34ae95: Explain a missing or invalid ADR `status` or `date` clearly. A missing `date` was reported as `` Expected type `"date"`, received `"object"`  `` (with the field name garbled) by the build, and as `Invalid date` by the linter. The build now reports `Required: a date, e.g. 2026-06-01` or `Invalid date: use a date, e.g. 2026-06-01`, and a missing status lists the allowed values. The linter reports a missing date as missing.

## 1.2.0-beta.3

### Patch Changes

- 32c02c5: Stop `structure/unrecognised-file` reporting usage examples in a message's `examples/` folder (events, commands and queries, including versioned ones). They're loaded by EventCatalog as examples, not resources.

## 1.2.0-beta.2

### Patch Changes

- Updated dependencies [a4f072a]
  - @eventcatalog/sdk@2.30.0-beta.1

## 1.2.0-beta.1

### Patch Changes

- 3f745fb: Fix several `npm audit` findings in new catalogs: upgrade `astro-seo` to 1.x (it no longer installs `@astrojs/check`) and `hono` to a version with the `hono/jsx` XSS fix, remove `shelljs` from core, and replace `fast-glob` with `glob` in the linter.

## 1.2.0-beta.0

### Minor Changes

- 62d08d4: Flow steps can reference channels (`channel: { id, version }`), drawn as channel nodes with a link to their docs. A step's `title` is now optional and defaults to the name of what it references (or the actor, external system or custom node's name, or the step's id); a custom node's `title` defaults to the step's title. Mistakes in flows no longer fail silently: unknown step properties fail the build (custom ones must start with `x-`), steps that use two node types or both `next_step` and `next_steps` fail with a message naming the step and what to change, and a `next_step` to a step that doesn't exist, or a reference to a resource that isn't in the catalog, logs a warning naming the flow and step. The step `type` field is still accepted but ignored. The linter checks the same rules, adds `refs/flow-step-exists` for next steps that aren't in the flow, and checks channel references in flow steps. The SDK adds `FlowBuilder.addChannelStep`, `channel` on `FlowStep`, an optional `title`, and accepts system and channel references when parsing an index.

### Patch Changes

- 3b46a41: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- Updated dependencies [3b46a41]
- Updated dependencies [62d08d4]
- Updated dependencies [4561180]
  - @eventcatalog/sdk@2.30.0-beta.0

## 1.1.21

### Patch Changes

- f2fd5b7: Render flow steps that reference a catalog system as System nodes, including their docs link, instead of generic Step boxes.
- Updated dependencies [f2fd5b7]
  - @eventcatalog/sdk@2.29.2

## 1.1.20

### Patch Changes

- Updated dependencies [fcb955a]
  - @eventcatalog/sdk@2.29.1

## 1.1.19

### Patch Changes

- 55c993d: Add build-time link validation for static catalogs and fix broken resource reference links
  - New `linkValidation` config option checks internal links and anchors in generated HTML after static builds (warns by default, can be set to `error` or `ignore`, supports `ignore` globs)
  - `<ResourceRef>` now links teams, users, and custom pages without a version segment, resolves owners to the correct users or teams page, and resolves messages to the collection they actually live in
  - Catalog discovery, schema loading, design discovery, and the linter scanner now exclude `node_modules` so dependency example catalogs are never loaded as catalog resources
  - Default template containers now declare owners

## 1.1.18

### Patch Changes

- Updated dependencies [b0b0b11]
  - @eventcatalog/sdk@2.29.0

## 1.1.17

### Patch Changes

- 68881a4: Add `schema/unknown-field` and `schema/unknown-nested-field` rules that flag misspelled or unknown frontmatter keys (with "did you mean" suggestions and support for `x-` extension properties), sync the container `purpose` and `receives[].triggers` fields with core, and stop requiring a `summary` on users since the user schema has no such field.

  Add `structure/unrecognised-file` rule that warns about markdown files under resource folders which no scan pattern recognises (e.g. `events/OrderCreated.mdx` instead of `events/OrderCreated/index.mdx`) and suggests the intended location.

  Add `refs/file-exists` rule that errors when `schemaPath`, `schemas[]`, `specifications`, data product contract paths or `public/` icon paths point at files that do not exist.

  Align version handling with EventCatalog core: `schema/valid-semver` now accepts number-like versions (`1`, `1.2`, `v1`, `V2`) and any semver range, and reference resolution treats `1`, `v1` and `1.0.0` as equivalent. Reference errors now distinguish a missing resource (`refs/resource-exists`, with "did you mean" suggestions and a hint when the id exists as another resource type) from a resource that exists at a different version (`refs/valid-version-range`, listing the available versions). Previously any versioned reference to a missing resource was reported under `refs/valid-version-range`.

  Every finding now reports its `line:column` in the source file (keys for unknown/missing-field rules, values for reference rules, the body start for description rules, and YAML parse errors at the failing token). Findings within a file are printed in source order.
  \n\nCLI: the summary now reports how many files were checked and ignored (previously it printed the number of files with problems), counts are pluralised correctly, progress output goes to stderr and is silenced when not in an interactive terminal (piped, `CI=true`), `--version` reports the real package version, and new `--quiet`, `--max-warnings <n>` and `--no-color` options were added.\n

  Add `--init` (with `--force`) to scaffold a fully commented `.eventcatalogrc.js` listing every rule, its default severity and example options. Rule defaults now come from a single registry; the never-implemented `naming/*`, `versions/consistent-format` and `versions/no-deprecated` entries were removed from the defaults (they never reported anything).

  `schema/valid-type` (missing required fields and wrong field types, e.g. a resource with no `version`) is now enabled by default. It was documented as a default rule but missing from the defaults, so those errors were silently dropped.

## 1.1.16

### Patch Changes

- Updated dependencies [93aedc2]
  - @eventcatalog/sdk@2.28.1

## 1.1.15

### Patch Changes

- Updated dependencies [2d47c4a]
  - @eventcatalog/sdk@2.28.0

## 1.1.14

### Patch Changes

- Updated dependencies [fc71bc8]
  - @eventcatalog/sdk@2.27.4

## 1.1.13

### Patch Changes

- Updated dependencies [653219a]
  - @eventcatalog/sdk@2.27.3

## 1.1.12

### Patch Changes

- 39cb616: Fix resource discovery for federated domains, services, teams, and users so valid owner and decision-maker references are indexed correctly.

## 1.1.11

### Patch Changes

- Updated dependencies [f59c821]
  - @eventcatalog/sdk@2.27.2

## 1.1.10

### Patch Changes

- Updated dependencies [439161f]
  - @eventcatalog/sdk@2.27.1

## 1.1.9

### Patch Changes

- Updated dependencies [d01cfe6]
  - @eventcatalog/sdk@2.27.0

## 1.1.8

### Patch Changes

- 5dd9f5d: Add recursive embedded entity properties and opt-in whole-entity relationship targets, render embedded properties in entity documentation and visualiser nodes, and keep generated entity maps more compact.
- Updated dependencies [5dd9f5d]
  - @eventcatalog/sdk@2.26.3

## 1.1.7

### Patch Changes

- Updated dependencies [c4c5418]
  - @eventcatalog/sdk@2.26.2

## 1.1.6

### Patch Changes

- Updated dependencies [aafd17a]
  - @eventcatalog/sdk@2.26.1

## 1.1.5

### Patch Changes

- Updated dependencies [6bd170f]
  - @eventcatalog/sdk@2.26.0

## 1.1.4

### Patch Changes

- 0983132: Fix loading dependencies from ESM `eventcatalog.config.js` files.

## 1.1.3

### Patch Changes

- 44f4bcf: Add support for linting `system` resources, including schema validation, scanner path patterns, and reference validation for services, flows, entities, containers, relationships, and owned systems.

## 1.1.2

### Patch Changes

- Updated dependencies [9949f9f]
- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0

## 1.1.2-beta.1

### Patch Changes

- Updated dependencies [9949f9f]
  - @eventcatalog/sdk@2.25.0-beta.1

## 1.1.2-beta.0

### Patch Changes

- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0-beta.0

## 1.1.1

### Patch Changes

- Updated dependencies [29dc055]
  - @eventcatalog/sdk@2.24.2

## 1.1.0

### Minor Changes

- 956d324: Add linter support for agents, ADRs, containers, data products, and diagrams, expand reference validation across resource types, and update the LikeC4 install message to pin compatible versions.

## 1.0.29

### Patch Changes

- Updated dependencies [3334ab1]
  - @eventcatalog/sdk@2.24.1

## 1.0.28

### Patch Changes

- Updated dependencies [6b7fc3c]
  - @eventcatalog/sdk@2.24.0

## 1.0.27

### Patch Changes

- Updated dependencies [2801b3e]
  - @eventcatalog/sdk@2.23.1

## 1.0.26

### Patch Changes

- Updated dependencies [3ad00ad]
  - @eventcatalog/sdk@2.23.0

## 1.0.25

### Patch Changes

- Updated dependencies [50b38f6]
  - @eventcatalog/sdk@2.22.0

## 1.0.24

### Patch Changes

- 67940c4: Add optional `url` support to badges so they can render as clickable links.
- Updated dependencies [67940c4]
  - @eventcatalog/sdk@2.21.2

## 1.0.23

### Patch Changes

- Updated dependencies [1c9c217]
  - @eventcatalog/sdk@2.21.1

## 1.0.22

### Patch Changes

- Updated dependencies [3a7b096]
  - @eventcatalog/sdk@2.21.0

## 1.0.21

### Patch Changes

- Updated dependencies [8f724a7]
  - @eventcatalog/sdk@2.20.0

## 1.0.20

### Patch Changes

- Updated dependencies [52b4f24]
  - @eventcatalog/sdk@2.19.0

## 1.0.19

### Patch Changes

- Updated dependencies [ee142e4]
  - @eventcatalog/sdk@2.18.4

## 1.0.18

### Patch Changes

- Updated dependencies [88795d0]
  - @eventcatalog/sdk@2.18.3

## 1.0.17

### Patch Changes

- Updated dependencies [4639ec3]
  - @eventcatalog/sdk@2.18.2

## 1.0.16

### Patch Changes

- Updated dependencies [e2b0460]
  - @eventcatalog/sdk@2.18.1

## 1.0.15

### Patch Changes

- Updated dependencies [913ca20]
  - @eventcatalog/sdk@2.18.0

## 1.0.14

### Patch Changes

- Updated dependencies [83aca74]
  - @eventcatalog/sdk@2.17.4

## 1.0.13

### Patch Changes

- Updated dependencies [46a2292]
  - @eventcatalog/sdk@2.17.3

## 1.0.12

### Patch Changes

- Updated dependencies [0514bb1]
  - @eventcatalog/sdk@2.17.2

## 1.0.11

### Patch Changes

- Updated dependencies [6456054]
  - @eventcatalog/sdk@2.17.1

## 1.0.10

### Patch Changes

- Updated dependencies [af2d4f4]
  - @eventcatalog/sdk@2.17.0

## 1.0.9

### Patch Changes

- Updated dependencies [283c147]
  - @eventcatalog/sdk@2.16.0

## 1.0.8

### Patch Changes

- Updated dependencies [b5bbb3d]
  - @eventcatalog/sdk@2.15.1

## 1.0.8

### Patch Changes

- Updated dependencies [7531be8]
- Updated dependencies [a1c5012]
- Updated dependencies [25acfdd]
  - @eventcatalog/sdk@2.15.0

## 1.0.7

### Patch Changes

- Updated dependencies [f3685b6]
  - @eventcatalog/sdk@2.14.3

## 1.0.6

### Patch Changes

- Updated dependencies [6a4e582]
  - @eventcatalog/sdk@2.14.2

## 1.0.5

### Patch Changes

- Updated dependencies [69cb966]
  - @eventcatalog/sdk@2.14.1

## 1.0.4

### Patch Changes

- Updated dependencies [c782129]
- Updated dependencies [c782129]
  - @eventcatalog/sdk@2.14.0

## 1.0.3

### Patch Changes

- b466daf: fix: add build step to release workflow to ensure dist/ is included in published packages
- Updated dependencies [b466daf]
  - @eventcatalog/sdk@2.13.2

## 1.0.2

### Patch Changes

- Updated dependencies [0b35904]
  - @eventcatalog/sdk@2.13.1

## 1.0.1

### Patch Changes

- 6f3e03f: Migrate linter package to monorepo structure
- Updated dependencies [19696f3]
  - @eventcatalog/sdk@2.13.0
