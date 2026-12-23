# @eventcatalog/core

## 5.25.1

### Patch Changes

- 1a5b8f2: fix(core): verify licenses on FIPS-enabled systems, with a license signed for them (ES256). Existing licenses keep working
- eb272a6: fix(core): stop drawing a direct "publishes and subscribes" edge when a service sends and receives a message through channels

## 5.25.0

### Minor Changes

- 3eca26e: feat(core): add a `/api/health` endpoint for load balancers and Kubernetes liveness and readiness probes. It answers 200 with `{"status":"ok"}` and needs no sign-in.

### Patch Changes

- 04f91f4: fix(core): make links in Mermaid diagrams clickable, show actor and database names in dark mode, and explain empty or invalid diagrams instead of loading forever

## 5.24.2

### Patch Changes

- 4863398: fix(core): draw Mermaid and PlantUML diagrams on every page that renders markdown

  Diagrams in guides, runbooks and other resource docs, teams, users, changelogs and examples stayed on "Loading graph...". They are now drawn on every page, and a Mermaid diagram that can't be drawn shows the error instead of loading forever.

- 1e7805c: Speed up catalog rendering by caching empty collections, indexing domain membership on Discover pages, and removing unused visualiser navigation work.
- 8ef3886: Share collection loads and message indexes across concurrent renders, and avoid loading full resource details for navigation counts and unrelated Discover tables.

## 5.24.1

### Patch Changes

- 4c63859: Show the selected version's sidebar on every versioned resource page (services, messages, domains, flows, channels and the rest), including its schema and trigger pages, and keep search to current versions. The shared sidebar data no longer includes previous versions that nothing links to, so it stays small in catalogs with many versions.

## 5.24.0

### Minor Changes

- 438a904: feat(core,sdk): containers (data stores) can send and receive messages themselves, for change data capture, storage notifications and sink connectors. Add `sends` and `receives` to a container, with optional channels, `delivery_mode` and `edge` labels, as for services. EventCatalog shows them on its diagrams, sidebars and Resources pages, and in the MCP and AI tools (linter, CLI DSL and Studio on the web support follows). In the SDK, use `addEventToDataStore`, `addCommandToDataStore` or `addQueryToDataStore`. Federation indexes, resolves and hydrates them, and now accepts `delivery_mode` on `sends[].to` and `receives[].from` channels.

### Patch Changes

- Updated dependencies [438a904]
- Updated dependencies [ee1cb45]
  - @eventcatalog/sdk@2.35.0
  - @eventcatalog/linter@1.7.0
  - @eventcatalog/exporters@0.1.11
  - @eventcatalog/fitness@0.1.8

## 5.23.2

### Patch Changes

- 911dbf5: fix(core): show badge icons on custom documentation pages
- 6388800: fix(core): stop showing Astro's "new version available" notice when running EventCatalog

## 5.23.1

### Patch Changes

- fa723f7: fix(core): update parse5 to 8.1.1 to clear a high-severity denial-of-service advisory

## 5.23.0

### Minor Changes

- ca33891: feat(core): domains and systems can publish Agent Skills on their MCP server (Skills over MCP, SEP-2640). Skills in a domain's or system's `skills/<name>/SKILL.md` are listed with `skills/list` and `skills/get` on `/docs/mcp/domains/<id>` and `/docs/mcp/systems/<id>`, and their files are served as `skill://` resources

## 5.22.2

### Patch Changes

- 9545006: fix(core): draw other services once, at their current version, in service, system, domain and message diagrams. Archived versions of other services were each drawn as a separate node.

## 5.22.1

### Patch Changes

- af398af: fix(core): load the sidebar and search data for the current deploy. Browsers and CDNs cache them for up to a day, so after a deploy the sidebar could show the previous deploy's data (e.g. without a schema added since) until the cache expired. Their URLs now include the build, so each deploy fetches its own.

## 5.22.0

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
  - @eventcatalog/linter@1.6.0
  - @eventcatalog/visualiser@5.6.0
  - @eventcatalog/exporters@0.1.10
  - @eventcatalog/fitness@0.1.7

## 5.21.3

### Patch Changes

- daaf279: fix(core): the assistant and MCP tools find a resource from its name, acronym or a differently written id

  When exactly one resource matches (for example `OrdersService` for `orders-service`), the tools return it with a note giving its real id, instead of failing with a list of suggestions. `getResources` searches every collection in one call when given a search term and no collection. `getResource` gives the real version of the resources a page points at, in place of `latest`. Custom documentation tools now return a `link` for each page, so answers no longer link to pages that don't exist.

- b50344d: chore(deps): update dependencies with security fixes (glob 14, @astrojs/node, rimraf, cross-spawn)
- Updated dependencies [b50344d]
  - @eventcatalog/sdk@2.33.2
  - @eventcatalog/linter@1.5.1
  - @eventcatalog/exporters@0.1.9
  - @eventcatalog/fitness@0.1.6

## 5.21.2

### Patch Changes

- f2c10d9: fix(core): the assistant can leave out a resource's version, so its tool calls aren't rejected and retried

  getResource, getMessagesProducedOrConsumedByResource, getSchemaForResource, getDataProductInputs, getDataProductOutputs and getArchitectureDiagramAsMermaid now use the latest version when none is given, as the MCP server's tools already did.

## 5.21.1

### Patch Changes

- 371c736: fix(core): a resource is treated as an older version only when it is inside a `versioned` folder. A current resource in a folder whose name contains "versioned", such as `services/unversioned-api/`, was left out of resource lists, ownership and diagrams.
- 371c736: fix(core): count only the current version of the resources a team or user owns. The teams and users directory listed and counted every archived version of each owned resource.

## 5.21.0

### Minor Changes

- 908bd74: Add proposals, a new resource for documenting a change to your architecture before you build it. Put a proposal in any `proposals/` folder (at the root, or inside a domain or system) and give it a `status` (`draft`, `in-review`, `accepted` or `rejected`). Link it to the resources it `impacts`, the ADRs that came from its review (`decisions`), its `diagrams`, and the proposals it `supersedes`; each shows in the proposal's sidebar, and a superseded proposal shows a banner linking to its replacement. Domains and systems can list their `proposals`, which adds a Proposals page to their Quick Reference. Proposals are in Browse (grouped by status), Discover (with a status filter), search, team and user Owned Resources pages, llms.txt, and the MCP server and AI chat, including domain and system scoped MCP servers. The linter validates proposals and their references, and the SDK no longer reads proposals nested in a domain or system as domains or systems.

### Patch Changes

- 908bd74: Fix the Markdown version of ADR pages (`/docs/adrs/{id}/{version}.md`), which returned a 404, so "Copy as Markdown" works on ADRs and llms.txt now lists your ADRs with their status. The "Applies To Resources" and "Has Decision Makers" filters on the Decision Records discover page now filter the table.
- Updated dependencies [908bd74]
  - @eventcatalog/linter@1.5.0
  - @eventcatalog/sdk@2.33.1
  - @eventcatalog/exporters@0.1.8
  - @eventcatalog/fitness@0.1.5

## 5.20.1

### Patch Changes

- 035e6c2: fix(core): accept Microsoft Entra ID tokens for MCP `requiredScopes`, and return the JSON 403 to MCP clients instead of redirecting them to the unauthorized page

## 5.20.0

### Minor Changes

- 5cfefee: Sign in with any OpenID Connect provider (JumpCloud, Keycloak, PingIdentity, OneLogin, ...) by adding `providers.oidc` to `eventcatalog.auth.js` with its `issuer`, `clientId` and `clientSecret`. Give it a `name` for the login button, and set `groupsClaim` and `rolesClaim` to say which claims hold the user's groups and roles, for access rules in your middleware. The authorize request sends a `state` parameter as well as PKCE by default, so strict identity providers such as JumpCloud accept it; set `checks` to use a different set. New catalogs include a commented-out example.
- 5cfefee: Give the sign-in page the catalog's monochrome, Vercel-style look: your logo at the top, "Sign in to {catalog}" with one full width button per provider over a faint grid, and the EventCatalog logo at the foot. It follows your theme, light and dark. After signing in, you now land on the page you were going to instead of the homepage, and the button you click shows that you're being redirected.

### Patch Changes

- b505c26: Fix broken links in static catalogs. Changelog pages are now generated for entities, channels, decision records and data products, which the sidebar already links to, and the llms.txt, llms-full.txt and RSS links no longer get a trailing slash when `trailingSlash` is on.

## 5.19.1

### Patch Changes

- 1651229: fix(core): make the homepage's "Customize this page" link readable (WCAG contrast) and stop the header forcing a layout while the page loads

## 5.19.0

### Minor Changes

- ddecf58: Embedded `<ArchitectureGraph />` graphs now hide the Resources legend and the "You are here" panel by default. Add `legend={true}` and/or `youAreHere={true}` to show them. MDX component props now also accept `{true}` / `{false}` boolean expressions.

## 5.18.1

### Patch Changes

- 9769260: feat(core): add a 404 page. Static builds now write `dist/404.html`, which hosts such as Netlify, GitHub Pages and Cloudflare Pages serve for missing paths, and in server mode it answers unmatched routes and unknown resources or versions. It's a page of its own in the catalog's theme and logo, shows the path that wasn't found, links home and to the catalog's resources, and when the link was to a resource that's still in the catalog (e.g. a version that has been removed) it links to that resource's latest version.

## 5.18.0

### Minor Changes

- 2e32d22: feat(core): add links to the header, like a docs site, with `navigation.header` in eventcatalog.config.js. A link can go to a catalog page or another site, and an entry with `items` is a dropdown, with optional icons, descriptions and labelled sections. The link for the section you're in is highlighted. When the header is too narrow for its links, they move into the menu. New catalogs created from the default template come with header links, and their config sets `colorMode` (dark, with the toggle) so it is easy to change.

  The sidebar's vertical navigation now treats links the same way: a `//host` link opens in a new tab, a link with a query or hash keeps its trailing slash in the right place, and an item whose href uses another scheme (such as `javascript:`) is left out.

- ae660c8: feat(core): every theme (default, ocean, sapphire, sunset and forest) now uses Vercel's neutral greys for the page, header, sidebar, menus, inputs and buttons, with the theme's colour kept for accents (links, focus, selections). Badge colours are unchanged. A custom theme in `eventcatalog.styles.css` still overrides these as before.

### Patch Changes

- e32721f: fix(core): a resource's own icon (a technology's logo) shown in greys in the sidebar, search, breadcrumbs and the schema explorer is the same grey as the icons beside it, whatever its colours: a coloured logo (Node.js green, Go cyan) used to turn a darker mid grey than a black one
- ae660c8: feat(core): restyle the default homepage: left aligned and monochrome, with a faint grid behind the search and the types in a grid of cells under it
- ae660c8: feat(core): search is monochrome: the selected filter and highlighted result in neutral greys instead of the theme's accent, matches in bold, result icons on neutral chips (a resource's own icon in greys, as on the docs pages) and the footer's keys as keycaps
- e32721f: feat(core): docs content (prose) is neutral in light mode too: body text a dark neutral grey (#4d4d4d), and headings, lists, quotes and table borders in Vercel's greys, in place of Tailwind Typography's blue-tinted defaults. In dark mode body text is a step brighter (#bdbdbd), for long reading
- e32721f: feat(core): a page's actions (ask the assistant, copy or view the page as Markdown, copy its schemas, connect with MCP, the RSS feed, edit it) are in an outlined "Ask" split button at the top right of its title, as Vercel's and GitBook's, instead of a row of links under the summary. Its menu lists each action with a muted icon and a line on what it does, grouped and divided by hairlines. On resource, resource doc, custom documentation and diagram pages; the specification pages' menu gets the same look

  The gap between a docs page's content and its right-hand sidebar is 10px wider.

- e32721f: feat(core): a resource reference's hover card is redesigned, as Vercel's: a mono line with its type (on a chip in its colour), version and whether it's deprecated, its name larger beneath, its owners as small mono pills, links that underline rather than turn the accent colour, and its views (schema, diagram, repository) as small outlined buttons beside a filled "Open docs" button
- e32721f: feat(core): resource references in docs (and `<ResourceLink>`, the ADR table and the assistant's answers) use softer colours, as Vercel's: the text and icon are the type's colour mixed with the page's text colour, by a strength each theme sets (most of the colour in both, a little softer on the dark one) instead of its full Tailwind colour, and the dotted underline is thinner and faint
- e32721f: fix(core): a diagram laid out automatically (node graphs, flows, entity maps, the system context map) only uses its saved layout when that layout has a position for every node on it. A layout saved before nodes were added used to place the old nodes where they were saved and the new ones where the automatic layout put them, so they overlapped and edges ran through them; now the diagram is laid out automatically until the layout is saved again. Designs, whose nodes are placed by hand, keep their saved positions as before
- e32721f: feat(core): the architecture graph matches the visualiser: its resources in the same Radix colours as the diagrams' nodes, its canvas a step off the page in dark mode (as the visualiser's), and its panels (the lens picker, search, "You are here" and the Resources legend) neutral, with quiet headings, grey hovers and selections, neutral sliders and inputs and a softer shadow, instead of the accent

  The lens picker is tidied: its labels in one column, the lens as a compact outlined dropdown with its own chevron, and the detail (and a focused resource's depth) as a small segmented control (1 · 2 · 3 · All) instead of a slider.

- ae660c8: feat(core): a quieter code theme for schemas, specifications and examples, from Vercel's palette: mostly the text colour, keys in blue, strings in green, keywords and numbers in pink, and no italics (line numbers included). One theme follows light and dark mode

  The schema header is quieter too: the version in a small mono pill, the format's icon in greys, the selected tab underlined in the text colour instead of the accent, and a plain outlined Actions button.

  The schema list matches: rows divided by hairlines, the selected one on a neutral grey with a bar down its left edge (not the accent), format icons in greys, and the search box, filter button, filters and pagination in neutral tones.

- e32721f: feat(core): the discover tables are quieter, as Vercel's: each type's icon in a soft colour (as the docs' resource references) instead of its full Tailwind colour, badges as neutral outlined pills with their icon (when they set one) or a dot in their colour, as on the resource's page, instead of filled in it, an older version and "Subdomain" as small mono pills, and empty cells as a muted dash

  The tables' pagination matches the schema explorer's: previous and next as small outlined square buttons, the page and the page size in mono, and the page size picker outlined.

  Page subtitles (under a resource's or a table's title) are set as the homepage's: the same line height and slightly tighter letter spacing.

  The tables' empty states are redesigned: the icon in a small outlined square, the heading in the text colour with a muted line under it, and "Clear all filters" as a small outlined button with a reset icon.

  The filters read "All" when nothing's picked (not "Select producers…" in every field), with the result count in mono, squarer chips and a softer shadow on an open dropdown.

- e32721f: feat(core): an entity's properties table is quieter, as Vercel's: a rounded frame, small header labels in normal case, thinner rows, names and types in mono (not in code boxes), enum values as small mono pills that wrap cleanly instead of a bulleted list, "required" as a neutral outlined pill instead of the accent and "optional" as muted text, and the reference as a mono pill
- ae660c8: feat(visualiser): a node's card (on a diagram when a node is clicked, and in Studio) is quieter: its type in an outlined mono pill, the version in a mono pill, a lighter title and summary, "Open diagram" filled in the text colour and Docs outlined, connections on neutral chips with no colour (as search), greying on hover, and a softer shadow
- ae660c8: feat(core): settings look like Vercel's: each page has its title, each setting is a card with a footer holding where it's saved and a filled Save button, and the settings sidebar marks the page you're on with a neutral grey
- ae660c8: feat(core): `<Tile>` cards are quieter: an outline icon in the theme's colour in a small framed square on a faint neutral grid, square corners and an arrow on hover

  fix(core): `<Tiles>` lays its tiles out in columns again (two by default, or `columns`), instead of stacking them in one

- 11643a4: fix(core): Wardley maps (mermaid `wardley-beta`) now look right in dark mode. They sit on the page background instead of a grey box, and use the catalog's theme colours, so the stage lines, anchor labels, markers and notes that mermaid draws in black or white are readable.
- Updated dependencies [e32721f]
- Updated dependencies [e32721f]
- Updated dependencies [ae660c8]
- Updated dependencies [e32721f]
- Updated dependencies [e32721f]
- Updated dependencies [e32721f]
  - @eventcatalog/visualiser@5.5.1

## 5.17.0

### Minor Changes

- f3545f5: feat(core): show an announcement across the top of every page with `banner` in `eventcatalog.config.js`: a message, an optional link, a colour (`info`, `warning` or `danger`) and whether visitors can dismiss it. A dismissed banner stays closed until the message changes (or its `id` does), and it's hidden in embedded pages.

## 5.16.0

### Minor Changes

- b30dd58: feat(core): set the default colour mode with `colorMode` in `eventcatalog.config.js`. `default` ('dark', 'light' or 'system') is the mode a visitor sees until they use the header toggle, and `allowToggle: false` always uses it and hides the toggle. A catalog that doesn't set it opens in dark mode as before, and no longer switches to light when the visitor's system does.

### Patch Changes

- 9b31588: fix(core): draw a system with no services as an empty system box, joined to its relationships, instead of a blank diagram
- bd7a9ee: fix(core): OpenAPI, AsyncAPI and GraphQL pages now show specifications kept in a folder inside the resource (e.g. `path: specifications/openapi.yaml`). Before, these pages looked for the file by its name only, next to the resource's `index.mdx`, and said the file was not found, while the download link served it. The pages now read the file from its whole path, as the generic specification page and the download link already did

## 5.15.0

### Minor Changes

- e6aa9f4: feat(core): channels can have a `type` of `queue`, `topic` or `stream`, for how they deliver messages. Each type has its own label and icon on its card in diagrams and Studio, and its own icon in the sidebar, and is shown in `<ChannelInformation />`. A dead letter channel with a type is labelled as one, e.g. "Dead Letter Queue".
- e6aa9f4: feat(core): document dead letter channels. A channel can point to the channel it sends undeliverable messages to with `deadLetterChannel`, which is then drawn with a red border and a dark "Dead Letter Channel" badge with a stop sign icon (in diagrams and Studio), given a stop sign icon and "Dead Letter Channel" and "Dead Letters From" sections in the sidebar, and joined to its source channels by a dashed red "dead-letters to" edge that leaves the bottom of the channel and turns right into the dead letter channel, laid out below the channel's consumers, and linked from `<ChannelInformation />`. Federation carries `deadLetterChannel` through the catalog index and resolves it like `routes`, so a missing dead letter channel is reported.
- a0931bf: feat(core): Studio can set a channel's type (queue, topic or stream) and make it a dead letter channel, from the channel's card, and agents can too (`add_to_canvas` and `update_node`, and Studio on the web's model with `channelType` and `deadLetter`). Dragging a connection from a channel's bottom handle to another channel makes it the channel's dead letter channel.

### Patch Changes

- e6aa9f4: fix(core): "Simulate messages" on a channel's diagram animates the edges from producers to their messages and from the channel to its consumers, not only the edges into the channel
- e6aa9f4: fix(core): a message's diagram draws each channel once, rather than once for every producer and consumer that sends or receives the message through it
- Updated dependencies [e6aa9f4]
- Updated dependencies [e6aa9f4]
- Updated dependencies [a0931bf]
  - @eventcatalog/visualiser@5.5.0
  - @eventcatalog/linter@1.4.0
  - @eventcatalog/sdk@2.33.0
  - @eventcatalog/exporters@0.1.7
  - @eventcatalog/fitness@0.1.4

## 5.14.2

### Patch Changes

- aa3d237: fix(core): Studio uses the W3C WebMCP polyfill (`@w3c/webmcp-polyfill`) in place of `@mcp-b/webmcp-polyfill`. It doesn't watch the page for changes, so Studio now offers its canvas tools to agents in the browser straight away, with nothing to turn on in Connect agent

## 5.14.1

### Patch Changes

- e2a9eb2: fix(core): show `additionalProperties` in the JSON Schema viewer. Typed maps show as `map<string, Value>` and can be expanded to their value schema, including inside arrays and `oneOf`/`anyOf` options, and closed objects (`additionalProperties: false`) say that additional properties are not allowed. Schemas that refer to themselves through a `$ref` no longer crash the viewer: the repeated reference is marked as circular

## 5.14.0

### Minor Changes

- d5352ea: Docs pages now point agents to their Markdown. Each page's `<head>` has a `<link rel="alternate" type="text/markdown">` to the same `.mdx` URL that llms.txt links to. In server mode, a request for a page with `Accept: text/markdown` gets its Markdown at the same URL (with `Vary: Accept`). The Markdown routes also now return `Content-Type: text/markdown`.

### Patch Changes

- 7c0e9a2: fix(core): the assistant now always answers, even when a question needs more lookups than it's allowed. Before, it could stop with no reply, most often with GPT-5. It also uses fewer tokens and model calls:

  - follow-up questions are suggested by one small call with just the question and answer, after the answer. Before, the model had to call a tool for them, which cost a model call per answer and often left it suggesting questions instead of answering
  - links to channels and other resources in a diagram work: the diagram tool gives each resource's docs link, rather than the model building one from Mermaid ids
  - answers about how things connect (who produces and consumes a message, what a change affects, the steps of a flow) include a small diagram, drawn in the chat and opened full size with a click
  - answers are easier to read: clearer spacing, lighter tables and links, code blocks in one box, and diagrams in EventCatalog's colours that stay readable in the side panel
  - answers appear word by word, as they're written. With Anthropic models, an answer written after a lookup arrives all at once, so before it appeared in one go
  - answers no longer show which tools were used ("Used getResources +2 more") under the question
  - text written before a lookup (e.g. "Let me check the catalog.") no longer runs into the answer
  - looking up who produces or consumes a message returns a short summary rather than whole catalog entries, and the producers lookup no longer returns only producers under a name that promised both
  - it can now say who owns something and how to contact them, what a change to a message affects and which teams to talk to, and what a domain's business terms mean (the `findResourcesByOwner`, `getTeam`, `analyzeChangeImpact` and `explainUbiquitousLanguageTerms` tools the MCP server already had)
  - it can search resources by name and page through big collections, and when an id isn't found (e.g. "OMS") it's told which resources were probably meant (also in the MCP server)
  - the instructions are cached by Anthropic models, and the page the user is on comes last so other providers can cache the rest
  - `topP`, `topK`, `frequencyPenalty`, `presencePenalty` and `maxTokens` in `eventcatalog.chat.js`'s `configuration` are now passed to the model, as the docs describe. Settings you don't set use your model provider's defaults: a temperature is no longer sent unless you set one (it was 0.4, or 0.7), since reasoning models don't take one. If you set a small `maxTokens`, answers can now be cut short, and reasoning models can run out before writing anything

- acad2b9: Edit an entity's properties from its card in Studio (rename, retype, add and remove them), as Studio on the web does. Connections from a property now follow it when it's renamed, and join the entity itself when it's removed, instead of disappearing.
- Updated dependencies [acad2b9]
  - @eventcatalog/visualiser@5.4.3

## 5.13.2

### Patch Changes

- 75ad4f9: fix(core): the vertical nav rail no longer flashes open and closes again when navigating between pages, and the theme and a resized sidebar's width are kept through each navigation

## 5.13.1

### Patch Changes

- 8d28ba2: fix(core): the sidebar prefetches a resource's Overview when you hover or focus it, so opening it doesn't wait for the page; diagrams embedded in docs start without the minimap; the npm README image is no longer broken
- Updated dependencies [8d28ba2]
  - @eventcatalog/visualiser@5.4.2

## 5.13.0

### Minor Changes

- 46a571d: feat(core): a search-first homepage and a quieter, more consistent look across the catalog. The default homepage opens on a search box with "Browse by type" beneath it, and search shows a preview of the highlighted result. Docs, schema, resource, team, user, trigger and custom docs pages get breadcrumbs (every step a link) and one type scale for titles, summaries and content. The Discover filters and tables, the header search, row actions menus and tags are restyled, and the ubiquitous language page is now an A–Z glossary. Search finds every resource (systems, decision records, agents, teams and users were missing), matches the words you type in any order, and treats `OrderCreated`, `order-created` and `Order Created` as the same name.

## 5.12.2

### Patch Changes

- c8b2e85: Allow `QUERY`, `HEAD` and `OPTIONS` as the `operation.method` of a message, so endpoints that use the HTTP `QUERY` method (OpenAPI 3.2 `query` operations) can be documented
- Updated dependencies [c8b2e85]
  - @eventcatalog/linter@1.3.3
  - @eventcatalog/sdk@2.32.2
  - @eventcatalog/visualiser@5.4.1
  - @eventcatalog/exporters@0.1.6
  - @eventcatalog/fitness@0.1.3

## 5.12.1

### Patch Changes

- 458181d: feat(visualiser): L2 edges that skip hidden channels now say how the messages travel: the channel and its protocol ("publishes OrderPlaced via orders (kafka)"), or for a route through several channels where it starts and ends ("via Product Events (kafka) → +1 → Search Indexer Queue (sqs)"), in diagrams and in Studio
- 16328d0: fix(core): search ranks exact matches first. A resource whose name or id is the query comes first, then names whose last segment is the query (so `outgoing-sms` finds `persistent://tenant/ns/outgoing-sms` before messages and dead-letter topics that mention it), and shorter names lead within a rank. Resources with `:` in their id get their own search links, so results no longer repeat or go stale while you type.
- Updated dependencies [458181d]
  - @eventcatalog/visualiser@5.4.0

## 5.12.0

### Minor Changes

- 32f08fa: feat(core): show when things were last updated, from git. Turn it on with `lastUpdated: { enabled: true }`:

  - Resource pages show "Last updated on 10 Nov 2026": the newest commit to the resource's page, schema, specifications or changelog.
  - Specification pages (OpenAPI, AsyncAPI, GraphQL and generic) and the Schemas & APIs explorer show when each schema or specification file last changed (for a schema from a registry, when the registry says it changed).
  - The homepage lists what changed recently, beside the architecture graph: resources, message schemas and specifications, each on its own.

  Nothing is shown when git can't tell (no git, no repository, or a shallow clone, where every file looks just updated), and the build warns once saying why. The homepage's recently updated list now needs this option: it used to show whenever the architecture graph was off.

- 131d11b: feat(core): team and user pages now have a sidebar. Teams show Overview, Owned Resources, Contact and Members; users show Overview, Owned Resources, Contact and the Teams they belong to. Owned Resources (`/docs/teams/{id}/resources`, `/docs/users/{id}/resources`) lists everything they own in a searchable table, and the overview pages show "On this page" headings on the right like other docs pages.

### Patch Changes

- 32f08fa: chore(core): resource pages no longer end with EventCatalog's social links and "Powered by EventCatalog". Their footer is now about the page: when it was last updated and a link to edit it.

## 5.11.0

### Minor Changes

- f5d3b88: feat(core): `eventcatalog build --timings` prints a summary of where the build spent its time, such as build phases, Markdown plugins, the slowest files and pages, and integrations

### Patch Changes

- f5d3b88: chore(core): upgrade astro to 7.4.7 and related @astrojs packages
- Updated dependencies [adfd873]
  - @eventcatalog/sdk@2.32.1
  - @eventcatalog/exporters@0.1.5
  - @eventcatalog/fitness@0.1.2
  - @eventcatalog/linter@1.3.2

## 5.10.0

### Minor Changes

- 12f12a3: feat(core): add the Global Entity Map, a diagram of every entity in the catalog and how they relate across domains, at `/visualiser/entity-map` (Top level diagrams in the visualiser). Entities are placed in the domain that owns them, including entities listed by a system or a service, and an entity more than one domain lists goes in a "Shared across domains" group. Entities can be grouped by domain, system or team, and a collapsible panel shows or hides each domain, or only the references that cross domains. What's shown is kept in the URL, so a view can be shared.

  The example catalog has new entities listed by systems and services (Ledger Entry, Tracking Event, Return Request, Loyalty Account, Points Transaction, Campaign, Offer) and a Currency shared by Payments and Catalog.

  Fixes the Architecture Graph page having more space below the graph than above and beside it.

### Patch Changes

- Updated dependencies [12f12a3]
  - @eventcatalog/visualiser@5.3.0

## 5.9.2

### Patch Changes

- 618631a: fix(core): upgrade the WebMCP polyfill to 6.0.3 and the WebMCP local relay to 6.0.3, removing a vulnerable `@modelcontextprotocol/server` (SNYK-JS-MODELCONTEXTPROTOCOLSERVER-21756799). Desktop agents using the relay should run `npx -y @mcp-b/webmcp-local-relay@6.0.3`

## 5.9.1

### Patch Changes

- 9b78ab0: fix(core): load eventcatalog.auth.js, eventcatalog.chat.js, middleware.ts and local generators on Windows. They were imported by their path, which Node's module loader doesn't accept on Windows (ERR_UNSUPPORTED_ESM_URL_SCHEME): sign-in and custom access rules were silently off, and the assistant and custom MCP tools didn't load. A failure to load eventcatalog.auth.js is now logged.

## 5.9.0

### Minor Changes

- 469ff88: feat(core): give agents the ubiquitous language of the whole organization. The new `/docs/llm/ubiquitous-language.txt` lists every domain's and subdomain's terms, and puts the terms defined in more than one domain together. The `explainUbiquitousLanguageTerms` MCP tool can now find one term across every domain or return the whole glossary, and returns each term's id, summary and long description.

  Fixes the MCP tool leaving out the terms of subdomains. Fixes `llms.txt` running resources together on one line, linking to the wrong page for domains with a hyphen in their id, and printing `undefined` for terms with no summary. Fixes the stray `}` after each message link in `schemas.txt`.

### Patch Changes

- 542e365: fix(visualiser): clicking the background of a diagram no longer zooms out to fit the whole graph, so an accidental click on a large diagram keeps your place. It still clears what's highlighted or selected, and Fit view in the bottom bar still fits the graph.
- Updated dependencies [542e365]
  - @eventcatalog/visualiser@5.2.5

## 5.8.0

### Minor Changes

- 0f0c409: feat(core): download a specification's file from its page. Every AsyncAPI, OpenAPI, GraphQL and generic specification is served as written next to its page (`/docs/{type}/{id}/{version}/{asyncapi|spec|graphql|generic}/{filename}/{file}`), and services also get a URL for their latest version (`/docs/services/{id}/{asyncapi|spec|graphql}/{filename}/{file}`). The AsyncAPI, GraphQL and generic pages have a Download button (Scalar already has one on OpenAPI pages). The Schema API (`/api/schemas/services/...`) now sends the specification's media type instead of `text/plain`

### Patch Changes

- b58bf2f: fix(core): list a data product's output once when several contracts point at it

## 5.7.6

### Patch Changes

- 530b127: fix(visualiser): diagram nodes use the `styles.node.color` and `styles.node.label` set in a resource's frontmatter again (ignored since 2.55.0). The label replaces the node's type badge ("Service", "Event"...), and the colour (a Tailwind colour name like `blue`, or a hex colour like `#0ea5e9`) colours its border, badge, handles and owners, on default and post-it nodes, for services, events, commands, queries, channels, data stores, data products and agents. Flow nodes now draw their colour too.
- Updated dependencies [530b127]
  - @eventcatalog/visualiser@5.2.4

## 5.7.5

### Patch Changes

- 71a0a25: fix(core): an agent's tools are drawn only on the agent's own diagram, not wherever the agent sends or receives a message. A domain's diagram shows an agent from another domain as that domain and one in no domain outside its systems, and draws an agent the domain lists itself in its box
- 9a6cbd2: fix(core): domain diagrams draw a command or query, and the channel it's delivered on, in the domain that receives it, not the one that sends it (events still go with their publisher). A domain listing a message in its own `receives` no longer gets a second edge from the message when the message already reaches it through a channel, and the edge from a channel to whatever receives a command or query through it reads "accepts", not "consumes" (#3002)
- Updated dependencies [71a0a25]
  - @eventcatalog/visualiser@5.2.3

## 5.7.4

### Patch Changes

- 2cbfd10: feat(core): redesign the changelog page to match the rest of the docs, with a versions list to jump between releases
- 2cbfd10: fix(core): serve versioned service changelog pages in server mode

## 5.7.3

### Patch Changes

- cd6f625: fix(core): a domain's level 1 diagram connects each message's publisher to the consumers that receive it, rather than one consumer to the rest, when the channel it goes through was drawn with that consumer, and labels edges out of a channel with only the messages their consumer receives. The detailed diagram draws a channel with the messages sent through it, rather than in the first consumer's box (#3029)
- 3d55c64: fix(core): the system diagram draws an agent's tools outside the system group when the agent is outside it (#3028)

## 5.7.2

### Patch Changes

- 588c5bd: feat(core): drag the assistant panel's left edge to make it wider (up to 800px), and it remembers the width
- 588c5bd: feat(visualiser): Studio's hotspots are easier to work through. The list at the bottom left shows one row each, as the assistant lists the hotspots it flags, goes to a hotspot when you click or rest on it, and stays open. Markers on the canvas are just their severity's icon (with how many, when there's more than one), and an opened hotspot reads more clearly. The right-click menu is in groups (writing, the clipboard, adding, deleting), with Cut, Paste and a note's colour, and "Edit text" on notes and text. An opened hotspot opens beside its marker, pointing at it, and stays there as the canvas zooms. A hotspot being added can be dragged somewhere else with its form open, an open hotspot is deleted with Delete or Backspace, the hotspot tool's pointer is a faded marker, and deleting a node (by people or agents) deletes the hotspots on it (undo brings them back) rather than leaving them where it was. On an empty canvas, the hint to drag resources in points at the palette's tabs when it's folded away
- Updated dependencies [588c5bd]
  - @eventcatalog/visualiser@5.2.2

## 5.7.1

### Patch Changes

- 9f08640: feat(core): draw on a Studio canvas with the assistant. "Draw with AI" opens the assistant on the canvas, which draws there live with the catalog's configured model (the same tools agents use over MCP, faster), follows it while it works and tidies the canvas when it's done. It can add a domain or system with everything in it (`contents`) or a resource with what it connects to (`connections`), flag hotspots, write sticky notes and text kept clear of nodes, take you to nodes, walk you through how something works step by step, and reference what's on the canvas so hovering or clicking takes you there. MCP and WebMCP agents' `addToCanvas` gets `contents`, `connections`, notes and text (`fontSize`), and `getCanvas` lists hotspots. `eventcatalog.chat.js` can pass the model provider's options (`configuration.providerOptions`). The assistant shows what it's doing as it works. Sticky notes are written smaller, from their top left.
- Updated dependencies [9f08640]
  - @eventcatalog/visualiser@5.2.1

## 5.7.0

### Minor Changes

- 945ebb2: feat: clicking a node on a diagram shows its card, in place of focus mode: what it is and which domain or system it's in, its name, version and summary, what it's connected to, with each resource's icon (a message's producers and consumers, through its channels and the channels they route to, what a service sends and receives, and what a channel carries, who produces and consumes it and where it routes: click one to go to it; long groups show the first few until opened, and the list scrolls under the card's header), and links to open its diagram and its docs. It's Studio's node card, so a node reads the same on a diagram and on a canvas. Domain and system boxes show theirs from their header, cmd/ctrl-click opens a node's diagram in a new tab, and picking a node in search moves the diagram to it and shows its card. Flow diagrams and entity maps are unchanged. The visualiser's `NodeGraph` takes a `getNodeDiagramUrl` prop for the diagram a node's card opens; `FocusModeModal` is removed, and `linksToVisualiser` no longer does anything

### Patch Changes

- 2c6891c: fix(core): show the suggested questions for the page you navigate to while the assistant is open
- 4d43159: fix(core): `<NodeGraph lanes="…" />` on a flow's page now opens the flow grouped, as `<Flow lanes="…" />` does. The page dropped the `lanes` prop, so the flow was shown ungrouped.
- 9306e41: fix(core): update dependencies with known vulnerabilities (GHSA-v4v9-w7cf-4c6q). Core now needs `@scalar/api-reference-react` 0.9.82 or later (vue, axios, nanoid and `@ai-sdk/provider-utils` fixes) and expressive-code 0.44.3 or later (`postcss-selector-parser` 7). The CLI and exporters need `js-yaml` 4.3.2 or later. The lockfile also picks up fixed versions of undici, fast-uri, dompurify, fast-xml-parser, lodash, minimatch, brace-expansion, sharp and others that the existing ranges already allowed. If your project's lockfile still holds an older version, refresh it (for example `npm update`) to get them
- 6959689: feat(visualiser): Studio's canvas can make what a connection connects to. Let go of a connection on empty canvas and a placeholder appears there with a list beside it (suggested connections first, searchable, arrow keys and Enter) to choose what it is. The new node is added where you let go, connected, in one undo step, and its card opens to name it. Exports `useConnectNew`, `ConnectChooser`, `ConnectPlaceholderNode` and the helpers in `connect-new.ts`, and `EditableText` can start empty (`startEmpty`); used by EventCatalog's Studio and Studio on the web.
- Updated dependencies [945ebb2]
- Updated dependencies [9306e41]
- Updated dependencies [6959689]
  - @eventcatalog/visualiser@5.2.0
  - @eventcatalog/exporters@0.1.4

## 5.6.1

### Patch Changes

- 1d8711f: fix(core): pages you navigate to with the EventCatalog Assistant open now make room for it. The panel stays open across navigations, but the new page went under it (and its docs sidebar came back) until the panel was closed and opened again
- Updated dependencies [87dfb50]
  - @eventcatalog/linter@1.3.1

## 5.6.0

### Minor Changes

- de4a87a: feat(core): attach any specification file to a service, domain or message with `type: generic`, such as a WSDL, an XML Schema, or a JSON or YAML contract. Each gets a page that shows its source (XML, JSON and YAML are highlighted) and is listed in the sidebar, the resource's badges, the Schema Explorer and the visualiser, with an optional custom `icon`

  feat(core): the Schema Explorer filters list every format in the catalog (XML, YAML, GraphQL and more) with counts that follow the selected types, in a compact redesign; specification pages show their source in the Schema Explorer's code box

### Patch Changes

- 7acf23c: fix(core): the EventCatalog Assistant no longer scrolls up and down while a long answer streams in. It follows the answer to the bottom, stays where you are when you scroll up to read, and follows again when you scroll back down or send a message. Links still arriving show as their text, so the answer no longer jumps as each one completes. Questions that need many lookups now get an answer: the Assistant can take up to 10 steps, and on the last one it has to answer with what it found instead of stopping without a reply
- Updated dependencies [de4a87a]
  - @eventcatalog/sdk@2.32.0
  - @eventcatalog/linter@1.3.0
  - @eventcatalog/exporters@0.1.3
  - @eventcatalog/visualiser@5.1.2
  - @eventcatalog/fitness@0.1.1

## 5.5.2

### Patch Changes

- c7b8159: fix(core): bring the MCP App views in line with the latest MCP Apps guidance: canvases in chats sync rarely while they're out of sight and less often while nothing changes, full screen views keep clear of the host's safe areas on phones, the views ask hosts not to frame them, and they use the MCP Apps SDK's event listeners instead of its deprecated handlers
- Updated dependencies [c7b8159]
  - @eventcatalog/visualiser@5.1.1

## 5.5.1

### Patch Changes

- 25f9db5: fix(core): MCP server and AI chat tools now return a service's AsyncAPI, OpenAPI and GraphQL specifications from getSchemaForResource; list what a domain or system sends and receives through the services, agents, systems and subdomains inside it (with `by` naming who); include domains that send or receive a message, and leave out old versions of resources, in the producer, consumer and change impact tools; match sends and receives to message versions the way the message pages do (semver ranges, x-patterns, and no version meaning the latest); and return compact JSON so tool results use about a fifth fewer tokens
- d627b41: Upgrade `@parcel/watcher` to `^2.5.4` (installs 2.6.0) for its security fixes. 2.6.0 no longer ships a 32-bit Windows (ia32) build.
- 3a59232: fix(core): align the expand/collapse arrow with the field name in the Avro, JSON Schema and Protobuf schema viewers

## 5.5.0

### Minor Changes

- ecc2084: Domain diagrams show the messages a domain sends and receives itself (`sends` and `receives` in its frontmatter), which were accepted but never drawn. A message the domain receives is drawn into the domain's box from whoever sends it, and one it sends out of the box to whoever receives it. A message one of the domain's own services already sends or receives keeps its edge to that service. Other domains that list a message at domain level show up on the diagrams of the domains on the other side, and on level 1 a domain's own messages fold into its box. Edges meeting a domain's box, and domain cards, show a dot where they connect, like other nodes, and in Studio a domain connected to a message is labelled ("publishes event", "invokes", "requests").
- f20b4a5: The visualiser's minimap now looks like the diagram: each node in its resource's colour (light and dark themes), domains and systems as outlined containers with what's in them inside, and external systems dashed. Turning the minimap on is remembered, so it stays on when you switch levels or diagrams.

### Patch Changes

- 7ff18c3: Mermaid exports of domain and system diagrams keep their boundaries and levels. Domains, subdomains, systems and a flow's lanes are subgraphs (styled apart), edges between domains are highlighted, and the visualiser's Mermaid view, the `.mermaid` routes, AI Chat and the MCP server share one exporter. Levels 1 and 2 of domain and system diagrams are served at `/visualiser/{domains|systems}/{id}/{version}/{overview|services}.mermaid`, and the architecture diagram tools accept `detail: "services"` for level 2.

  The visualiser's Mermaid view now looks and works like the diagram: the same title and menu, dotted background and toolbar (fit, zoom and the L1/L2/L3 levels, which switch the Mermaid diagram and keep you in the Mermaid view). Zooming is smoother (proportional to the trackpad or wheel, around the cursor, as on the diagram), and switching levels draws each diagram once and fades it in rather than jumping.

  The diagram menu's "Export image" is now "Export", which asks whether to download the diagram as an image or as a Mermaid (`.mmd`) file (in the Mermaid view, the image is of the Mermaid diagram). In Mermaid, channels are drawn as parallelograms rather than cylinders, which read as databases.

  Entity diagrams export to Mermaid as entity relationship diagrams (`erDiagram`): each entity with its properties (its identifier as PK, references as FK), relationships with their cardinality (has one, has many, belongs to), entities from other domains named with their domain, and aggregate roots highlighted.

  The diagram's toolbar has a "Render as Mermaid" toggle after its levels (on in the Mermaid view, to go back). The Mermaid view is kept in the URL (`?render=mermaid`), as the level is in `?level=`, so links open in it. Exported images have "Made with EventCatalog · eventcatalog.dev" in a strip under the diagram, as Studio's do (whose badge now sits under the canvas rather than over it). The Share and Export modals open centred on the diagram rather than the page, without jumping as they open, and leaving the Mermaid view fits the diagram to the view.

- ecc2084: Edges in Studio meet nodes at their sides again. Handles were measured while a new node was still popping in (scaled down), so edges joined nodes short of their sides, by up to a hundred pixels on a domain or system box. Handles are measured again once a node has popped in, or a container has finished resizing.
- Updated dependencies [ecc2084]
- Updated dependencies [7ff18c3]
- Updated dependencies [f20b4a5]
- Updated dependencies [ecc2084]
  - @eventcatalog/visualiser@5.1.0

## 5.4.2

### Patch Changes

- d08a3c5: Edges in the visualiser and Studio land on their nodes again. Nodes often render shorter than the layout estimates, so edge ends sat below the node (and missed its handle); they now keep where the layout spread them along a node's side, measured from the node's middle as it renders. Diagrams opened in Studio keep the heights their nodes were laid out at, so their edges land the same way.
- d08a3c5: A system's diagram keeps only that system's own services inside its group. Services owned by another system already on the diagram connect to that system's box, and services with no system (or whose system is not on the diagram) are drawn outside the group.
- Updated dependencies [d08a3c5]
  - @eventcatalog/visualiser@5.0.1

## 5.4.1

### Patch Changes

- 41e9e78: fix(core): Studio's WebMCP tools follow Chrome's annotation rules: `show_nodes` is no longer marked read only (it changes the user's selection and view), and `get_canvas` is marked as returning untrusted content (names, notes and comments come from people)

## 5.4.0

### Minor Changes

- 841d0f3: chore: the MCP server moves to the MCP TypeScript SDK 2 (`@modelcontextprotocol/server` and `client` 2.3.1, `@modelcontextprotocol/ext-apps` 2.0.3). Clients connect as before (protocol 2025-11-25), and MCP Apps work in the same hosts. Custom tools in `eventcatalog.chat.js` keep working with zod 3 and the AI SDK's `jsonSchema()` (which couldn't be used before), and one whose schema can't be read is skipped with a warning instead of failing the MCP server. Tool icons use the SDK's own support. The SDK needs Node.js 20 or later. Calling a tool that doesn't exist now returns a JSON-RPC error (`-32602`) instead of a tool error result

## 5.3.0

### Minor Changes

- 20f3ed3: feat: architecture fitness functions. Write your architecture rules as `*.fitness.ts` files in a `fitness/` folder (or next to a domain, system, service, message or data store), and run them with `npx eventcatalog fitness check` (or `npx @eventcatalog/cli fitness check`). Each function gets the resource it sits alongside and read-only access to the catalog through the SDK, returns the violations it finds, and the check prints the results, writes them to `.eventcatalog/fitness/results.json` and exits with 1 when a rule fails, so it can gate pull requests. New catalogs come with two starter fitness functions and an `npm run fitness` script.

### Patch Changes

- 4bc520e: feat(core): anonymous build telemetry counts a catalog's fitness functions (`fitnessFunctions` in the resource counts), so we can see whether the feature is used. Respects the existing telemetry opt-out.
- Updated dependencies [20f3ed3]
- Updated dependencies [20f3ed3]
  - @eventcatalog/fitness@0.1.0
  - @eventcatalog/sdk@2.31.2
  - @eventcatalog/exporters@0.1.2
  - @eventcatalog/linter@1.2.4

## 5.2.1

### Patch Changes

- ec9d224: Remove the `hidden` frontmatter field from resources, resource docs, users and teams. Resources that set `hidden: true` are now shown in the catalog, MCP server, API catalog, search and exports; the linter reports `hidden` as an unknown field.
- Updated dependencies [ec9d224]
  - @eventcatalog/sdk@2.31.1
  - @eventcatalog/linter@1.2.3
  - @eventcatalog/exporters@0.1.1

## 5.2.0

### Minor Changes

- 234b262: feat: custom exports, parts of the catalog for people outside the team. Each is a file in `exports/` whose frontmatter chooses what's in it (include and exclude, by id or by custom property such as `x-public: true`; references; hide) and whose body is its introduction. `eventcatalog build` writes them to `exports/<id>.html`, and `eventcatalog export <id> [--check]` writes one or reports what's in it and what was left out

### Patch Changes

- Updated dependencies [234b262]
- Updated dependencies [234b262]
  - @eventcatalog/exporters@0.1.0
  - @eventcatalog/sdk@2.31.0
  - @eventcatalog/linter@1.2.2

## 5.1.1

### Patch Changes

- Updated dependencies [5c54ae4]
  - @eventcatalog/exporters@0.0.3

## 5.1.0

### Minor Changes

- 9bd631c: feat(core): `eventcatalog build` now writes an architecture reference, `architecture.html`, to the build output: the whole catalog as one self-contained HTML file to share, attach or host. Every domain, system, service, message, channel, data store, flow, entity and team gets its own section, linked to what it relates to, with message attributes from your schemas, example payloads, TypeScript types and your specifications. It's on by default; turn it off with `exports: { html: { enabled: false } }` in `eventcatalog.config.js`. Server catalogs with auth enabled skip it unless they set `enabled: true`, because build output is served without auth.

### Patch Changes

- Updated dependencies [9bd631c]
  - @eventcatalog/exporters@0.0.2

## 5.0.2

### Patch Changes

- 71d705b: fix(core): add missing space before the version number in the "latest version of this ..." banner
- 7f2bfee: The "New version found" banner on older versions of a page names the resource correctly: a query, entity or architecture decision (it said "querie", "entitie" or "adr"), and on a GraphQL schema page the resource it belongs to (it always said "service"). The GraphQL page's badge shows that resource's type too, and the assistant's prompt on a resource page names it the same way.

## 5.0.1

### Patch Changes

- 0ffe246: Upgrade `@modelcontextprotocol/sdk` from 1.30 to 1.32 for the MCP server.
- Updated dependencies [0ffe246]
  - @eventcatalog/linter@1.2.1

## 5.0.0

### Major Changes

- eb79ef0: Every feature is now included in EventCatalog, with no plan or license key needed. Custom documentation, resource docs, custom pages, custom styles, the schema API and `schemas.txt`, Fields Explorer lineage, schema diffs, schema and directory sources, private remote files, analytics integrations, embedding, federation, the assistant, the MCP server, authentication and governance checks all work without `EVENTCATALOG_SCALE_LICENSE_KEY`, a Starter or Scale plan, or a Backstage license key. The assistant, MCP server and authentication still need server output (`output: 'server'`) and their configuration files.

  Breaking changes:

  - The billing settings page (`/settings/billing`) and the upgrade prompts are removed.
  - The EventCatalog branding (the Discord and GitHub links in the header and the footer) is always shown. `EVENTCATALOG_SHOW_BRANDING` is no longer used.
  - `EVENTCATALOG_STARTER`, `EVENTCATALOG_SCALE` and `ENABLE_EMBED` are no longer passed to the Astro runtime, and the plan helpers (`isEventCatalogStarterEnabled`, `isEventCatalogScaleEnabled` and the features gated on them) are removed from `@utils/feature`.
  - `@eventcatalog/core` and `@eventcatalog/cli` no longer depend on `@eventcatalog/license`.
  - Custom pages are served for every catalog, so a `pages/api` directory now requires `output: 'server'`: static builds fail with a message instead of skipping the routes.
  - The header shows the `repositoryUrl` link next to the EventCatalog links when it's set, rather than in place of them.

- eb79ef0: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- eb79ef0: EventCatalog v5: new visualiser diagrams with levels.

  Diagrams are now laid out with ELK instead of dagre. Edges are routed at right angles around nodes, each with its own connection point so they no longer run on top of each other, and edge labels sit on their edge. Nested groups (subdomains and systems in a domain) are laid out in one pass, and relayouts in the browser load ELK on demand.

  Every diagram uses the same three levels, shown as L1, L2 and L3 in the canvas toolbar (and `?level=1|2|3` in the URL): L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Domain and system pages have a single Diagram page with all three levels.

  Breaking changes:

  - Domain and system diagrams live at `/visualiser/domains/:id/:version` and `/visualiser/systems/:id/:version`, with levels. The domain System Diagram (`/systems-context`), the system Context Diagram (`/context`) and the service Data Dependency Graph (`/data`) pages now redirect to the matching level. The old domain and system Resource Diagram pages are replaced by the Diagram page.
  - Sidebar links are renamed: "System Diagram", "Resource Diagram" and "Context Diagram" become "Diagram", "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram" and "System Context Map" becomes "System Context Diagram". The "Data Dependency Graph" link is removed.
  - `?level=` values follow the new levels (`1` overview, `2` services and data stores, `3` messages and channels).
  - Diagrams are laid out differently, so layouts saved in dev mode for old Resource Diagrams don't carry over to the new pages.
  - `@eventcatalog/visualiser`: `layoutGraph` now returns a promise, the dagre helpers (`createDagreGraph`, `layoutDagreGraph`, `getNodesAndEdgesFromDagre`, `calculatedNodes`) are removed, and edges are drawn along the route in `data.route` when there is one. A new `@eventcatalog/visualiser/layout` entry (no React) exports `layoutWithElk`, `getNodeSize`, `hideMessageNodes`, `hideNodes`, `getMessagesLabel`, `isCarrier` and `isMessageNode`.

- eb79ef0: Remove the Domain Integration Map page (`/visualiser/domain-integrations`), which wasn't linked from anywhere; domain diagrams (L1) show how domains integrate. Entity diagram pages and custom docs domain embeds now say "Diagram" instead of "Map", matching the sidebar.

### Minor Changes

- eb79ef0: `eventcatalog dev` and `eventcatalog build` show the catalog's license in the terminal. With a valid `license.jwt` in the root of the catalog (or at `EC_LICENSE`), verified offline, they show who it's licensed to and when it expires, and the dev header drops the trial badge, only showing "License · N days left" once fewer than 14 days remain. Without one, they show how many days are left of the 60-day trial. An expired or invalid `license.jwt` is reported with the trial status.

  A new Settings > License page shows the catalog's license (who it's licensed to and when it expires, or that it has expired or can't be verified) or its trial, with a link to the license FAQ.

  Build telemetry now includes whether the catalog uses a commercial license or the trial (`license`, `licenseState`) and when each expires (`licenseExpiry`, `trialExpiry`).

- eb79ef0: feat(core): collaborative canvases (experimental, dev server only). People and AI agents design together on a live canvas in EventCatalog Studio (`/studio`, with an icon in the sidebar, replacing the page that linked to the hosted Studio app): drag in components and catalog resources (domains and systems as cards or containers), connect them, comment, and switch between L1, L2 and L3 like the visualiser. Agents join over the MCP server (canvas tools and an MCP App for ChatGPT and Claude) or WebMCP in the browser (turned on from "Connect agent" in browsers without WebMCP of their own), and work on the canvas like a person, with their own pointer. Canvases are kept in memory and are off when authentication is enabled.
- eb79ef0: Show the EventCatalog trial in the header while running `eventcatalog dev`. The badge counts down the 60-day trial from the catalog's trial start date (`tsd` in `eventcatalog.config.js`), shows "Trial ended" once it's over, and links to the license FAQ. It never appears in built or served catalogs.
- eb79ef0: A domain's visualiser page (`/visualiser/domains/:id/:version`) now has levels, like a system's. The domain sidebar has a single "Diagram" link in place of "System Diagram" and "Resource Diagram", and the System Diagram page (`/visualiser/domains/:id/:version/systems-context`) now redirects to level 1. Layouts saved in dev mode for a domain's old Resource Diagram don't carry over to the new page, as its graph is laid out differently (nested in the domain's boxes); save the layout again if needed. L1 shows the domain with its systems and the other domains they send messages to or receive them from. L2 expands the systems into their services and data stores, and L3 adds messages and channels. Subdomains are shown as domains inside the domain, with their own systems and services (at L1, a subdomain without systems is a single card). Other domains' subdomains are shown inside a box for their parent domain. Services not in a system are shown with what they connect to, and a domain without systems or subdomains opens at L2 with L1 greyed out. Services inside a subdomain's systems (`domains/*/subdomains/*/systems/*/services/*`) are now loaded. The visualiser lays out nested groups (systems inside a domain), adds a domain group node, and animates several systems expanding at once. Messages and channels that only other domains send through are placed outside the domain. The canvas toolbar has a section for tools specific to the resource shown; on a domain's diagram it has "Highlight cross-domain communication", which picks out the edges to and from other domains on the level shown (it doesn't change the level). A domain's `<NodeGraph />` on its docs page now shows its Diagram (opening at level 1), rather than an empty graph when its services are in systems. Empty domains are drawn at a proper size, domains with `visualiser: false` get no Diagram page, a service a domain lists itself is shown in it even when another domain's system has it, messages are placed with the service publishing them, and a subdomain's own page labels it as a subdomain.
- eb79ef0: Group a flow's steps by domain, system or team, or by domain with its systems nested inside. A "Group by" menu (top right, or press G) shows how many groups each option makes and whether to draw them as boxes around their steps or as full-width lanes. Groups come from the catalog (each step's domain, system and owning team), so flows need no changes; messages and custom steps sit with the step before them, and actors and external systems get a group of their own. The choice is kept in the URL (`?group=system&groupStyle=boxes`), and `<Flow lanes="team" />` / `<NodeGraph lanes="domain" />` start a flow grouped. Flows no longer show the L1/L2/L3 levels. The step-by-step walkthrough is smaller and starts at the first step: it numbers the steps walked so far, rings the current step, offers a dropdown at branches, expands long summaries, and carries on from the same step when the flow is regrouped. Saving a layout is hidden while a flow is grouped, and the Mermaid export leaves the groups out. Handle animations now run on the compositor and flow pages send less data to the browser, so large flows pan and animate more smoothly.
- eb79ef0: Flow steps can reference channels (`channel: { id, version }`), drawn as channel nodes with a link to their docs. A step's `title` is now optional and defaults to the name of what it references (or the actor, external system or custom node's name, or the step's id); a custom node's `title` defaults to the step's title. Mistakes in flows no longer fail silently: unknown step properties fail the build (custom ones must start with `x-`), steps that use two node types or both `next_step` and `next_steps` fail with a message naming the step and what to change, and a `next_step` to a step that doesn't exist, or a reference to a resource that isn't in the catalog, logs a warning naming the flow and step. The step `type` field is still accepted but ignored. The linter checks the same rules, adds `refs/flow-step-exists` for next steps that aren't in the flow, and checks channel references in flow steps. The SDK adds `FlowBuilder.addChannelStep`, `channel` on `FlowStep`, an optional `title`, and accepts system and channel references when parsing an index.
- eb79ef0: Add a floating canvas toolbar to the visualiser with levels of detail, simulate messages, minimap and fit to view. The levels are the same on every diagram: L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Levels a diagram doesn't have are greyed out (e.g. L1 on a service's diagram). The level is kept in the URL (`?level=2` / `?level=3`) so shared links open at the same level. Adds a "Hide messages" option to the canvas menu, makes the toolbar follow the catalog theme colour, and removes the "Open in EventCatalog Studio" menu item. Clicking a legend entry now hides (or shows again) those nodes rather than highlighting them, re-laying out the graph with an animation and fading the entry while hidden; hidden messages and channels keep the nodes either side connected. Nodes leaving the graph when switching levels now fade out. The level is remembered for each kind of diagram (e.g. services and flows separately), legend entries hidden stay hidden when switching levels, and diagrams levels don't apply to (e.g. entity maps) don't show them.
- eb79ef0: Improve the MCP server. Every tool now has a title and is marked read-only, so MCP clients can auto-approve them, and the server gives clients instructions on how to navigate the catalog. Versions are optional on every tool and default to the latest version (on a domain or system MCP server, the latest version in that domain or system). `getResource` now returns the resource's frontmatter and markdown (`{ id, version, collection, data, body }`) rather than the internal content entry, and `getMessagesProducedOrConsumedByResource` returns the messages a resource sends and receives, resolved to their catalog entries. Hidden resources are no longer listed. The data product tools are now on the MCP server, and the new `showResource` tool (with `view: "architecture"`) returns a resource's architecture diagram, built the same way as its Diagram page (domains and systems with their levels, and `detail: "overview"` for level 1). In MCP clients that support MCP Apps (e.g. Claude, ChatGPT, VS Code) the diagram is shown as the interactive visualiser: switch levels, search, open other resources' diagrams, and click a node to ask the conversation a question about it. Other clients get the diagram as Mermaid. The MCP server now also accepts URLs with a trailing slash (`/docs/mcp/`), and the MCP SDK is updated to 1.30.

  The `.mermaid` version of a domain's or system's Diagram page (`/visualiser/domains/:id/:version.mermaid`) no longer fails in dev and server mode, and diagrams of domains made of systems are no longer empty. Mermaid diagrams now show systems and domains as subgraphs, and label systems, other domains, actors and custom flow steps by name.

- eb79ef0: The MCP server's `showResource` tool (with `view: "schema"`) shows the user the schema of a message (or other resource with a schema) with the same viewer as the Schema Explorer: in MCP clients that support MCP Apps (e.g. Claude, ChatGPT, VS Code), a Schema tab with the highlighted source and a Properties tab for JSON Schema, Avro and Protobuf, which the user can search and expand. Messages with several schemas can switch between them. Other clients get the schema code. The server's instructions now point models at `showResource`, rather than `getSchemaForResource`, when the user wants to see a schema.
- eb79ef0: chore(core): upgrade React and React DOM to 19, and `@asyncapi/react-component` to 3.2.1 (which now supports React 19). Custom React components in your catalog's `components/` folder now run on React 19. If any of them use APIs that React 19 removed (`defaultProps` on function components, `propTypes`, string refs, `ReactDOM.render`, `findDOMNode`), update them.
- eb79ef0: A system's visualiser page (`/visualiser/systems/:id/:version`) now has levels. L1 shows the system context diagram. L2 keeps the context but expands the system into its services and how they connect, with its relationships and actors connected to the expanded system. L3 adds messages and channels. Switching levels animates, and `?level=1|2|3` opens a level directly (the page opens at level 1 otherwise, as it does for domains). Layouts saved in dev mode for the system context carry over to level 1, but those saved for a system's old Resource Diagram don't carry over to levels 2 and 3, as they're laid out differently (inside the system's box). The separate System Context page now redirects to level 1, and the system sidebar has a single "Diagram" link in place of "Context Diagram" and "Resource Diagram". The system being viewed is marked "Viewing" on the context diagram, context layouts leave room for edge labels, and the visualiser `NodeGraph` accepts an `overviewGraph` to show as level 1.
- eb79ef0: Anonymous telemetry stays on by default and can be turned off. Set `EVENTCATALOG_TELEMETRY_DISABLED` or `DO_NOT_TRACK` to `1` or `true`, or set `telemetry: false` in `eventcatalog.config.js`. When telemetry is off, EventCatalog skips collecting and hashing catalog content and does not send the build or create event. Telemetry requests time out after 2 seconds so a slow analytics host cannot stall `eventcatalog dev`, `eventcatalog build`, or `create-eventcatalog`.

### Patch Changes

- eb79ef0: Explain a missing or invalid ADR `status` or `date` clearly. A missing `date` was reported as `` Expected type `"date"`, received `"object"`  `` (with the field name garbled) by the build, and as `Invalid date` by the linter. The build now reports `Required: a date, e.g. 2026-06-01` or `Invalid date: use a date, e.g. 2026-06-01`, and a missing status lists the allowed values. The linter reports a missing date as missing.
- eb79ef0: feat(core): the architecture overview pages (`/architecture/{type}/{id}/{version}`) for domains, systems and services are replaced by their Resources pages. Old links redirect to the Resources page (or to the docs page when there is nothing to list), and the sidebar's Architecture section no longer has an Overview link.
- eb79ef0: fix(core): keep `eventcatalog dev` and `eventcatalog preview` running when an AI agent runs them

  Astro 7 starts its dev and preview servers in the background when it detects an AI agent. The command exited as soon as the server was up, left the server running after the CLI stopped, and hid errors such as a port already in use behind "process exited before becoming ready". EventCatalog now keeps the server in the foreground, as it does in a terminal.

- eb79ef0: Fix several `npm audit` findings in new catalogs: upgrade `astro-seo` to 1.x (it no longer installs `@astrojs/check`) and `hono` to a version with the `hono/jsx` XSS fix, remove `shelljs` from core, and replace `fast-glob` with `glob` in the linter.
- eb79ef0: docs(core): link the authentication introduction to the EventCatalog Discord at eventcatalog.dev/discord
- eb79ef0: Render 4 pages at a time when building a catalog. A catalog with 640 events builds in about 40s rather than 50–75s, with the same pages and less memory.
- eb79ef0: Bump `astro` to 7.3.8, `@astrojs/react` to 7.0.1, `@astrojs/mdx` to 8.0.3, `@astrojs/node` to 11.1.7 and `@astrojs/markdown-remark` to 7.3.2.
- eb79ef0: Bump `@xyflow/react` from 12.8.6 to 12.12.0.
- eb79ef0: feat(core): ways to buy a license from the trial, and neutral colours in Settings

  Settings > License shows "Buy a license" (pricing) and "Talk to us" while the trial runs, and "Buy Business" (the order form) once it has ended. Its left column says who qualifies for Free Use, with a link to get a free key, and links to the license FAQ, which replaces the separate Learn more section. The Business Source License link goes to the LICENSE file on main. An expired license explains that organisations that don't qualify for Free Use need a commercial license in production, that the catalog keeps building, and offers Renew license and Talk to us. Every settings page now has the same top border.

  The terminal box links to pricing during the trial, and to the order form, a free key and the Free Use note once it has ended. The dev header trial badge opens Settings > License, and links to the order form once the trial has ended.

  Badges, buttons, toggles and cards in Settings and the dev header trial badge use black or white, following the light or dark theme, instead of the catalog's accent colour.

- eb79ef0: The architecture graph (on the homepage, in `<ArchitectureGraph/>` embeds and at `/visualiser/graph`) now appears with its layout already settled instead of drifting into place for about five seconds. The first layout settles before it paints, in short slices that don't block the page; switching lens or focusing a resource still animates.
- eb79ef0: fix(core): when `eventcatalog.chat.js` fails to load, the assistant explains how to fix it instead of showing a raw JSON error. In `eventcatalog dev` it shows why the file didn't load (e.g. a missing package) and the steps to fix it; elsewhere it points readers to the catalog owner.
- eb79ef0: fix(core): read LikeC4 views without slow backtracking on long dotted names, and detect Okta sign-ins from the token issuer's host
- eb79ef0: feat(core): check for a commercial license first, then fall back to Scale and Starter license keys

  A commercial license now warns 30 days before it expires (up from 14): a yellow box in the terminal, a "License · N days left" badge in the dev header, and a callout on Settings > License. An expired license gets its own "EventCatalog License Expired" box in `eventcatalog dev` and `eventcatalog build`, a "License expired" badge in the dev header, and a red callout on the license page. Both link to eventcatalog.cloud to renew (a "Renew license" button on Settings > License), and the dev header badge opens Settings > License.

- eb79ef0: fix(core): load `eventcatalog.config.js` from the catalog, and fail `eventcatalog generate` when a generator fails

  When a catalog's `package.json` didn't say `"type": "module"` (a new catalog's doesn't), EventCatalog loaded a copy of `eventcatalog.config.js` from a temporary folder. Paths the config built from its own location (`__dirname` from `import.meta.url`) and its relative imports pointed into that folder, so generators couldn't find their specs (e.g. in the openapi template). The config is now loaded from the catalog.

  `eventcatalog generate` also exited with code 0 when a generator failed. It now exits with code 1, so CI steps fail.

- eb79ef0: Make the purple accent easier to read in dark mode with the default theme (for example schema property types and the trial badge). Dark mode now uses a lighter purple, like the other built-in themes do.
- eb79ef0: chore(core): turn off Astro's telemetry

  `eventcatalog dev`, `build` and `preview` run Astro, which sent anonymous usage data (the command, config settings and machine details) to Astro by default. EventCatalog now turns it off for every catalog.

- eb79ef0: fix(visualiser): put an edge's label on its own line when the layout hasn't routed it

  Edges drawn as a step between two nodes (e.g. added in Studio from the catalog) had their label in the middle, where edges from one node to nodes in the same column run on top of each other, so a label could sit on another edge's line ("reads and writes" on the line to an event). The label now sits on the edge's last stretch, into its target.

- eb79ef0: Stop entity maps warning `Referenced entity "…" not found` when an entity from another domain references an entity that is in the catalog but not on the map. The warning now only appears for references to entities that don't exist.
- eb79ef0: `eventcatalog dev` starts faster and the first page no longer reloads itself:

  - Pre-bundled dependencies are reused between starts. The order Astro listed packages in changed from one start to the next, so Vite treated every start as a config change and re-bundled all of them.
  - The first page loads once instead of up to three times. Astro's startup content write no longer reloads it, and the view-transition modules are pre-bundled instead of being found on the first page.
  - The startup prewarm now renders the homepage. It requested `127.0.0.1` while the dev server can listen on IPv6 only, and stopped at `/ping`, so it never reached the homepage.

- eb79ef0: Build static catalogs faster: reuse graph layouts across a message's pages, highlight schemas without working out the theme again for every token, and check links with a streaming HTML parser. A catalog with 640 events builds about 25% faster, with the same pages.
- eb79ef0: fix(core): keep server-only code out of the Fields Explorer's browser bundle

  Building a catalog warned that `node:fs` and `node:path` were "externalized for browser compatibility", and the Fields Explorer's browser code included the catalog's `eventcatalog.config.js`. The Fields Explorer now lays out its graph without reading the config, and the collection helpers it uses no longer need `node:path`.

- eb79ef0: Fix duplicate overlapping edges between a service and a data store it both reads from and writes to on system visualiser pages.
- eb79ef0: fix(core): a flow's Resources page lists the systems and channels its steps point at

  Steps that point at a `channel`, or a `system` (or `systems`), were left off the flow's Resources page, and a flow whose steps only pointed at those had no Resources page. They're now listed, under Systems and Channels, with a pointer without a version meaning the latest.

- eb79ef0: fix(core): show "Loading graph..." in the graph's box, not at the top right of the homepage

  While a diagram loaded, its "Loading graph..." text showed where the diagram's code sits on the page rather than where the diagram is drawn: on a homepage with a diagram, that was the top right. It now shows in the diagram's box.

- eb79ef0: feat(core): a dashboard homepage

  Catalogs without their own homepage open on a dashboard: the catalog's title and tagline with search and Ask, counts of its domains, services, messages, flows, schemas and teams, and the architecture graph (or, when the graph isn't turned on, what changed most recently, dated from git). A custom homepage can show it too, with `<CatalogDashboard />` from `Astro.props.components` (and an optional `title` and `description`).

- eb79ef0: fix(core): an easier to read license and trial box in the terminal: a short headline, the details as aligned rows (who it's licensed to, when it expires, the trial) and the links on their own rows
- eb79ef0: fix(core): show the trial or a commercial license, not both, and ask legacy key customers for a license.jwt

  - A catalog is on the trial or has a commercial license: with an expired license, Settings > License and the terminal show the license and how to renew it, without the trial (as the dev header does).
  - A Scale or Starter plan using a legacy license key (from before EventCatalog 5) is asked to contact us for a license.jwt.

- eb79ef0: feat(core): show MCP architecture diagrams and schemas in one viewer that opens full screen

  `showResource` shows architecture diagrams and schemas in one MCP App view. Its results carry an `openai/widgetSessionId`, so ChatGPT keeps one viewer open and switches it to each diagram or schema instead of showing another. The view asks hosts to open it full screen (`openai/ui` `preferredDisplayMode`) and declares the display modes it supports.

- eb79ef0: Return the 404 page for unknown resources and versions when EventCatalog runs as a server (e.g. `/docs/events/order-created/9.9.9`), instead of an empty 500 logged as `[object Response]`. Unknown discover and directory types and the visualiser's designs page return 404 too.
- eb79ef0: Use the catalog's `title` in page titles instead of a hardcoded "EventCatalog". Pages now read `Domains | Ordering | Acme Inc` (page first, then the catalog), the homepage is just the catalog's title, and `og:title` matches. Catalogs without a `title` keep "EventCatalog".
- eb79ef0: Rank resource search results by how well they match: an exact name first, then names that start with or contain the query, then id matches, then summary-only matches. Summary-only matches no longer appear above, or push out, resources whose name matches.
- eb79ef0: The npm readme licence badge now says BSL 1.1, and the licence section states that EventCatalog is source-available, free for eligible organisations, and otherwise covered by a subscription.
- eb79ef0: Remove the service "Data Dependency Graph" (`/visualiser/services/:id/:version/data`). Level 2 of the service's Diagram shows the same data stores (and the services it talks to), so the page now redirects there and the sidebar link is gone.
- eb79ef0: feat(core): the domain and system Resources page now matches the discover pages, with a smaller header and a full-height table that you can paginate. The pagination footer is shared with the discover tables.

  Each row on the Resources page also has a "..." menu to view the resource's docs, open it in the visualiser, view its schema (when it has one), or add it to your favorites.

- eb79ef0: feat(core): services, flows, channels, events, commands and queries now have a Resources page, like domains and systems, linked from Quick Reference in the sidebar:

  - Services list the messages they send and receive, their entities, the data stores they read from or write to, and the flows they appear in (including flows that use the service in a step).
  - Flows list the services, messages, agents, data stores, data products and sub-flows their steps use.
  - Channels list the services and agents that produce messages onto them or receive messages from them, and the messages they transport.
  - Messages list what produces and consumes them, the channels they travel on, the flows they appear in, and the messages they trigger or are triggered by.

  Every Resources page also lists the decision records (ADRs) that apply to it, and has a Relationship column showing how each resource connects (for example Contains, Owns, Sends, Receives, Reads from, Writes to, Produces, Consumes, Transports, Triggers or Governed by), with Inbound and Outbound filters when a page has connections going both ways. The Type column names each row in the singular (Command, Event, Data Store).

- eb79ef0: fix(core): schema pages with examples now load their interactive parts (sidebar, search, theme toggle, schema viewer and code groups). Code groups no longer log a hydration mismatch in the browser console.
- eb79ef0: perf(core): schema pages no longer send the viewed version's flow and usage graphs twice

  A schema page sent the version being viewed in full twice: as the page's message, and again in the list of versions to switch between and compare, including the laid-out graphs of every flow it's in. The list now leaves the graphs out, as switching and comparing only use the schemas. In the example catalog, a schema page is about a third smaller (1.2 MB to 0.8 MB) and the build 14 MB smaller.

- eb79ef0: feat(core): list each domain's MCP server on Settings > MCP, next to the Catalog MCP Server, with full URLs to copy
- eb79ef0: Sidebar links to visualiser diagrams now say "Diagram" rather than "Map", matching system and domain pages: "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram", and "System Context Map" becomes "System Context Diagram".
- eb79ef0: The sidebar no longer repeats a heading's icon on every item under it. For example, events listed under Events, and the items in the Channels, Entities, Decision Records, Domains and Flows lists, now show just their names. Custom icons still show.
- eb79ef0: chore(core): rename the "Domain Resources" and "System Resources" sidebar links to "Resources"
- eb79ef0: The sidebar now shows with the page instead of after its JavaScript and data load. Each page renders its own sidebar level on the server, and the full navigation (`/api/sidebar-data.json`) loads straight away rather than when the browser is idle, so drilling down and search are ready sooner.
- eb79ef0: Stop the server along with the CLI. When `eventcatalog start` (or `dev`, `build` or `preview`) receives SIGTERM, SIGINT or SIGHUP, it now passes the signal to the process it started and exits once that has stopped, rather than leaving the server running and holding its port.
- eb79ef0: feat(core): include Studio in build analytics

  Build analytics now say where Studio is on (`off`, `dev` or `server`) and how EventCatalog stores state (`memory` or `sqlite`). With SQLite storage, they also count Studio's canvases, how many changed in the last 7 and 30 days, and how many were deleted (counts only, never canvas names or contents). `eventcatalog start` now sends the same event, so a catalog running in production is counted too. Telemetry can still be turned off with `EVENTCATALOG_TELEMETRY_DISABLED=1`, `DO_NOT_TRACK=1` or `telemetry: false`.

- eb79ef0: feat(visualiser): Studio's canvas is now part of the visualiser, at `@eventcatalog/visualiser/studio` (with its styles at `@eventcatalog/visualiser/studio.css`), shared by EventCatalog Studio and Studio on the web: the canvas's document, levels, layout and placement, live presence, and its nodes, comments, hotspots and controls. EventCatalog Studio uses it, and its components list gains the kinds of data store (database, cache, search index, object store), teams and entities.

  Studio's canvas shares its Yjs document with the app using it, so `yjs` is an optional peer dependency (`^13.6.0`): install it alongside the visualiser to use `@eventcatalog/visualiser/studio` (one copy of Yjs, the app's). Diagrams (`NodeGraph`) don't need it. `zod` is a new dependency (the model at `@eventcatalog/visualiser/model`).

- eb79ef0: feat(core): Studio's canvas menu (top left) and its bar at the top right now look like the visualiser's menu at the top left of a diagram: the same button, title, menu icon and menu items, from styles the visualiser exports (`DIAGRAM_MENU_*`) and uses itself. The people list at the top right is no longer shown (with its divider) when you're signed in and nobody else is on the canvas.
- eb79ef0: fix(core): focus Studio's catalog search when its tab is chosen

  Choosing the Catalog Resources tab left the focus on the tab, so typing a resource's name ran the canvas's shortcuts (typing "Order Service" picked the Comment tool and changed the canvas). The search box is now focused, so typing searches the catalog.

- eb79ef0: feat(core): delete Studio canvases (from the canvas menu or each canvas's menu on the Studio page, after asking; anyone who has the canvas open is told and it can't come back), make a copy of a canvas (its design, as a new draft), the Studio API (`/api/studio/canvases`: list, create, get, copy and delete canvases, in JSON, behind sign-in when it's on), and a catalog-wide `storage` setting replacing `studio.storage`: one SQLite database for every feature that keeps state (`.eventcatalog/eventcatalog.db` by default), brought up to date by versioned SQL migrations as `eventcatalog dev` and `eventcatalog start` start. Canvases kept with `studio.storage` aren't moved to it
- eb79ef0: feat(core): Studio editing improvements: a Studio page listing the canvases (with previews, when they were created and last updated, status filter, search and pagination) that asks for your name on your first visit and shows it, with a button to change it, Studio with sign-in (SSO) on (only signed-in people can open canvases, shown by the name and picture they signed in with (in the app's header, not again in Studio), on their pointer, comments and the people on a canvas; a canvas shown inside a chat syncs through its MCP tools when the socket refuses it), `studio.enabled: false` turning Studio off everywhere, naming a canvas as you start it, a share dialog for inviting people, a redesigned details panel (opened by double clicking or from the right-click menu, saved with Save changes as one undo step) with versions that people and agents can set, copy, cut, paste and duplicate (keyboard and right-click menu), clear selection and drop-into-container highlights, dragging a connection's end to another node, containers that grow to fit what's dragged or resized inside them (and can't be resized smaller than it), comments included in select all, Figma-style comment pins (the people in the thread, and a preview with the reply count on hover), node-shaped drag previews, text you can write straight on the canvas, sticky notes on L1 and L2 (each note is shown on the level it was added on), catalog services and messages added with their connections (a service's messages and data stores, or the services that send and receive a message), Studio in production builds (`studio.enabled` with `output: 'server'`, served by `eventcatalog start`), canvases kept between restarts in a SQLite database (`studio.storage` in eventcatalog.config.js; in memory by default), canvas statuses (draft, proposed, accepted, rejected, with who changed them and why; changing an accepted canvas makes it a draft again), comment threads that can be dragged around or opened bigger, agents that talk in the chat instead of leaving comments, and L1 and L2 drawn like EventCatalog's diagrams
- eb79ef0: feat(core): "Open in Studio" in the visualiser's menu (when Studio is on) asks what to call the canvas (the diagram's name to start with) and starts it from the diagram, as a starting point for a new design: all its catalog resources and actors (from any level, a domain or system comes with everything in it), where they are, in the domains and systems they're in, with the connections between them, opened at the level the diagram was shown at, with its levels looking exactly as the diagram showed them (until the canvas is changed). The Studio API can create a canvas with nodes and edges (`POST /api/studio/canvases` with `nodes` and `edges`, as the `add_to_canvas` MCP tool takes them), and containers can be given a size. Connections on a Studio canvas are now drawn like the visualiser's, along the routes its layout gives them (around the nodes, following them when they're moved): copied from the diagram, and when the canvas is laid out (Reorder, or the `layout_canvas` tool). Studio's actors and levels now look like the visualiser's (its actor card, external systems, subdomains, relationships between systems). Studio and the visualiser share their canvas background, legend, bottom bar, fit to screen, zoom controls (the visualiser's bar can now zoom in and out, and shows the zoom) and tooltips. The visualiser has an `onOpenInStudio` callback for it. Studio's components and catalog lists only show what the level you're on shows, and what you add there stays on that level. Catalog resources go on a canvas at their latest version, so a diagram of an older version opens with the latest ones. L1 and L2 on a canvas can now be edited like L3 (move, resize, connect, delete, edit), each level keeps its own layout (a diagram's to start with), and adding something never reorganises what's there.
- eb79ef0: perf(core): Studio and the visualiser do far less work, mostly while nothing is happening. Nothing animates forever anymore: handles' glow pulses only on the node you're on or have selected, and the page's loading bar and the closed chat panel no longer animate while hidden (on every page). Simulated messages pause while the canvas is panned, zoomed or dragged, the envelopes are no longer dashed, and graphs of more than 30 nodes only simulate messages when asked (with the toggle or `?animate=true`), even if they were turned on for another graph. Expanded message groups follow "Simulate messages". Clicking the canvas no longer redraws every node and edge, and no longer animates flow edges. In Studio, a dragged node (or everything in a dragged container) no longer redraws its content on every frame, zooming no longer redraws comment pins and other people's pointers, and nodes are only written to the canvas when they change (a drop in a container no longer rewrites everything in it). L1 and L2 keep what didn't change when they're arranged again, and deleting a node removes where it was on them.
- eb79ef0: fix(core): only send build telemetry for real `eventcatalog dev` and `build` runs, which always include the command and catalog id, so package scanners calling the telemetry module after a release don't count as new catalogs
- eb79ef0: The EventCatalog trial is now 60 days instead of 90. The dev header badge, Settings > License page, terminal license status and `trialExpiry` telemetry all use the new length.
- eb79ef0: Fix `/visualiser/{type}/{id}` (no version) returning a 500 when EventCatalog runs as a server. It now redirects to the resource's latest version (keeping the query string), returns a 404 for resources that don't exist, and covers every resource with a visualiser page (queries, flows, channels, agents, systems and data products too).
- eb79ef0: fix(core): bundle the WebMCP relay's browser files instead of installing `@mcp-b/webmcp-local-relay`

  Studio serves the relay's three browser files so a canvas can hand its tools to desktop MCP clients. They're now part of EventCatalog (copied from the relay 5.1.0, MIT), so installing EventCatalog no longer installs the relay's Node dependencies, which pinned vulnerable versions of `@modelcontextprotocol/core` (SNYK-JS-MODELCONTEXTPROTOCOLCORE-20579858) and `zod`.

- eb79ef0: fix: require `zod` 4.6.6 or later, which fixes a denial of service when parsing large arrays (SNYK-JS-ZOD-20510278)
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
  - @eventcatalog/linter@1.2.0
  - @eventcatalog/visualiser@5.0.0
  - @eventcatalog/sdk@2.30.0

## 5.0.0-beta.35

### Patch Changes

- 4fd0e2b: fix(core): read LikeC4 views without slow backtracking on long dotted names, and detect Okta sign-ins from the token issuer's host

## 5.0.0-beta.34

### Patch Changes

- f70805e: fix(core): bundle the WebMCP relay's browser files instead of installing `@mcp-b/webmcp-local-relay`

  Studio serves the relay's three browser files so a canvas can hand its tools to desktop MCP clients. They're now part of EventCatalog (copied from the relay 5.1.0, MIT), so installing EventCatalog no longer installs the relay's Node dependencies, which pinned vulnerable versions of `@modelcontextprotocol/core` (SNYK-JS-MODELCONTEXTPROTOCOLCORE-20579858) and `zod`.

- f70805e: fix: require `zod` 4.6.6 or later, which fixes a denial of service when parsing large arrays (SNYK-JS-ZOD-20510278)
- Updated dependencies [f70805e]
  - @eventcatalog/sdk@2.30.0-beta.2
  - @eventcatalog/visualiser@5.0.0-beta.8
  - @eventcatalog/linter@1.2.0-beta.5

## 5.0.0-beta.33

### Patch Changes

- 9b85f4e: fix(core): a flow's Resources page lists the systems and channels its steps point at

  Steps that point at a `channel`, or a `system` (or `systems`), were left off the flow's Resources page, and a flow whose steps only pointed at those had no Resources page. They're now listed, under Systems and Channels, with a pointer without a version meaning the latest.

## 5.0.0-beta.32

### Patch Changes

- 2942396: perf(core): schema pages no longer send the viewed version's flow and usage graphs twice

  A schema page sent the version being viewed in full twice: as the page's message, and again in the list of versions to switch between and compare, including the laid-out graphs of every flow it's in. The list now leaves the graphs out, as switching and comparing only use the schemas. In the example catalog, a schema page is about a third smaller (1.2 MB to 0.8 MB) and the build 14 MB smaller.

## 5.0.0-beta.31

### Patch Changes

- 69513c6: docs(core): link the authentication introduction to the EventCatalog Discord at eventcatalog.dev/discord

## 5.0.0-beta.30

### Patch Changes

- fc67125: fix(visualiser): put an edge's label on its own line when the layout hasn't routed it

  Edges drawn as a step between two nodes (e.g. added in Studio from the catalog) had their label in the middle, where edges from one node to nodes in the same column run on top of each other, so a label could sit on another edge's line ("reads and writes" on the line to an event). The label now sits on the edge's last stretch, into its target.

- fc67125: feat(core): a dashboard homepage

  Catalogs without their own homepage open on a dashboard: the catalog's title and tagline with search and Ask, counts of its domains, services, messages, flows, schemas and teams, and the architecture graph (or, when the graph isn't turned on, what changed most recently, dated from git). A custom homepage can show it too, with `<CatalogDashboard />` from `Astro.props.components` (and an optional `title` and `description`).

- fc67125: fix(core): focus Studio's catalog search when its tab is chosen

  Choosing the Catalog Resources tab left the focus on the tab, so typing a resource's name ran the canvas's shortcuts (typing "Order Service" picked the Comment tool and changed the canvas). The search box is now focused, so typing searches the catalog.

- Updated dependencies [fc67125]
  - @eventcatalog/visualiser@5.0.0-beta.7

## 5.0.0-beta.29

### Patch Changes

- a81e7ac: feat(core): ways to buy a license from the trial, and neutral colours in Settings

  Settings > License shows "Buy a license" (pricing) and "Talk to us" while the trial runs, and "Buy Business" (the order form) once it has ended. Its left column says who qualifies for Free Use, with a link to get a free key, and links to the license FAQ, which replaces the separate Learn more section. The Business Source License link goes to the LICENSE file on main. An expired license explains that organisations that don't qualify for Free Use need a commercial license in production, that the catalog keeps building, and offers Renew license and Talk to us. Every settings page now has the same top border.

  The terminal box links to pricing during the trial, and to the order form, a free key and the Free Use note once it has ended. The dev header trial badge opens Settings > License, and links to the order form once the trial has ended.

  Badges, buttons, toggles and cards in Settings and the dev header trial badge use black or white, following the light or dark theme, instead of the catalog's accent colour.

- 2a561d8: fix(core): show "Loading graph..." in the graph's box, not at the top right of the homepage

  While a diagram loaded, its "Loading graph..." text showed where the diagram's code sits on the page rather than where the diagram is drawn: on a homepage with a diagram, that was the top right. It now shows in the diagram's box.

- a81e7ac: fix(core): show the trial or a commercial license, not both, and ask legacy key customers for a license.jwt
  - A catalog is on the trial or has a commercial license: with an expired license, Settings > License and the terminal show the license and how to renew it, without the trial (as the dev header does).
  - A Scale or Starter plan using a legacy license key (from before EventCatalog 5) is asked to contact us for a license.jwt.

## 5.0.0-beta.28

### Patch Changes

- bee109f: feat(core): include Studio in build analytics

  Build analytics now say where Studio is on (`off`, `dev` or `server`) and how EventCatalog stores state (`memory` or `sqlite`). With SQLite storage, they also count Studio's canvases, how many changed in the last 7 and 30 days, and how many were deleted (counts only, never canvas names or contents). `eventcatalog start` now sends the same event, so a catalog running in production is counted too. Telemetry can still be turned off with `EVENTCATALOG_TELEMETRY_DISABLED=1`, `DO_NOT_TRACK=1` or `telemetry: false`.

## 5.0.0-beta.27

### Patch Changes

- db49993: fix(core): load `eventcatalog.config.js` from the catalog, and fail `eventcatalog generate` when a generator fails

  When a catalog's `package.json` didn't say `"type": "module"` (a new catalog's doesn't), EventCatalog loaded a copy of `eventcatalog.config.js` from a temporary folder. Paths the config built from its own location (`__dirname` from `import.meta.url`) and its relative imports pointed into that folder, so generators couldn't find their specs (e.g. in the openapi template). The config is now loaded from the catalog.

  `eventcatalog generate` also exited with code 0 when a generator failed. It now exits with code 1, so CI steps fail.

## 5.0.0-beta.26

### Patch Changes

- dbcff86: chore(core): turn off Astro's telemetry

  `eventcatalog dev`, `build` and `preview` run Astro, which sent anonymous usage data (the command, config settings and machine details) to Astro by default. EventCatalog now turns it off for every catalog.

## 5.0.0-beta.25

### Patch Changes

- 5ed7f74: fix(core): keep `eventcatalog dev` and `eventcatalog preview` running when an AI agent runs them

  Astro 7 starts its dev and preview servers in the background when it detects an AI agent. The command exited as soon as the server was up, left the server running after the CLI stopped, and hid errors such as a port already in use behind "process exited before becoming ready". EventCatalog now keeps the server in the foreground, as it does in a terminal.

## 5.0.0-beta.24

### Patch Changes

- a6a51ce: fix(core): keep server-only code out of the Fields Explorer's browser bundle

  Building a catalog warned that `node:fs` and `node:path` were "externalized for browser compatibility", and the Fields Explorer's browser code included the catalog's `eventcatalog.config.js`. The Fields Explorer now lays out its graph without reading the config, and the collection helpers it uses no longer need `node:path`.

## 5.0.0-beta.23

### Patch Changes

- d34ae95: Explain a missing or invalid ADR `status` or `date` clearly. A missing `date` was reported as `` Expected type `"date"`, received `"object"`  `` (with the field name garbled) by the build, and as `Invalid date` by the linter. The build now reports `Required: a date, e.g. 2026-06-01` or `Invalid date: use a date, e.g. 2026-06-01`, and a missing status lists the allowed values. The linter reports a missing date as missing.
- Updated dependencies [d34ae95]
  - @eventcatalog/linter@1.2.0-beta.4

## 5.0.0-beta.22

### Patch Changes

- d0e6c50: Return the 404 page for unknown resources and versions when EventCatalog runs as a server (e.g. `/docs/events/order-created/9.9.9`), instead of an empty 500 logged as `[object Response]`. Unknown discover and directory types and the visualiser's designs page return 404 too.
- e2f1607: Fix `/visualiser/{type}/{id}` (no version) returning a 500 when EventCatalog runs as a server. It now redirects to the resource's latest version (keeping the query string), returns a 404 for resources that don't exist, and covers every resource with a visualiser page (queries, flows, channels, agents, systems and data products too).

## 5.0.0-beta.21

### Patch Changes

- 1d6c716: Stop the server along with the CLI. When `eventcatalog start` (or `dev`, `build` or `preview`) receives SIGTERM, SIGINT or SIGHUP, it now passes the signal to the process it started and exits once that has stopped, rather than leaving the server running and holding its port.

## 5.0.0-beta.20

### Patch Changes

- bae7a72: Rank resource search results by how well they match: an exact name first, then names that start with or contain the query, then id matches, then summary-only matches. Summary-only matches no longer appear above, or push out, resources whose name matches.

## 5.0.0-beta.19

### Patch Changes

- 77e24ba: Use the catalog's `title` in page titles instead of a hardcoded "EventCatalog". Pages now read `Domains | Ordering | Acme Inc` (page first, then the catalog), the homepage is just the catalog's title, and `og:title` matches. Catalogs without a `title` keep "EventCatalog".

## 5.0.0-beta.18

### Patch Changes

- Updated dependencies [32c02c5]
  - @eventcatalog/linter@1.2.0-beta.3

## 5.0.0-beta.17

### Patch Changes

- 86b72a8: Stop entity maps warning `Referenced entity "…" not found` when an entity from another domain references an entity that is in the catalog but not on the map. The warning now only appears for references to entities that don't exist.

## 5.0.0-beta.16

### Patch Changes

- f8c863f: Render 4 pages at a time when building a catalog. A catalog with 640 events builds in about 40s rather than 50–75s, with the same pages and less memory.
- 2845070: Build static catalogs faster: reuse graph layouts across a message's pages, highlight schemas without working out the theme again for every token, and check links with a streaming HTML parser. A catalog with 640 events builds about 25% faster, with the same pages.

## 5.0.0-beta.15

### Patch Changes

- bcaa8c8: Bump `astro` to 7.3.8, `@astrojs/react` to 7.0.1, `@astrojs/mdx` to 8.0.3, `@astrojs/node` to 11.1.7 and `@astrojs/markdown-remark` to 7.3.2.

## 5.0.0-beta.14

### Patch Changes

- a48808e: The architecture graph (on the homepage, in `<ArchitectureGraph/>` embeds and at `/visualiser/graph`) now appears with its layout already settled instead of drifting into place for about five seconds. The first layout settles before it paints, in short slices that don't block the page; switching lens or focusing a resource still animates.
- 7d739ff: `eventcatalog dev` starts faster and the first page no longer reloads itself:

  - Pre-bundled dependencies are reused between starts. The order Astro listed packages in changed from one start to the next, so Vite treated every start as a config change and re-bundled all of them.
  - The first page loads once instead of up to three times. Astro's startup content write no longer reloads it, and the view-transition modules are pre-bundled instead of being found on the first page.
  - The startup prewarm now renders the homepage. It requested `127.0.0.1` while the dev server can listen on IPv6 only, and stopped at `/ping`, so it never reached the homepage.

- 5b3bb22: The sidebar now shows with the page instead of after its JavaScript and data load. Each page renders its own sidebar level on the server, and the full navigation (`/api/sidebar-data.json`) loads straight away rather than when the browser is idle, so drilling down and search are ready sooner.

## 5.0.0-beta.13

### Patch Changes

- 3ad5590: feat(visualiser): Studio's canvas is now part of the visualiser, at `@eventcatalog/visualiser/studio` (with its styles at `@eventcatalog/visualiser/studio.css`), shared by EventCatalog Studio and Studio on the web: the canvas's document, levels, layout and placement, live presence, and its nodes, comments, hotspots and controls. EventCatalog Studio uses it, and its components list gains the kinds of data store (database, cache, search index, object store), teams and entities.

  Studio's canvas shares its Yjs document with the app using it, so `yjs` is an optional peer dependency (`^13.6.0`): install it alongside the visualiser to use `@eventcatalog/visualiser/studio` (one copy of Yjs, the app's). Diagrams (`NodeGraph`) don't need it. `zod` is a new dependency (the model at `@eventcatalog/visualiser/model`).

- Updated dependencies [3ad5590]
  - @eventcatalog/visualiser@5.0.0-beta.6

## 5.0.0-beta.12

### Patch Changes

- be93ced: feat(core): Studio's canvas menu (top left) and its bar at the top right now look like the visualiser's menu at the top left of a diagram: the same button, title, menu icon and menu items, from styles the visualiser exports (`DIAGRAM_MENU_*`) and uses itself. The people list at the top right is no longer shown (with its divider) when you're signed in and nobody else is on the canvas.
- be93ced: feat(core): "Open in Studio" in the visualiser's menu (when Studio is on) asks what to call the canvas (the diagram's name to start with) and starts it from the diagram, as a starting point for a new design: all its catalog resources and actors (from any level, a domain or system comes with everything in it), where they are, in the domains and systems they're in, with the connections between them, opened at the level the diagram was shown at, with its levels looking exactly as the diagram showed them (until the canvas is changed). The Studio API can create a canvas with nodes and edges (`POST /api/studio/canvases` with `nodes` and `edges`, as the `add_to_canvas` MCP tool takes them), and containers can be given a size. Connections on a Studio canvas are now drawn like the visualiser's, along the routes its layout gives them (around the nodes, following them when they're moved): copied from the diagram, and when the canvas is laid out (Reorder, or the `layout_canvas` tool). Studio's actors and levels now look like the visualiser's (its actor card, external systems, subdomains, relationships between systems). Studio and the visualiser share their canvas background, legend, bottom bar, fit to screen, zoom controls (the visualiser's bar can now zoom in and out, and shows the zoom) and tooltips. The visualiser has an `onOpenInStudio` callback for it. Studio's components and catalog lists only show what the level you're on shows, and what you add there stays on that level. Catalog resources go on a canvas at their latest version, so a diagram of an older version opens with the latest ones. L1 and L2 on a canvas can now be edited like L3 (move, resize, connect, delete, edit), each level keeps its own layout (a diagram's to start with), and adding something never reorganises what's there.
- be93ced: perf(core): Studio and the visualiser do far less work, mostly while nothing is happening. Nothing animates forever anymore: handles' glow pulses only on the node you're on or have selected, and the page's loading bar and the closed chat panel no longer animate while hidden (on every page). Simulated messages pause while the canvas is panned, zoomed or dragged, the envelopes are no longer dashed, and graphs of more than 30 nodes only simulate messages when asked (with the toggle or `?animate=true`), even if they were turned on for another graph. Expanded message groups follow "Simulate messages". Clicking the canvas no longer redraws every node and edge, and no longer animates flow edges. In Studio, a dragged node (or everything in a dragged container) no longer redraws its content on every frame, zooming no longer redraws comment pins and other people's pointers, and nodes are only written to the canvas when they change (a drop in a container no longer rewrites everything in it). L1 and L2 keep what didn't change when they're arranged again, and deleting a node removes where it was on them.
- Updated dependencies [be93ced]
- Updated dependencies [be93ced]
- Updated dependencies [be93ced]
  - @eventcatalog/visualiser@5.0.0-beta.5

## 5.0.0-beta.11

### Patch Changes

- ae5b278: The npm readme licence badge now says BSL 1.1, and the licence section states that EventCatalog is source-available, free for eligible organisations, and otherwise covered by a subscription.

## 5.0.0-beta.10

### Patch Changes

- 54d3164: feat(core): delete Studio canvases (from the canvas menu or each canvas's menu on the Studio page, after asking; anyone who has the canvas open is told and it can't come back), make a copy of a canvas (its design, as a new draft), the Studio API (`/api/studio/canvases`: list, create, get, copy and delete canvases, in JSON, behind sign-in when it's on), and a catalog-wide `storage` setting replacing `studio.storage`: one SQLite database for every feature that keeps state (`.eventcatalog/eventcatalog.db` by default), brought up to date by versioned SQL migrations as `eventcatalog dev` and `eventcatalog start` start. Canvases kept with `studio.storage` aren't moved to it

## 5.0.0-beta.9

### Minor Changes

- 004e736: Anonymous telemetry stays on by default and can be turned off. Set `EVENTCATALOG_TELEMETRY_DISABLED` or `DO_NOT_TRACK` to `1` or `true`, or set `telemetry: false` in `eventcatalog.config.js`. When telemetry is off, EventCatalog skips collecting and hashing catalog content and does not send the build or create event. Telemetry requests time out after 2 seconds so a slow analytics host cannot stall `eventcatalog dev`, `eventcatalog build`, or `create-eventcatalog`.

## 5.0.0-beta.8

### Patch Changes

- 7fbb13e: fix(core): an easier to read license and trial box in the terminal: a short headline, the details as aligned rows (who it's licensed to, when it expires, the trial) and the links on their own rows
- dfe533a: feat(core): Studio editing improvements: a Studio page listing the canvases (with previews, when they were created and last updated, status filter, search and pagination) that asks for your name on your first visit and shows it, with a button to change it, Studio with sign-in (SSO) on (only signed-in people can open canvases, shown by the name and picture they signed in with (in the app's header, not again in Studio), on their pointer, comments and the people on a canvas; a canvas shown inside a chat syncs through its MCP tools when the socket refuses it), `studio.enabled: false` turning Studio off everywhere, naming a canvas as you start it, a share dialog for inviting people, a redesigned details panel (opened by double clicking or from the right-click menu, saved with Save changes as one undo step) with versions that people and agents can set, copy, cut, paste and duplicate (keyboard and right-click menu), clear selection and drop-into-container highlights, dragging a connection's end to another node, containers that grow to fit what's dragged or resized inside them (and can't be resized smaller than it), comments included in select all, Figma-style comment pins (the people in the thread, and a preview with the reply count on hover), node-shaped drag previews, text you can write straight on the canvas, sticky notes on L1 and L2 (each note is shown on the level it was added on), catalog services and messages added with their connections (a service's messages and data stores, or the services that send and receive a message), Studio in production builds (`studio.enabled` with `output: 'server'`, served by `eventcatalog start`), canvases kept between restarts in a SQLite database (`studio.storage` in eventcatalog.config.js; in memory by default), canvas statuses (draft, proposed, accepted, rejected, with who changed them and why; changing an accepted canvas makes it a draft again), comment threads that can be dragged around or opened bigger, agents that talk in the chat instead of leaving comments, and L1 and L2 drawn like EventCatalog's diagrams
- Updated dependencies [95102d1]
  - @eventcatalog/visualiser@5.0.0-beta.4

## 5.0.0-beta.7

### Patch Changes

- Updated dependencies [a4f072a]
  - @eventcatalog/sdk@2.30.0-beta.1
  - @eventcatalog/linter@1.2.0-beta.2

## 5.0.0-beta.6

### Minor Changes

- eae18f0: feat(core): collaborative canvases (experimental, dev server only). People and AI agents design together on a live canvas in EventCatalog Studio (`/studio`, with an icon in the sidebar, replacing the page that linked to the hosted Studio app): drag in components and catalog resources (domains and systems as cards or containers), connect them, comment, and switch between L1, L2 and L3 like the visualiser. Agents join over the MCP server (canvas tools and an MCP App for ChatGPT and Claude) or WebMCP in the browser (turned on from "Connect agent" in browsers without WebMCP of their own), and work on the canvas like a person, with their own pointer. Canvases are kept in memory and are off when authentication is enabled.

### Patch Changes

- Updated dependencies [eae18f0]
  - @eventcatalog/visualiser@5.0.0-beta.3

## 5.0.0-beta.5

### Patch Changes

- 47cb56c: The EventCatalog trial is now 60 days instead of 90. The dev header badge, Settings > License page, terminal license status and `trialExpiry` telemetry all use the new length.

## 5.0.0-beta.4

### Patch Changes

- 3f745fb: Fix several `npm audit` findings in new catalogs: upgrade `astro-seo` to 1.x (it no longer installs `@astrojs/check`) and `hono` to a version with the `hono/jsx` XSS fix, remove `shelljs` from core, and replace `fast-glob` with `glob` in the linter.
- c0a68a5: The sidebar no longer repeats a heading's icon on every item under it. For example, events listed under Events, and the items in the Channels, Entities, Decision Records, Domains and Flows lists, now show just their names. Custom icons still show.
- Updated dependencies [3f745fb]
  - @eventcatalog/linter@1.2.0-beta.1

## 5.0.0-beta.3

### Minor Changes

- a61f027: chore(core): upgrade React and React DOM to 19, and `@asyncapi/react-component` to 3.2.1 (which now supports React 19). Custom React components in your catalog's `components/` folder now run on React 19. If any of them use APIs that React 19 removed (`defaultProps` on function components, `propTypes`, string refs, `ReactDOM.render`, `findDOMNode`), update them.

### Patch Changes

- 38b5d2d: feat(core): the architecture overview pages (`/architecture/{type}/{id}/{version}`) for domains, systems and services are replaced by their Resources pages. Old links redirect to the Resources page (or to the docs page when there is nothing to list), and the sidebar's Architecture section no longer has an Overview link.
- 47bd258: feat(core): the domain and system Resources page now matches the discover pages, with a smaller header and a full-height table that you can paginate. The pagination footer is shared with the discover tables.

  Each row on the Resources page also has a "..." menu to view the resource's docs, open it in the visualiser, view its schema (when it has one), or add it to your favorites.

- 47bd258: feat(core): services, flows, channels, events, commands and queries now have a Resources page, like domains and systems, linked from Quick Reference in the sidebar:

  - Services list the messages they send and receive, their entities, the data stores they read from or write to, and the flows they appear in (including flows that use the service in a step).
  - Flows list the services, messages, agents, data stores, data products and sub-flows their steps use.
  - Channels list the services and agents that produce messages onto them or receive messages from them, and the messages they transport.
  - Messages list what produces and consumes them, the channels they travel on, the flows they appear in, and the messages they trigger or are triggered by.

  Every Resources page also lists the decision records (ADRs) that apply to it, and has a Relationship column showing how each resource connects (for example Contains, Owns, Sends, Receives, Reads from, Writes to, Produces, Consumes, Transports, Triggers or Governed by), with Inbound and Outbound filters when a page has connections going both ways. The Type column names each row in the singular (Command, Event, Data Store).

- 5f81856: fix(core): schema pages with examples now load their interactive parts (sidebar, search, theme toggle, schema viewer and code groups). Code groups no longer log a hydration mismatch in the browser console.
- 47bd258: chore(core): rename the "Domain Resources" and "System Resources" sidebar links to "Resources"
- Updated dependencies [b5f4d00]
  - @eventcatalog/visualiser@5.0.0-beta.2

## 5.0.0-beta.2

### Patch Changes

- f55c13f: Bump `@xyflow/react` from 12.8.6 to 12.12.0.
- Updated dependencies [f55c13f]
  - @eventcatalog/visualiser@5.0.0-beta.1

## 5.0.0-beta.1

### Patch Changes

- 02154b0: fix(core): only send build telemetry for real `eventcatalog dev` and `build` runs, which always include the command and catalog id, so package scanners calling the telemetry module after a release don't count as new catalogs

## 5.0.0-beta.0

### Major Changes

- 3b46a41: Every feature is now included in EventCatalog, with no plan or license key needed. Custom documentation, resource docs, custom pages, custom styles, the schema API and `schemas.txt`, Fields Explorer lineage, schema diffs, schema and directory sources, private remote files, analytics integrations, embedding, federation, the assistant, the MCP server, authentication and governance checks all work without `EVENTCATALOG_SCALE_LICENSE_KEY`, a Starter or Scale plan, or a Backstage license key. The assistant, MCP server and authentication still need server output (`output: 'server'`) and their configuration files.

  Breaking changes:

  - The billing settings page (`/settings/billing`) and the upgrade prompts are removed.
  - The EventCatalog branding (the Discord and GitHub links in the header and the footer) is always shown. `EVENTCATALOG_SHOW_BRANDING` is no longer used.
  - `EVENTCATALOG_STARTER`, `EVENTCATALOG_SCALE` and `ENABLE_EMBED` are no longer passed to the Astro runtime, and the plan helpers (`isEventCatalogStarterEnabled`, `isEventCatalogScaleEnabled` and the features gated on them) are removed from `@utils/feature`.
  - `@eventcatalog/core` and `@eventcatalog/cli` no longer depend on `@eventcatalog/license`.
  - Custom pages are served for every catalog, so a `pages/api` directory now requires `output: 'server'`: static builds fail with a message instead of skipping the routes.
  - The header shows the `repositoryUrl` link next to the EventCatalog links when it's set, rather than in place of them.

- 3b46a41: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- f754d22: EventCatalog v5: new visualiser diagrams with levels.

  Diagrams are now laid out with ELK instead of dagre. Edges are routed at right angles around nodes, each with its own connection point so they no longer run on top of each other, and edge labels sit on their edge. Nested groups (subdomains and systems in a domain) are laid out in one pass, and relayouts in the browser load ELK on demand.

  Every diagram uses the same three levels, shown as L1, L2 and L3 in the canvas toolbar (and `?level=1|2|3` in the URL): L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Domain and system pages have a single Diagram page with all three levels.

  Breaking changes:

  - Domain and system diagrams live at `/visualiser/domains/:id/:version` and `/visualiser/systems/:id/:version`, with levels. The domain System Diagram (`/systems-context`), the system Context Diagram (`/context`) and the service Data Dependency Graph (`/data`) pages now redirect to the matching level. The old domain and system Resource Diagram pages are replaced by the Diagram page.
  - Sidebar links are renamed: "System Diagram", "Resource Diagram" and "Context Diagram" become "Diagram", "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram" and "System Context Map" becomes "System Context Diagram". The "Data Dependency Graph" link is removed.
  - `?level=` values follow the new levels (`1` overview, `2` services and data stores, `3` messages and channels).
  - Diagrams are laid out differently, so layouts saved in dev mode for old Resource Diagrams don't carry over to the new pages.
  - `@eventcatalog/visualiser`: `layoutGraph` now returns a promise, the dagre helpers (`createDagreGraph`, `layoutDagreGraph`, `getNodesAndEdgesFromDagre`, `calculatedNodes`) are removed, and edges are drawn along the route in `data.route` when there is one. A new `@eventcatalog/visualiser/layout` entry (no React) exports `layoutWithElk`, `getNodeSize`, `hideMessageNodes`, `hideNodes`, `getMessagesLabel`, `isCarrier` and `isMessageNode`.

- c404f68: Remove the Domain Integration Map page (`/visualiser/domain-integrations`), which wasn't linked from anywhere; domain diagrams (L1) show how domains integrate. Entity diagram pages and custom docs domain embeds now say "Diagram" instead of "Map", matching the sidebar.

### Minor Changes

- 3a8f7c8: `eventcatalog dev` and `eventcatalog build` show the catalog's license in the terminal. With a valid `license.jwt` in the root of the catalog (or at `EC_LICENSE`), verified offline, they show who it's licensed to and when it expires, and the dev header drops the trial badge, only showing "License · N days left" once fewer than 14 days remain. Without one, they show how many days are left of the 90-day trial. An expired or invalid `license.jwt` is reported with the trial status.

  A new Settings > License page shows the catalog's license (who it's licensed to and when it expires, or that it has expired or can't be verified) or its trial, with a link to the license FAQ.

  Build telemetry now includes whether the catalog uses a commercial license or the trial (`license`, `licenseState`) and when each expires (`licenseExpiry`, `trialExpiry`).

- 6f4efc3: Show the EventCatalog trial in the header while running `eventcatalog dev`. The badge counts down the 90-day trial from the catalog's trial start date (`tsd` in `eventcatalog.config.js`), shows "Trial ended" once it's over, and links to the license FAQ. It never appears in built or served catalogs.
- f754d22: A domain's visualiser page (`/visualiser/domains/:id/:version`) now has levels, like a system's. The domain sidebar has a single "Diagram" link in place of "System Diagram" and "Resource Diagram", and the System Diagram page (`/visualiser/domains/:id/:version/systems-context`) now redirects to level 1. Layouts saved in dev mode for a domain's old Resource Diagram don't carry over to the new page, as its graph is laid out differently (nested in the domain's boxes); save the layout again if needed. L1 shows the domain with its systems and the other domains they send messages to or receive them from. L2 expands the systems into their services and data stores, and L3 adds messages and channels. Subdomains are shown as domains inside the domain, with their own systems and services (at L1, a subdomain without systems is a single card). Other domains' subdomains are shown inside a box for their parent domain. Services not in a system are shown with what they connect to, and a domain without systems or subdomains opens at L2 with L1 greyed out. Services inside a subdomain's systems (`domains/*/subdomains/*/systems/*/services/*`) are now loaded. The visualiser lays out nested groups (systems inside a domain), adds a domain group node, and animates several systems expanding at once. Messages and channels that only other domains send through are placed outside the domain. The canvas toolbar has a section for tools specific to the resource shown; on a domain's diagram it has "Highlight cross-domain communication", which picks out the edges to and from other domains on the level shown (it doesn't change the level). A domain's `<NodeGraph />` on its docs page now shows its Diagram (opening at level 1), rather than an empty graph when its services are in systems. Empty domains are drawn at a proper size, domains with `visualiser: false` get no Diagram page, a service a domain lists itself is shown in it even when another domain's system has it, messages are placed with the service publishing them, and a subdomain's own page labels it as a subdomain.
- 5bc87e1: Group a flow's steps by domain, system or team, or by domain with its systems nested inside. A "Group by" menu (top right, or press G) shows how many groups each option makes and whether to draw them as boxes around their steps or as full-width lanes. Groups come from the catalog (each step's domain, system and owning team), so flows need no changes; messages and custom steps sit with the step before them, and actors and external systems get a group of their own. The choice is kept in the URL (`?group=system&groupStyle=boxes`), and `<Flow lanes="team" />` / `<NodeGraph lanes="domain" />` start a flow grouped. Flows no longer show the L1/L2/L3 levels. The step-by-step walkthrough is smaller and starts at the first step: it numbers the steps walked so far, rings the current step, offers a dropdown at branches, expands long summaries, and carries on from the same step when the flow is regrouped. Saving a layout is hidden while a flow is grouped, and the Mermaid export leaves the groups out. Handle animations now run on the compositor and flow pages send less data to the browser, so large flows pan and animate more smoothly.
- 62d08d4: Flow steps can reference channels (`channel: { id, version }`), drawn as channel nodes with a link to their docs. A step's `title` is now optional and defaults to the name of what it references (or the actor, external system or custom node's name, or the step's id); a custom node's `title` defaults to the step's title. Mistakes in flows no longer fail silently: unknown step properties fail the build (custom ones must start with `x-`), steps that use two node types or both `next_step` and `next_steps` fail with a message naming the step and what to change, and a `next_step` to a step that doesn't exist, or a reference to a resource that isn't in the catalog, logs a warning naming the flow and step. The step `type` field is still accepted but ignored. The linter checks the same rules, adds `refs/flow-step-exists` for next steps that aren't in the flow, and checks channel references in flow steps. The SDK adds `FlowBuilder.addChannelStep`, `channel` on `FlowStep`, an optional `title`, and accepts system and channel references when parsing an index.
- f754d22: Add a floating canvas toolbar to the visualiser with levels of detail, simulate messages, minimap and fit to view. The levels are the same on every diagram: L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Levels a diagram doesn't have are greyed out (e.g. L1 on a service's diagram). The level is kept in the URL (`?level=2` / `?level=3`) so shared links open at the same level. Adds a "Hide messages" option to the canvas menu, makes the toolbar follow the catalog theme colour, and removes the "Open in EventCatalog Studio" menu item. Clicking a legend entry now hides (or shows again) those nodes rather than highlighting them, re-laying out the graph with an animation and fading the entry while hidden; hidden messages and channels keep the nodes either side connected. Nodes leaving the graph when switching levels now fade out. The level is remembered for each kind of diagram (e.g. services and flows separately), legend entries hidden stay hidden when switching levels, and diagrams levels don't apply to (e.g. entity maps) don't show them.
- 2d6e53b: Improve the MCP server. Every tool now has a title and is marked read-only, so MCP clients can auto-approve them, and the server gives clients instructions on how to navigate the catalog. Versions are optional on every tool and default to the latest version (on a domain or system MCP server, the latest version in that domain or system). `getResource` now returns the resource's frontmatter and markdown (`{ id, version, collection, data, body }`) rather than the internal content entry, and `getMessagesProducedOrConsumedByResource` returns the messages a resource sends and receives, resolved to their catalog entries. Hidden resources are no longer listed. The data product tools are now on the MCP server, and the new `showResource` tool (with `view: "architecture"`) returns a resource's architecture diagram, built the same way as its Diagram page (domains and systems with their levels, and `detail: "overview"` for level 1). In MCP clients that support MCP Apps (e.g. Claude, ChatGPT, VS Code) the diagram is shown as the interactive visualiser: switch levels, search, open other resources' diagrams, and click a node to ask the conversation a question about it. Other clients get the diagram as Mermaid. The MCP server now also accepts URLs with a trailing slash (`/docs/mcp/`), and the MCP SDK is updated to 1.30.

  The `.mermaid` version of a domain's or system's Diagram page (`/visualiser/domains/:id/:version.mermaid`) no longer fails in dev and server mode, and diagrams of domains made of systems are no longer empty. Mermaid diagrams now show systems and domains as subgraphs, and label systems, other domains, actors and custom flow steps by name.

- d398d71: The MCP server's `showResource` tool (with `view: "schema"`) shows the user the schema of a message (or other resource with a schema) with the same viewer as the Schema Explorer: in MCP clients that support MCP Apps (e.g. Claude, ChatGPT, VS Code), a Schema tab with the highlighted source and a Properties tab for JSON Schema, Avro and Protobuf, which the user can search and expand. Messages with several schemas can switch between them. Other clients get the schema code. The server's instructions now point models at `showResource`, rather than `getSchemaForResource`, when the user wants to see a schema.
- f754d22: A system's visualiser page (`/visualiser/systems/:id/:version`) now has levels. L1 shows the system context diagram. L2 keeps the context but expands the system into its services and how they connect, with its relationships and actors connected to the expanded system. L3 adds messages and channels. Switching levels animates, and `?level=1|2|3` opens a level directly (the page opens at level 1 otherwise, as it does for domains). Layouts saved in dev mode for the system context carry over to level 1, but those saved for a system's old Resource Diagram don't carry over to levels 2 and 3, as they're laid out differently (inside the system's box). The separate System Context page now redirects to level 1, and the system sidebar has a single "Diagram" link in place of "Context Diagram" and "Resource Diagram". The system being viewed is marked "Viewing" on the context diagram, context layouts leave room for edge labels, and the visualiser `NodeGraph` accepts an `overviewGraph` to show as level 1.

### Patch Changes

- 64b1dff: fix(core): when `eventcatalog.chat.js` fails to load, the assistant explains how to fix it instead of showing a raw JSON error. In `eventcatalog dev` it shows why the file didn't load (e.g. a missing package) and the steps to fix it; elsewhere it points readers to the catalog owner.
- d8fc9b2: feat(core): check for a commercial license first, then fall back to Scale and Starter license keys

  A commercial license now warns 30 days before it expires (up from 14): a yellow box in the terminal, a "License · N days left" badge in the dev header, and a callout on Settings > License. An expired license gets its own "EventCatalog License Expired" box in `eventcatalog dev` and `eventcatalog build`, a "License expired" badge in the dev header, and a red callout on the license page. Both link to eventcatalog.cloud to renew (a "Renew license" button on Settings > License), and the dev header badge opens Settings > License.

- e94c83f: Make the purple accent easier to read in dark mode with the default theme (for example schema property types and the trial badge). Dark mode now uses a lighter purple, like the other built-in themes do.
- f754d22: Fix duplicate overlapping edges between a service and a data store it both reads from and writes to on system visualiser pages.
- 36233b0: feat(core): show MCP architecture diagrams and schemas in one viewer that opens full screen

  `showResource` shows architecture diagrams and schemas in one MCP App view. Its results carry an `openai/widgetSessionId`, so ChatGPT keeps one viewer open and switches it to each diagram or schema instead of showing another. The view asks hosts to open it full screen (`openai/ui` `preferredDisplayMode`) and declares the display modes it supports.

- f754d22: Remove the service "Data Dependency Graph" (`/visualiser/services/:id/:version/data`). Level 2 of the service's Diagram shows the same data stores (and the services it talks to), so the page now redirects there and the sidebar link is gone.
- f8ce803: feat(core): list each domain's MCP server on Settings > MCP, next to the Catalog MCP Server, with full URLs to copy
- f754d22: Sidebar links to visualiser diagrams now say "Diagram" rather than "Map", matching system and domain pages: "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram", and "System Context Map" becomes "System Context Diagram".
- Updated dependencies [3b46a41]
- Updated dependencies [f754d22]
- Updated dependencies [f754d22]
- Updated dependencies [5bc87e1]
- Updated dependencies [62d08d4]
- Updated dependencies [f754d22]
- Updated dependencies [4561180]
- Updated dependencies [f754d22]
- Updated dependencies [2d6e53b]
  - @eventcatalog/sdk@2.30.0-beta.0
  - @eventcatalog/linter@1.2.0-beta.0
  - @eventcatalog/visualiser@5.0.0-beta.0

## 4.12.3

### Patch Changes

- f2fd5b7: Render flow steps that reference a catalog system as System nodes, including their docs link, instead of generic Step boxes.
- Updated dependencies [f2fd5b7]
  - @eventcatalog/visualiser@4.1.5
  - @eventcatalog/sdk@2.29.2
  - @eventcatalog/linter@1.1.21

## 4.12.2

### Patch Changes

- 8d68495: Speed up RSS feed builds by reading the latest commit for every file from one `git log` walk instead of starting a process per file.

## 4.12.1

### Patch Changes

- 92829ed: fix(core): remove the auth-astro dependency so npm no longer installs a vulnerable @auth/core (<=0.41.2) in catalog projects
- 92829ed: fix(core): the header profile menu now opens on click so signed-in users can sign out, with a refreshed avatar and account menu

## 4.12.0

### Minor Changes

- 2c2cea7: Read catalog content and customizations directly from the project without creating a `.eventcatalog-core` directory. After stopping older EventCatalog processes, the unused `.eventcatalog-core/` directory is safe to delete.

  Keep `.astro/` in `.gitignore` and `.dockerignore`. `dev --force-recreate` now resets the entire `.astro/` directory, including content caches, types and runtime metadata.

  Custom components share Core's React and React DOM instances, including when the project has its own React installation.

  Preserve API catalog discovery under `/.well-known`, configuration loading for CommonJS projects, and Windows prerender dependency imports and client script paths.

### Patch Changes

- 5d91d02: feat(core): add `tsd` (trial start date) to `eventcatalog.config.js` on new catalogs and on dev/build for existing catalogs, and include it in create, dev and build analytics events
- eea6cb8: Use hot reload for custom homepage edits instead of restarting Astro on every save, avoiding disconnected module transport errors during rapid edits.
- 4623aeb: Fix browser errors in installed catalogs during development (e.g. `style-to-js does not provide an export named 'default'`) by prebundling every dependency Core's browser components import, and fix hydration mismatches in the AI assistant panel and JSON schema viewer.
- 5ae63b4: Fix visualiser and AI assistant loading in installed catalogs during development by prebundling their browser dependencies.
- 6a7441b: Fix static builds crashing on system changelog pages when changelogs are enabled.
- 6b668af: fix(core): custom pages using `@catalog/layouts/Layout.astro` now get the same page padding and theme text color as built-in pages, so content is readable in dark mode. Pass `fullWidth` to the layout to render content edge-to-edge.
- eea6cb8: fix(core): silence harmless "use astro:head-inject" module level directive warnings during builds
- ef7f3f5: chore(core): upgrade the EventCatalog Assistant to Vercel AI SDK v7
- 98f3000: fix(core): let `dev` and `build` tell you when an unused `.eventcatalog-core/` directory from an older version can be deleted
- 979ecd7: fix(core): reduce padding around documentation pages so content has more room on laptops and desktops

## 4.12.0-beta.9

### Patch Changes

- 6a7441b: Fix static builds crashing on system changelog pages when changelogs are enabled.

## 4.12.0-beta.8

### Patch Changes

- 5d91d02: feat(core): add `tsd` (trial start date) to `eventcatalog.config.js` on new catalogs and on dev/build for existing catalogs, and include it in create, dev and build analytics events

## 4.12.0-beta.7

### Patch Changes

- 6b668af: fix(core): custom pages using `@catalog/layouts/Layout.astro` now get the same page padding and theme text color as built-in pages, so content is readable in dark mode. Pass `fullWidth` to the layout to render content edge-to-edge.

## 4.12.0-beta.6

### Patch Changes

- 98f3000: fix(core): let `dev` and `build` tell you when an unused `.eventcatalog-core/` directory from an older version can be deleted

## 4.12.0-beta.5

### Patch Changes

- ef7f3f5: chore(core): upgrade the EventCatalog Assistant to Vercel AI SDK v7

## 4.12.0-beta.4

### Patch Changes

- 4623aeb: Fix browser errors in installed catalogs during development (e.g. `style-to-js does not provide an export named 'default'`) by prebundling every dependency Core's browser components import, and fix hydration mismatches in the AI assistant panel and JSON schema viewer.

## 4.12.0-beta.3

### Patch Changes

- 5ae63b4: Fix visualiser and AI assistant loading in installed catalogs during development by prebundling their browser dependencies.

## 4.12.0-beta.2

### Patch Changes

- eea6cb8: Use hot reload for custom homepage edits instead of restarting Astro on every save, avoiding disconnected module transport errors during rapid edits.
- eea6cb8: fix(core): silence harmless "use astro:head-inject" module level directive warnings during builds

## 4.12.0-beta.1

### Patch Changes

- 979ecd7: fix(core): reduce padding around documentation pages so content has more room on laptops and desktops

## 4.12.0-beta.0

### Minor Changes

- Read catalog content and customizations directly from the project without creating a `.eventcatalog-core` directory. After stopping older EventCatalog processes, the unused `.eventcatalog-core/` directory is safe to delete.

  Keep `.astro/` in `.gitignore` and `.dockerignore`. `dev --force-recreate` now resets the entire `.astro/` directory, including content caches, types and runtime metadata.

  Custom components share Core's React and React DOM instances, including when the project has its own React installation.

## 4.11.2

### Patch Changes

- c2abff9: Reissue the 4.11.1 fixes in a new patch release after the previous npm publication stalled during verification.

## 4.11.1

### Patch Changes

- fe845e7: Exclude colocated test and spec files from the published package and from `.eventcatalog-core`, and remove copies left behind by older installs, so Vite does not scan `vitest` imports during `dev`.
- 92a8d1e: Only show the EventCatalog update banner when a newer published version exists. Compare the running `@eventcatalog/core` version, not the catalog dependency range, so a range like `^4.10.0` still reports a real update. A stale check no longer suggests downgrading (for example 4.11.0 → 4.10.10).
- 9f09296: Prevent static builds from crashing when a message NodeGraph references a producer or consumer channel that is missing from the catalog. Unresolved channel refs now skip chain lookup and fall back to the existing direct-connect path.
- d18c6ca: Quiet Astro's empty content-collection warnings for unused EventCatalog collections during build and dev, while still showing real content errors.

## 4.11.0

### Minor Changes

- fcb955a: Add a richer schema explorer with examples, usage, flows, version comparison, metadata, and improved MDX layouts. Preserve MDX example indexes as SDK resource sidecars without treating them as resource definitions.

### Patch Changes

- Updated dependencies [fcb955a]
  - @eventcatalog/sdk@2.29.1
  - @eventcatalog/linter@1.1.20

## 4.10.15

### Patch Changes

- 42aa409: Fix JSON Schema `oneOf` and `anyOf` options whose properties are declared on the parent schema.
- 51d5514: chore(core): upgrade astro to 7.3.3 and related @astrojs packages

## 4.10.14

### Patch Changes

- 089076b: Render Protovalidate and custom field annotations in the Protobuf schema viewer, and add property hover feedback across schema formats.

## 4.10.13

### Patch Changes

- 8ec3e6c: Show the Assistant by default with bring-your-own-model setup guidance and an option to hide it. Refresh the Ask and search UI, add the keyboard shortcut, and prevent focus from entering the closed assistant sidebar.

## 4.10.12

### Patch Changes

- 55c993d: Add build-time link validation for static catalogs and fix broken resource reference links

  - New `linkValidation` config option checks internal links and anchors in generated HTML after static builds (warns by default, can be set to `error` or `ignore`, supports `ignore` globs)
  - `<ResourceRef>` now links teams, users, and custom pages without a version segment, resolves owners to the correct users or teams page, and resolves messages to the collection they actually live in
  - Catalog discovery, schema loading, design discovery, and the linter scanner now exclude `node_modules` so dependency example catalogs are never loaded as catalog resources
  - Default template containers now declare owners

- Updated dependencies [55c993d]
  - @eventcatalog/linter@1.1.19

## 4.10.11

### Patch Changes

- 79d6dcd: Fix DomainGrid command and query links in domain/system architecture views. SSR (and system pages) now hydrate service sends/receives so links use `/docs/commands|queries|events/...` and the resource name, instead of defaulting missing collections to events.

## 4.10.10

### Patch Changes

- 50888dc: Load schema explorer content, examples, producers, and consumers on demand instead of embedding every version and relationship in the page. Preserve the producer label in the list and full relationships in the selected schema. Fetch comparison versions when needed, with loading states, retries, and cached requests.

## 4.10.9

### Patch Changes

- 65d02d1: Stop prerendering Field Usage pages for messages with no field-level lineage. The sidebar already hid those links; static builds still emitted a full HTML page per event/command/query. On a synthetic catalog of 8 domains / 64 services / 640 events this removed 640 pages and cut total HTML from 199.45 MB to 163.58 MB (−18%, −35.9 MB). Also compact NodeGraph island props so docs/visualiser pages no longer embed markdown bodies or hydrated producer/consumer trees.
- d2a6402: Use dagre's tight-tree ranker for large node graphs so domain and architecture maps layout in hundreds of milliseconds instead of several seconds.
- Updated dependencies [d2a6402]
  - @eventcatalog/visualiser@4.1.4

## 4.10.8

### Patch Changes

- Updated dependencies [b0b0b11]
  - @eventcatalog/sdk@2.29.0
  - @eventcatalog/linter@1.1.18

## 4.10.7

### Patch Changes

- 48b79c2: fix(embed): hide catalog chrome and fill the viewport when embedding pages
  - Hide the vertical nav, header and resource sidebar on any page rendered with `?embed=true`
  - Give the visualiser, architecture graph, system context map, schema explorer, schema detail and discover pages a full-height embedded viewport (CSS driven, replacing the old post-load inline height scripts)
  - Support `?theme=light` / `?theme=dark` alongside `embed=true` so an embed can pick its own theme without overwriting the user's saved catalog preference

## 4.10.6

### Patch Changes

- 076c612: feat(core): redesigned mermaid and PlantUML diagram controls. Diagrams now have hover-revealed pan/zoom/reset controls with smooth transitions, a fullscreen modal viewer (drag, scroll and pinch to zoom, keyboard shortcuts) and `placement` / `actions` options for code blocks and `<MermaidFileLoader />`

## 4.10.5

### Patch Changes

- b2dc248: chore(core): add content hash, plan, ci and command fields to build telemetry

## 4.10.4

### Patch Changes

- 7192a9b: Fix mermaid `iconPacks` so extra Iconify collections (e.g. openmoji, mdi) load from their own packs instead of always using logos.
- 1592c57: fix(auth): pin issuer on the GitHub auth provider so RFC 9207 `iss` validation no longer fails with `unexpected "iss" (issuer) response parameter value` when an older @auth/core copy is hoisted in user projects

## 4.10.3

### Patch Changes

- 0acf0d8: fix(core): embedded `<ArchitectureGraph/>` not rendering in static builds and 404s on domain System Diagram visualiser pages
  - The MDX `<ArchitectureGraph/>` placeholder and its island are now paired by document order instead of a render-time occurrence counter — Astro can invoke MDX component functions more than once per tag, which drifted the counter and left the island unable to find its portal div (the graph silently rendered nothing).
  - `/visualiser/domains/:id/:version/systems-context` pages were never generated because the guard looked systems up by their hydrated entry id — it now reads the hydrated system entries directly, matching the sidebar's guard.

## 4.10.2

### Patch Changes

- f2f2c6b: fix type errors in sidebar builders and dictionary term edit URL resolution, and run type checks in CI

## 4.10.1

### Patch Changes

- ab6aa90: feat(core): fade in the architecture graph on mount instead of popping in after hydration
- 75cd12d: feat(core): new `<ArchitectureGraph/>` MDX component to embed the D3 architecture graph in resource and custom documentation pages, focused on the page's resource

## 4.10.0

### Minor Changes

- af02bfc: feat(core): customize any resource's sidebar with a `sidebar.json` file

  Drop a `sidebar.json` next to any resource's `index.mdx` (domains, systems, services, agents, messages, flows, containers, entities, data products and ADRs) to fully define that resource's sidebar. Compose predefined `$sections` (kept live as your catalog changes) with your own groups of resource references (`[[service|order-service]]`), documentation (`[[doc|guides/onboarding]]`), specifications (`[[spec|openapi.yml]]`), schemas (`[[schema|order-placed]]`) and links (with `{id}`/`{version}`/`{collection}` placeholders). Groups nest, accept an explicit `collapsed` initial state, and versioned resources inherit the resource folder's sidebar. Unresolvable tokens and doc/spec/schema references fail the build with an error naming the file and the valid options.

  The sidebar also renders as a consistent docs-style tree: every group is collapsible with carets on the right, nested groups indent under a guide line, item counts are removed, the selected item stays in view after navigation, and scroll position is remembered.

## 4.9.0

### Minor Changes

- 679c0d8: fix(core): silence Astro 7.2.8 content reference errors for message schemas, fix dark-theme syntax colours on first load of light-mode schema pages, and stop TanStack Table warnings on the directory pages

### Patch Changes

- Updated dependencies [68881a4]
  - @eventcatalog/linter@1.1.17

## 4.8.4

### Patch Changes

- 5e77f94: fix(core): stop treating entities owned by a domain as external in the entity map

## 4.8.3

### Patch Changes

- adb80fd: Fix LikeC4 diagrams in Vite dev by resolving `likec4:plugin/` virtual modules without a `\0` prefix.

## 4.8.2

### Patch Changes

- 93aedc2: Add `editUrl` support for ubiquitous language terms so dictionary pages can show "Edit this page" like other resources.
- Updated dependencies [93aedc2]
  - @eventcatalog/sdk@2.28.1
  - @eventcatalog/linter@1.1.16

## 4.8.1

### Patch Changes

- 917b12e: chore(deps): bump astro and @astrojs packages to latest patch releases

## 4.8.0

### Minor Changes

- 2d47c4a: Support V-prefixed integer resource versions such as `V1`, `V2`, and `V10` across version comparison, lookup, federation, and snapshots. Prerelease versions now follow strict semver rules instead of being coerced to their stable version.

### Patch Changes

- Updated dependencies [2d47c4a]
  - @eventcatalog/sdk@2.28.0
  - @eventcatalog/linter@1.1.15

## 4.7.12

### Patch Changes

- 1deed7d: Show version-specific producers and consumers in the sidebar for historical messages.
- 4cab4e0: Remove unused NestedSideBar SearchBar leftover code. Catalog search is unchanged: the header SearchModal and Discover grid filter are still in place.

## 4.7.11

### Patch Changes

- 19439c8: Fix service and agent visualiser context menus linking container nodes to /entities/… instead of /containers/….

## 4.7.10

### Patch Changes

- 6917590: Fix legacy generated documentation pills being unreadable in dark mode.
- 3167265: fix(core): dev command crashing on Windows with regex_error(error_escape)

  The file watcher interpolated raw Windows backslash paths into its ignore
  glob, which @parcel/watcher compiles with std::regex. Depending on the
  characters in the project path (e.g. a folder starting with `x` produced an
  invalid `\x` escape), this crashed `npm run dev` on startup. Paths are now
  normalized to forward slashes before building the glob.

## 4.7.9

### Patch Changes

- c186d1e: Fix indexed search so ubiquitous language terms are searchable.

## 4.7.8

### Patch Changes

- 74f6e23: Require the built-in Federation workflow to use the offline EventCatalog Enterprise entitlement instead of the Scale entitlement.

## 4.7.7

### Patch Changes

- 2669f4b: Fix LikeC4 virtual module imports by resolving LikeC4 package subpaths from the catalog workspace.

## 4.7.6

### Patch Changes

- b9321e6: Clarify that the built-in Federation workflow uses the EventCatalog Commercial License, ship the mixed-license terms with the core package, and enforce the existing Scale entitlement for every configured federation run.

## 4.7.5

### Patch Changes

- fc71bc8: Add ESLint-style `--verbose` federation diagnostics for asset collisions and missing-resource references, with structured attributes, gray rule IDs, and consolidated problem counts.

  Remove the incomplete federation reference mode so all configured sources are consistently hydrated.

- ac6aa66: Federation now restores the previous output when a run fails part way through. The federated resources directory, managed public assets, and `eventcatalog.lock` are snapshotted before the update and rolled back if hydration, public asset composition, or lock writing throws, so a failed federate no longer leaves the catalog in a half-written state.
- 55a9c8e: Clarify the federation lock file log message to reflect that it records resolved source state, not just pinned commits
- b68efb2: Federation diagnostics are now configurable per rule. Set `federation.rules` in `eventcatalog.config.js` to `off`, `warn`, or `error` for any `federation/*` rule, and add a new `federation/unresolved-version` warning when a resource references a version that does not exist. Remote references are resolved against resources owned by the central catalog before diagnostics are applied, and warning counts remain visible when errors coexist.
- Updated dependencies [fc71bc8]
  - @eventcatalog/sdk@2.27.4
  - @eventcatalog/linter@1.1.14

## 4.7.4

### Patch Changes

- 653219a: Make federated custom components available through `@catalog/components`, with local catalog components taking precedence.
- 653219a: Support local filesystem catalogs as federation sources using the `file:` protocol.

  Ignore generated `dist` and `.eventcatalog-core` resources when indexing catalogs.

- Updated dependencies [653219a]
  - @eventcatalog/sdk@2.27.3
  - @eventcatalog/linter@1.1.13

## 4.7.3

### Patch Changes

- 74bd3ce: Make federated custom components available through `@catalog/components`, with local catalog components taking precedence.

## 4.7.2

### Patch Changes

- Updated dependencies [39cb616]
  - @eventcatalog/linter@1.1.12

## 4.7.1

### Patch Changes

- 0546a63: fix(core): show AsyncAPI parser errors instead of a blank page when a specification fails to parse

## 4.7.0

### Minor Changes

- cd55298: feat(core): render node graphs for channels

  Channel nodes offer a "Focus node" link to `/visualiser/channels/{id}/{version}`, but that
  route was never generated, so the link 404'd. For the same reason `<NodeGraph />` on a channel
  documentation page rendered empty.

  Channels are now registered as a graph root in both places, and have their own graph showing the
  producers and messages that publish into the channel, the services and agents that consume from
  it, and any channels it routes to or is routed from. Channel documentation sidebars now also
  include an **Architecture → Map** link to the channel graph when the visualiser is enabled, and
  every channel in a routed chain exposes the standard resource context menu. Navigating between a
  channel's map and documentation now also keeps the channel sidebar selected.
  The focused channel is highlighted with the same persistent viewing border as other resource nodes.
  Channel maps resolve complete routing chains, so messages enter through their producer channel,
  pass through intermediate channels, and reach consumers through their configured channel without
  incorrect direct edges to the focused channel.

### Patch Changes

- Updated dependencies [cd55298]
  - @eventcatalog/visualiser@4.1.3

## 4.6.3

### Patch Changes

- f59c821: Add the `eventcatalog federate` CLI command. Reads `federation.sources` from the catalog config, fetches and indexes each configured GitHub source, resolves the combined graph, then hydrates federated content and public assets into the local catalog. Includes a content-addressed cache (`--no-cache` to bypass), pinned source commits in a lockfile, and ownership conflict reporting.
- Updated dependencies [f59c821]
  - @eventcatalog/sdk@2.27.2
  - @eventcatalog/linter@1.1.11

## 4.6.2

### Patch Changes

- 3395e8c: fix: bump vulnerable dependencies flagged by npm audit (hono, mermaid, react-syntax-highlighter, uuid)
- Updated dependencies [3395e8c]
  - @eventcatalog/visualiser@4.1.2

## 4.6.1

### Patch Changes

- 20f51e0: Resources pages now list every resource directly attached to a domain (subdomains, systems, agents and data products alongside services, flows, entities and messages), and the sidebar Resources link appears whenever any of those exist. Service sidebar links are versioned again, and sidebar icons render at a consistent size.
- 9a1bf7a: Keep the Browse section expanded while continuing to auto-collapse other large sidebar groups.
- 91e8fc2: chore(core): bump astro and @astrojs dependencies to their latest patch/minor releases
- b6569aa: fix(core): update js-yaml to patch denial-of-service vulnerabilities

## 4.6.0

### Minor Changes

- 3ee5549: feat(core): load catalog content from federated source directories

  Astro content collections now also scan `federated/*/` so resources pulled in from
  federated catalog sources (services, domains, subdomains, resource docs and doc
  categories, ubiquitous language, users and teams) are picked up alongside the
  local catalog.

### Patch Changes

- Updated dependencies [439161f]
  - @eventcatalog/sdk@2.27.1
  - @eventcatalog/linter@1.1.10

## 4.5.2

### Patch Changes

- Updated dependencies [d01cfe6]
  - @eventcatalog/sdk@2.27.0
  - @eventcatalog/linter@1.1.9

## 4.5.1

### Patch Changes

- d8f460d: fix(core): type wire links as tuples for astro check

## 4.5.0

### Minor Changes

- ba27fe3: feat(core): add opt-in architecture graph — a catalog-wide force-directed graph at /visualiser/graph, enabled via `visualiser.architectureGraph.enabled`

## 4.4.1

### Patch Changes

- 87862ef: updated auth/core version

## 4.4.0

### Minor Changes

- 9ab9991: feat(core): astro-compress is now an optional peer dependency, install it in your catalog to use `compress: true`. Top level sidebar groups now stay expanded.

## 4.3.4

### Patch Changes

- b1f3308: Improve sidebar navigation group collapsing, persistence, and layout scrolling

## 4.3.3

### Patch Changes

- 04e5d19: Add stable, versionless URLs for the latest service's specifications, changelog, and attached documentation.

## 4.3.2

### Patch Changes

- 5dd9f5d: Add recursive embedded entity properties and opt-in whole-entity relationship targets, render embedded properties in entity documentation and visualiser nodes, and keep generated entity maps more compact.
- Updated dependencies [5dd9f5d]
  - @eventcatalog/sdk@2.26.3
  - @eventcatalog/linter@1.1.8
  - @eventcatalog/visualiser@4.1.1

## 4.3.1

### Patch Changes

- ee68c2a: fix(sidebar): use stable collapse keys for ADR status groups so collapse state persists correctly

## 4.3.0

### Minor Changes

- c73c813: Add scoped MCP servers for domains and systems, with an `mcp.enabled` configuration option to disable the built-in server.

## 4.2.6

### Patch Changes

- Updated dependencies [c4c5418]
  - @eventcatalog/sdk@2.26.2
  - @eventcatalog/linter@1.1.7

## 4.2.5

### Patch Changes

- eef46fc: Add a navigation loading indicator so users get feedback during slower (e.g. SSR) page transitions instead of the page appearing unresponsive.

## 4.2.4

### Patch Changes

- 2e7cff2: chore(deps): bump astro to 7.1.1 and update @astrojs integration packages

## 4.2.3

### Patch Changes

- aafd17a: Add support for custom extension properties (`x-*`) on resources, with new `<CustomProperties>` and `<CustomProperty>` MDX components to display them.
- Updated dependencies [aafd17a]
  - @eventcatalog/sdk@2.26.1
  - @eventcatalog/linter@1.1.6

## 4.2.2

### Patch Changes

- 8850fcf: Suppress the Astro `getStaticPaths() ignored in dynamic page` router warning during builds and extract the Astro output filters into a dedicated, tested module

## 4.2.1

### Patch Changes

- 3d39871: Fix changelog file diff resolution for versioned resources in SSR deployments.
- ac932a9: Suppress Astro's empty optional collection messages when previewing or starting EventCatalog while preserving other warnings.
- 5f3ce55: Fix the raw Markdown resource endpoints resolving catalog files from the server working directory in SSR deployments.

## 4.2.0

### Minor Changes

- 6bd170f: Allow services, domains, and agents to document messages triggered by any received message and show both sides of those relationships in message sidebars and node graphs. Messages with documented trigger relationships include a dedicated Trigger paths page with one visual row per path and its optional scenarios; messages without paths do not generate the page. The SDK supports trigger pointers and includes domains when resolving message producers and consumers. Message, service, and data store visualizers now keep the currently viewed resource visibly marked as the graph's focus, and resource context menus can focus another node in its own map. Edge labels now render above graph edges so intersecting paths do not obscure their text.

### Patch Changes

- Updated dependencies [6bd170f]
  - @eventcatalog/sdk@2.26.0
  - @eventcatalog/visualiser@4.1.0
  - @eventcatalog/linter@1.1.5

## 4.1.5

### Patch Changes

- afc9ebf: fix(core): serve proper favicons instead of the logo image

## 4.1.4

### Patch Changes

- 3a64d3a: fix(core): toolkit pages no longer inherit the default app content wrapper, so they can control their own layout and padding

## 4.1.3

### Patch Changes

- a4caa45: Count custom pages and custom API routes in build analytics resource inventory

## 4.1.2

### Patch Changes

- c4df67f: fix(core): builds failing with `TypeError: Missing parameter: id` when `trailingSlash: true` is set

  Astro 7.0.4 (withastro/astro PR #17224) changed route patterns for dynamic file
  endpoints (e.g. `/docs/teams/[id].md`) to never accept a trailing slash, but the
  prerender path generator still appends one when `trailingSlash: 'always'` is
  configured. The generated path (`/docs/teams/customer-platform.md/`) no longer
  matches the route pattern, so static builds crash. A Vite plugin now patches
  Astro's param extraction to retry with the trailing slash flipped when no route
  pattern matches — a no-op on unaffected Astro versions and once the regression
  is fixed upstream.

## 4.1.1

### Patch Changes

- c769012: feat(create-eventcatalog): optionally install EventCatalog Skills when scaffolding a new project, and surface the skills repo in the CLI banner

## 4.1.0

### Minor Changes

- 80b0ddc: Custom pages: `.astro` and API route files in your catalog's `pages/` directory are now served as routes under a configurable prefix (`pages.prefix`, defaults to `custom`). Requires the Scale plan.

## 4.0.7

### Patch Changes

- a68d3a2: Fix the AI assistant API URL when EventCatalog is deployed with a custom base path (#1345).
- 9c6ead6: Schema Explorer version comparison now lets you pick any two versions to diff using From/To selectors instead of only showing consecutive-version diffs
- 37bb4c9: Resolve JSON Schema `$ref` pointers (local and remote) when rendering remote JSON schemas, so referenced definitions are inlined instead of shown as unresolved `$ref` values.
- Updated dependencies [0983132]
- Updated dependencies [f963964]
  - @eventcatalog/linter@1.1.4
  - @eventcatalog/visualiser@4.0.1

## 4.0.6

### Patch Changes

- 7ca87f7: Fix SchemaViewer portal targeting when multiple schemas share the same id on a page, so each schema renders into its correct container.

## 4.0.5

### Patch Changes

- d6da676: Add a domain type filter (root domains / subdomains) to the Discover table and show subdomains nested under their parent domain in the name column.

## 4.0.4

### Patch Changes

- cb103f0: Persist Discover table filters in the URL so searches, filters, and toggles survive page reloads and can be shared via link

## 4.0.3

### Patch Changes

- eec436c: Add custom documentation tools (getCustomDocs, searchCustomDocs, getCustomDoc) to AI Chat and MCP Server, with section-level full-text search powered by MiniSearch

## 4.0.2

### Patch Changes

- a74a736: Restrict EntityMap MDX component collection prop to domains or services

## 4.0.1

### Patch Changes

- Updated dependencies [44f4bcf]
  - @eventcatalog/linter@1.1.3

## 4.0.0

### Major Changes

- 728ca67: Add support for a new `systems` collection. Systems are a versioned resource that can be defined in any folder (including inside domains), rendered as documentation pages, and listed in the sidebar with their own icon and color. Systems can group services, flows, entities, data stores (containers), and diagrams, have their own architecture overview page (`/architecture/systems/[id]`) listing their entities, services, external integrations, data stores, and flows, be visualised as an architecture map, be browsed and filtered on a dedicated discover page (`/discover/systems`), and be targeted by architecture decision records (`appliesTo: [{ type: 'system' }]`). Domains can reference one or more systems, which are listed in the domain sidebar, rendered as expandable sections on the domain's architecture page (listing the system's services, like subdomains, with external services shown under "External Integrations"), and merged into the domain's architecture map (each referenced system's services are grouped within the domain graph). Teams and users can own systems, which are surfaced on their profile pages.

  Systems can also declare `relationships` to other systems (each with an optional `version` and `label`), which power a new **Context Diagram** visualiser (`/visualiser/systems/[id]/[version]/context`, linked from the system sidebar under Architecture). Starting from a system, the diagram walks its relationships outward to build the reachable neighbourhood of systems, rendering each as a node (showing its service, entity, and data store counts) connected by labelled edges. Clicking a system node opens that system's architecture map.

  Systems support a `scope` of `internal` (default) or `external`. External systems represent third-party/SaaS systems you integrate with (e.g. "Resend", "Stripe") and are shaded and badged as "External System" in the Context Diagram.

  Systems can also declare `actors` — people or roles that interact with the system (e.g. a Customer or Support Agent). Each actor has an `id` (used to de-duplicate the same actor across systems), an optional `name`/`label`, and a `direction` (`inbound` = actor → system, e.g. "logs into"; `outbound` = system → actor, e.g. "sends notifications to"). Actors are rendered as nodes on the Context Diagram connected to their system by a labelled, directional edge.

### Minor Changes

- cc936ab: Add configurable navigation groups for the vertical sidebar. You can now define custom navigation groups and items via `navigation.groups` in your `eventcatalog.config.ts`, including custom labels, Lucide icons, hrefs, external links, active-state matching, and top/bottom positioning. This replaces the previous `sidebar` visibility config.
- f02e737: Add a dedicated "Top level diagrams" navigation group that surfaces the System Context Map below top-level domains in the sidebar.
- e1c3984: Upgrade to Astro 7 and migrate markdown/MDX config to the new unified processor API

### Patch Changes

- 6f1790b: Replace the resource-specific Browse sidebar links with a single Discover link and add a Kind filter to discover pages for switching between available resource collections.
- bea8571: Rebuild the create-eventcatalog default template with a new e-commerce catalog (domains, systems, services, messages) and fix the collapsed vertical nav brand link alignment.
- 15aabba: Fix dev watcher incorrectly matching generated files when IGNORE_BUILD_ARTIFACTS is set. Build-artifact exclusions are now skipped in dev mode, since Astro's watcher uses picomatch against the pattern array where negated patterns caused unrelated generated files to match.
- a99dc45: Remove the Export to PDF / print feature and make diagram version comparison available to everyone (no longer gated behind the Scale plan)
- 86148d9: Add systems support to AI Chat, catalog tools, and sidebar navigation. The chat panel now recognises system pages and resources, the AI tools accept the `systems` collection, the custom documentation page renders the System Context Map when a domain has systems, and the System section in the sidebar shows the System Context Map when systems exist.
- d64cfab: Add systems support to the SDK. Systems are a new resource type that can group services, flows, entities, and containers, and can be nested within domains. Includes helpers to read and write systems, add resources to a system, write resources directly into a system, and add systems to domains.
- Updated dependencies [9949f9f]
- Updated dependencies [728ca67]
- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0
  - @eventcatalog/visualiser@4.0.0
  - @eventcatalog/linter@1.1.2

## 4.0.0-beta.5

### Patch Changes

- bea8571: Rebuild the create-eventcatalog default template with a new e-commerce catalog (domains, systems, services, messages) and fix the collapsed vertical nav brand link alignment.

## 4.0.0-beta.4

### Patch Changes

- Updated dependencies [9949f9f]
  - @eventcatalog/sdk@2.25.0-beta.1
  - @eventcatalog/linter@1.1.2-beta.1

## 4.0.0-beta.3

### Patch Changes

- 15aabba: Fix dev watcher incorrectly matching generated files when IGNORE_BUILD_ARTIFACTS is set. Build-artifact exclusions are now skipped in dev mode, since Astro's watcher uses picomatch against the pattern array where negated patterns caused unrelated generated files to match.

## 4.0.0-beta.2

### Minor Changes

- cc936ab: Add configurable navigation groups for the vertical sidebar. You can now define custom navigation groups and items via `navigation.groups` in your `eventcatalog.config.ts`, including custom labels, Lucide icons, hrefs, external links, active-state matching, and top/bottom positioning. This replaces the previous `sidebar` visibility config.

### Patch Changes

- a99dc45: Remove the Export to PDF / print feature and make diagram version comparison available to everyone (no longer gated behind the Scale plan)
- 86148d9: Add systems support to AI Chat, catalog tools, and sidebar navigation. The chat panel now recognises system pages and resources, the AI tools accept the `systems` collection, the custom documentation page renders the System Context Map when a domain has systems, and the System section in the sidebar shows the System Context Map when systems exist.

## 4.0.0-beta.1

### Patch Changes

- d64cfab: Add systems support to the SDK. Systems are a new resource type that can group services, flows, entities, and containers, and can be nested within domains. Includes helpers to read and write systems, add resources to a system, write resources directly into a system, and add systems to domains.
- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0-beta.0
  - @eventcatalog/linter@1.1.2-beta.0

## 4.0.0-beta.0

### Major Changes

- 728ca67: Add support for a new `systems` collection. Systems are a versioned resource that can be defined in any folder (including inside domains), rendered as documentation pages, and listed in the sidebar with their own icon and color. Systems can group services, flows, entities, data stores (containers), and diagrams, have their own architecture overview page (`/architecture/systems/[id]`) listing their entities, services, external integrations, data stores, and flows, be visualised as an architecture map, be browsed and filtered on a dedicated discover page (`/discover/systems`), and be targeted by architecture decision records (`appliesTo: [{ type: 'system' }]`). Domains can reference one or more systems, which are listed in the domain sidebar, rendered as expandable sections on the domain's architecture page (listing the system's services, like subdomains, with external services shown under "External Integrations"), and merged into the domain's architecture map (each referenced system's services are grouped within the domain graph). Teams and users can own systems, which are surfaced on their profile pages.

  Systems can also declare `relationships` to other systems (each with an optional `version` and `label`), which power a new **Context Diagram** visualiser (`/visualiser/systems/[id]/[version]/context`, linked from the system sidebar under Architecture). Starting from a system, the diagram walks its relationships outward to build the reachable neighbourhood of systems, rendering each as a node (showing its service, entity, and data store counts) connected by labelled edges. Clicking a system node opens that system's architecture map.

  Systems support a `scope` of `internal` (default) or `external`. External systems represent third-party/SaaS systems you integrate with (e.g. "Resend", "Stripe") and are shaded and badged as "External System" in the Context Diagram.

  Systems can also declare `actors` — people or roles that interact with the system (e.g. a Customer or Support Agent). Each actor has an `id` (used to de-duplicate the same actor across systems), an optional `name`/`label`, and a `direction` (`inbound` = actor → system, e.g. "logs into"; `outbound` = system → actor, e.g. "sends notifications to"). Actors are rendered as nodes on the Context Diagram connected to their system by a labelled, directional edge.

### Minor Changes

- f02e737: Add a dedicated "Top level diagrams" navigation group that surfaces the System Context Map below top-level domains in the sidebar.
- e1c3984: Upgrade to Astro 7 and migrate markdown/MDX config to the new unified processor API

### Patch Changes

- 6f1790b: Replace the resource-specific Browse sidebar links with a single Discover link and add a Kind filter to discover pages for switching between available resource collections.
- Updated dependencies [728ca67]
  - @eventcatalog/visualiser@4.0.0-beta.0

## 3.48.4

### Patch Changes

- Updated dependencies [29dc055]
  - @eventcatalog/sdk@2.24.2
  - @eventcatalog/linter@1.1.1

## 3.48.3

### Patch Changes

- 2bb0759: Improve node graph performance by deferring dagre layout when composing sub-graphs and using Map-based de-duplication for nodes and edges

## 3.48.2

### Patch Changes

- 38287a4: Sort ADRs in the sidebar by resource name instead of date

## 3.48.1

### Patch Changes

- a57b658: Track changelog, auth, and environments features in build analytics

## 3.48.0

### Minor Changes

- 984e0ee: Add `getC4Diagram` MCP tool to expose LikeC4 source files and view metadata, and add support for the `adrs` collection in MCP resources and tools

## 3.47.4

### Patch Changes

- 956d324: Add linter support for agents, ADRs, containers, data products, and diagrams, expand reference validation across resource types, and update the LikeC4 install message to pin compatible versions.
- Updated dependencies [956d324]
  - @eventcatalog/linter@1.1.0

## 3.47.3

### Patch Changes

- 3378c82: Prevent LikeC4 source files from being copied into generated public assets.

## 3.47.2

### Patch Changes

- 82c5ca1: Enable the AI assistant on paid (Starter) plans, not just Scale, and update billing copy to reflect that MCP server and other advanced features remain Scale-only
- 295a146: Add LikeC4 diagram support via the `<LikeC4View />` MDX component. EventCatalog now auto-detects `.c4` sources, loads the LikeC4 Vite plugin when present, and renders views from discovered LikeC4 projects.
- 431e547: chore(core): update astro dependencies

## 3.47.1

### Patch Changes

- c80ad76: Improve type safety in SchemaViewer by typing the resolved schemas array and documenting supported SchemaViewer props

## 3.47.0

### Minor Changes

- f632dcf: feat(core): add Protobuf support to SchemaViewer and Schema Explorer

  The `<SchemaViewer />` MDX component and the Schema Explorer now render
  structured views for Protocol Buffers (`.proto`) schemas, like JSON Schema
  and Avro. Includes a dependency-free proto2/proto3 parser that captures
  doc comments, nested messages, enums, maps, and oneofs. Also fixes the
  Schema Explorer filter panel not collapsing when filters are active.

### Patch Changes

- 728e94e: Hide the Ubiquitous Language sidebar link and language pages for domains (and their subdomains) that have no ubiquitous language terms defined
- e18ed1b: Entity maps now visualise `array` properties that reference other entities. Array properties display their item type (e.g. `OrderItem[]`), draw a `hasMany` relationship edge to the referenced entity, and show a reference indicator in the visualiser.

## 3.46.1

### Patch Changes

- fd3abbc: chor(core): clean up on catalogs packages
- c4ad818: Remove decorative backticks from inline code in MDX docs and improve inline code styling

## 3.46.0

### Minor Changes

- 906b6e3: Fix unreadable code blocks in dark mode by making Expressive Code follow the EventCatalog theme toggle (`data-theme`) instead of the OS dark mode media query.

## 3.45.1

### Patch Changes

- a793c2e: Add support for external schema sources, including a new git schema source connector. Messages can now reference schemas by `ref` resolved through configurable schema sources, and the sidebar reflects the resolved schema format.

## 3.45.0

### Minor Changes

- 8870068: schemas are now a collection type in eventcatalog

## 3.44.2

### Patch Changes

- 5269292: Fix environment switcher to support catalogs hosted under different base paths. The environment dropdown now matches the current environment by origin and base path, and preserves the in-catalog path, search params, and hash when switching environments.

## 3.44.1

### Patch Changes

- 3334ab1: Add Microsoft Entra directory connector for syncing users and teams from Microsoft Entra ID (Azure AD).

  - `@eventcatalog/connectors`: new `microsoftEntraDirectory` connector export and docs
  - `@eventcatalog/sdk`: `Team`/`User` source now supports an optional `id`, and `User.avatarUrl` is now optional
  - `@eventcatalog/core`: render the Microsoft Entra directory source badge with an Azure icon

- Updated dependencies [3334ab1]
  - @eventcatalog/sdk@2.24.1
  - @eventcatalog/linter@1.0.29

## 3.44.0

### Minor Changes

- 6b7fc3c: Add directory connectors for syncing users and teams from external sources (e.g. GitHub organizations) into EventCatalog collections. Introduces the new `@eventcatalog/connectors` package and `directory.sources` configuration in `eventcatalog.config`.

### Patch Changes

- Updated dependencies [6b7fc3c]
  - @eventcatalog/sdk@2.24.0
  - @eventcatalog/linter@1.0.28

## 3.43.1

### Patch Changes

- Updated dependencies [2801b3e]
  - @eventcatalog/sdk@2.23.1
  - @eventcatalog/linter@1.0.27

## 3.43.0

### Minor Changes

- c130c02: feat(core): add Architecture Decision Records (ADRs) as a first-class resource

  ADRs are now a versioned resource type with their own collection, discover page, sidebar section, and relationships (supersedes/amends/related). ADRs can link to other resources via `appliesTo`, and linked ADRs surface on the resource sidebar under "Decision Records". Includes new example ADRs in the default catalog.

## 3.42.0

### Minor Changes

- 31fcb40: Add RFC 9727 `.well-known/api-catalog` endpoint that publishes a machine-readable Linkset of services, domains, their specifications (OpenAPI, AsyncAPI, GraphQL), and the EventCatalog MCP server when enabled. Raw specifications are served from `/.well-known/api-catalog/specifications/{collection}/{id}/{version}/{specification}`.

## 3.41.4

### Patch Changes

- 1c2b7bf: fix(core): OpenAPI, AsyncAPI and GraphQL spec badges now respect dark mode theme

## 3.41.3

### Patch Changes

- 13e2474: chore(deps): replace axios with native fetch in analytics
- f86fd4c: Fix implicit any type on tool parameter in services node graph

## 3.41.2

### Patch Changes

- c3b0958: fix node graph styling when rendered inside prose containers and prevent prose styles from affecting visualiser images
- Updated dependencies [c3b0958]
  - @eventcatalog/visualiser@3.22.1

## 3.41.1

### Patch Changes

- Updated dependencies [3ad00ad]
  - @eventcatalog/sdk@2.23.0
  - @eventcatalog/linter@1.0.26

## 3.41.0

### Minor Changes

- 50b38f6: Add agents as a first-class resource type. Agents can now be documented alongside services, with support for AI model metadata, tools (MCP servers, APIs), and rendered as distinct nodes in the visualiser. Closes #2564.

### Patch Changes

- Updated dependencies [50b38f6]
  - @eventcatalog/visualiser@3.22.0
  - @eventcatalog/sdk@2.22.0
  - @eventcatalog/linter@1.0.25

## 3.40.2

### Patch Changes

- 4f61ed4: Fix editor autocomplete for `eventcatalog.config.js` by publishing the config type declaration at the documented import path.

## 3.40.1

### Patch Changes

- 005ee19: Update the default cloud analytics ingest endpoint to https://api.ecingest.dev/v1/analytics/ingest

## 3.40.0

### Minor Changes

- 9fd1049: feat(core): add OAuth Bearer token authentication for the built-in MCP server. EventCatalog now acts as an MCP protected resource server and can require valid access tokens (JWT) on `/docs/mcp`, with protected resource metadata served at `/.well-known/oauth-protected-resource`.

## 3.39.6

### Patch Changes

- 67940c4: Add optional `url` support to badges so they can render as clickable links.
- Updated dependencies [67940c4]
  - @eventcatalog/linter@1.0.24
  - @eventcatalog/sdk@2.21.2

## 3.39.5

### Patch Changes

- 380b151: Support hiding individual sidebar items (Browse, Organization, Settings) via `sidebar` config in `eventcatalog.config.js`. Section headers and dividers now hide when all items in that section are hidden. Legacy group ids (`/docs`, `/discover`, `/directory`, `/settings`) still work as aliases.

## 3.39.4

### Patch Changes

- 108ed91: Support user-defined named badge colors (slate, gray, red, blue, etc.) via CSS variables, and render resource and schema badges with a neutral, theme-aware style.

## 3.39.3

### Patch Changes

- 8fcd552: Fix domain architecture entity links to include versions and avoid unversioned docs prefetch crashes.

## 3.39.2

### Patch Changes

- 2a5f49a: Support `security` and `server.allowedHosts` configuration options in `eventcatalog.config.js`, forwarding them to the underlying Astro config.

## 3.39.1

### Patch Changes

- 4627289: force patch

## 3.39.0

### Minor Changes

- 8d7b6b1: feat(search): show matched excerpts in search results to highlight where the query matched in resource descriptions

## 3.38.0

### Minor Changes

- 6ea9d32: Serve `llms.txt` and `llms-full.txt` from the catalog root and include data products and ubiquitous languages in the generated output. AI tools can now read the catalog at `/llms.txt` instead of `/docs/llm/llms.txt`, and the docs `.md`/`.mdx` endpoints now resolve data products as well.

## 3.37.0

### Minor Changes

- 6d7151b: Unify resource reference colors across tables, MDX components, and the sidebar via a shared collection-colors utility. Add data-product support to ResourceRef with rich tooltip styling, custom icon support, and updated visualiser data node palette.

### Patch Changes

- 6d7151b: Apply theme variables to custom documentation pages so they respect light/dark mode, and hide the custom docs sidebar nav item when no custom docs are configured.
- 84fc314: Refresh Admonition component with refined styling and reuse it for the "new version found" callouts on doc pages.
- Updated dependencies [6d7151b]
  - @eventcatalog/visualiser@3.21.0

## 3.36.5

### Patch Changes

- 6d9f8dc: Apply theme variables to custom documentation pages so they respect light/dark mode, and hide the custom docs sidebar nav item when no custom docs are configured.

## 3.36.4

### Patch Changes

- 3fd03c0: Improve `<Flow />` and `<NodeGraph />` MDX embeds: support boolean MDX props for `search`, `legend`, and `walkthrough`; avoid duplicate page node graph when a `<Flow />` or `<NodeGraph />` is already embedded; use unique portal IDs per flow embed; render a compact NodeGraph menu button when no title is provided.
- Updated dependencies [3fd03c0]
  - @eventcatalog/visualiser@3.20.3

## 3.36.3

### Patch Changes

- 1c9c217: Add support for `container` and `dataProduct` steps in flows. Flows can now reference data stores (containers) and data products directly as steps, rendered in the flow node graph and sidebar. SDK adds `addDataStoreStep`, `addContainerStep`, and `addDataProductStep` builders.
- Updated dependencies [1c9c217]
  - @eventcatalog/sdk@2.21.1
  - @eventcatalog/visualiser@3.20.2
  - @eventcatalog/linter@1.0.23

## 3.36.2

### Patch Changes

- cf1647c: Default theme to dark when the user has no system preference set.

## 3.36.1

### Patch Changes

- 9cf2a80: Polish search result highlight styling and refresh default template branding.

## 3.36.0

### Minor Changes

- 61853ef: Add opt-in indexed full-content search powered by Pagefind. Enable by setting `search: { type: 'indexed' }` in `eventcatalog.config.js` to index markdown content across resources, custom docs, resource docs and changelogs. Resource search remains the default.

## 3.35.1

### Patch Changes

- 5874143: Bundle EventCatalog docs into `@eventcatalog/core` so coding agents can read the source-of-truth documentation locally, and scaffold `AGENTS.md` / `CLAUDE.md` into new projects so agents are pointed at those bundled docs before making changes.

## 3.35.0

### Minor Changes

- f581840: Expand sidebar and search navigation: link messages and services to the flows they appear in, surface flow steps (messages, services, subflows) on flow pages, add entities to the global sidebar, and include data products, flows, and entities in the search modal with correct icons, filters, and URLs.

## 3.34.0

### Minor Changes

- f2f4a48: Upgrade Astro and related integrations to the latest 6.3.x line (astro 6.3.1, @astrojs/check 0.9.9, @astrojs/markdown-remark 7.1.1, @astrojs/mdx 5.0.4, @astrojs/node 10.1.0, @astrojs/react 5.0.4). Align `@types/react` / `@types/react-dom` on v19 so type-checking works across the workspace. Replace `getEntry('customPages', …)` with a cached `getCollection` lookup in the custom-documentation nav builder to avoid Astro's noisy `slug` deprecation accessor firing thousands of times per build.

## 3.33.0

### Minor Changes

- 4206935: Add a Visibility MDX component for audience-specific docs in the UI and markdown endpoints.

## 3.32.2

### Patch Changes

- fcdd9e2: Add `<Prompt />` MDX component and refresh admonition styling for a more compact, modern look.

## 3.32.1

### Patch Changes

- Updated dependencies [3a7b096]
  - @eventcatalog/sdk@2.21.0
  - @eventcatalog/linter@1.0.22

## 3.32.0

### Minor Changes

- 313388f: feat(visualiser): expandable message groups and improved search for large catalogs

  Visualiser now supports expanding grouped message nodes inline so producers/consumers with many messages stay readable on domain and service diagrams. Surrounding nodes are packed around the expanded group so they no longer overlap, and search has been overhauled with icons, resource-type filtering, and better keyboard navigation. Addresses #2079.

### Patch Changes

- Updated dependencies [313388f]
  - @eventcatalog/visualiser@3.20.0

## 3.31.4

### Patch Changes

- 7d6da5c: Add `EVENTCATALOG_DISABLE_CHANNEL_MIGRATION` env var to opt out of the message → service channel migration on startup.

## 3.31.3

### Patch Changes

- c948f87: Show HTTP method and path on command and query documentation pages when defined via the `operation` frontmatter.

## 3.31.2

### Patch Changes

- 705f82b: feat(core): improved AvroSchemaViewer nested type resolution and enum handling

## 3.31.1

### Patch Changes

- 2c3e3d8: Refresh settings copy: simplify the read-only banner guidance, tighten the MCP/Assistant SSR-required messaging, and let `build:cd` honour license keys provided via the environment.

## 3.31.0

### Minor Changes

- 1ef52e1: Add settings UI, refresh homepage and theme styling, introduce `chat.enabled` config flag, and add new `--ec-rail-bg` / `--ec-rail-active-bg` CSS variables for sidebar rail theming.

### Patch Changes

- 68992a2: Refresh resource page header with accent label, refine Copy page split button, and tighten dropdown spacing

## 3.30.0

### Minor Changes

- bd2b2e7: Refresh UI theme and layout: refined dark-mode palette, restyled header, sidebar, and code blocks (expressive-code), and updated default logo assets.

## 3.29.2

### Patch Changes

- 6beef0c: Watcher now ignores transient `.lock` sidecar files and tolerates files that vanish between the event firing and the stat call, preventing ENOENT crashes during SDK atomic writes.

## 3.29.1

### Patch Changes

- 32e6cbb: fix type error for resourceDocs in llms-full.txt route

## 3.29.0

### Minor Changes

- 3ba10fd: Sub-flow references inside a flow can now be expanded inline. Clicking a sub-flow node in the visualiser inlines the referenced flow's steps in place (mirroring the message-group expand/collapse pattern), with the Collapse button in the header restoring the single-node view. Expanded sub-flow children participate in the business-flow walkthrough, and the graph recentres via `fitView` on both expand and collapse.

### Patch Changes

- Updated dependencies [3ba10fd]
  - @eventcatalog/visualiser@3.19.0

## 3.28.4

### Patch Changes

- 31ffbd9: fix: render JSON Schema array-valued `type` correctly in `SchemaViewer`. Types declared as arrays (e.g. `["object", "null"]`) now display as `object | null` instead of `objectnull`, and nested properties/array items are still traversable when the type is a union.

## 3.28.3

### Patch Changes

- 1f6fc59: fix: restore custom right-click context menu for message and service nodes in flow diagrams. `flows-node-graph` now populates `contextMenu` on step nodes (previously only non-flow graphs did, so flow pages fell through to the browser default menu). Context-menu items also get explicit colour and no-underline styling so they no longer inherit browser-default purple/underlined link styling when the host page has no link resets.
- b8734d4: feat(llm): include resource docs in llms.txt and expose raw markdown routes

  Resource docs (domain/service/event/... `docs/` pages) are now listed in `llms.txt` and `llms-full.txt`, grouped under their parent resource as subheadings with links to the resource's `.mdx` page. New `.md` and `.mdx` route handlers at `/docs/[type]/[id]/[version]/[docType]/[docId].mdx` expose the raw markdown so LLMs can fetch resource doc content directly.

- Updated dependencies [1f6fc59]
  - @eventcatalog/visualiser@3.18.4

## 3.28.2

### Patch Changes

- b8a7bc1: fix(core): preserve non-channel sends (e.g. queries) during message-channels-to-service-channels migration. The migration previously rebuilt the `sends`/`receives` arrays from only the subset of entries matching messages with legacy `channels:` frontmatter, silently dropping any other entries (queries, or messages without channels) on disk during dev/build.

## 3.28.1

### Patch Changes

- 792458e: Add custom icon support to resources via `styles.icon`. Icons render on visualiser nodes, in the sidebar, on documentation page headers, and in the search modal. Accepts a path under the catalog's `public/` folder or an absolute URL. When no custom icon is set, resources now fall back to collection-appropriate default icons. Also maps container `container_type` to a human-readable label on data nodes.
- Updated dependencies [792458e]
  - @eventcatalog/visualiser@3.18.2

## 3.28.0

### Minor Changes

- 8f724a7: feat: add `externalSystem` flag to services for modelling third-party integrations

  Services can now set `externalSystem: true` in their frontmatter to be rendered as external systems. This changes their presentation without changing their capabilities — they still send and receive messages, have owners, and support specifications like any other service.

  - Visualiser: external services render purple with a Globe icon and an "External System" badge
  - Sidebar (root): a dedicated "External Systems" section lists externals; the regular "Services" section excludes them
  - Sidebar (domain): externals appear under a new "External Integrations" group, separate from "Services In Domain"
  - Per-service nav badge reads "External System" instead of "Service"
  - `/discover`: a new "External Systems" tab alongside the "Services" tab
  - SDK: the `Service` type now accepts `externalSystem?: boolean`

### Patch Changes

- Updated dependencies [8f724a7]
  - @eventcatalog/sdk@2.20.0
  - @eventcatalog/visualiser@3.18.0
  - @eventcatalog/linter@1.0.21

## 3.27.4

### Patch Changes

- 50cb951: Inline isSSR in enterprise feature module to fix circular dependency with utils/feature

## 3.27.3

### Patch Changes

- 0a4a5bd: Replace jsonpath with jsonpath-plus and bump dependencies (@asyncapi/react-component, @scalar/api-reference-react, hono)

## 3.27.2

### Patch Changes

- 80ff83d: fix security vulnerabilities by upgrading mermaid to 11.12.3 and @astrojs/rss to 4.0.18
- 6a7862a: Replace jsonpath with jsonpath-plus and bump dependencies (@asyncapi/react-component, @scalar/api-reference-react, hono)
- Updated dependencies [80ff83d]
- Updated dependencies [4d5a01b]
  - @eventcatalog/visualiser@3.17.1

## 3.27.1

### Patch Changes

- Updated dependencies [52b4f24]
  - @eventcatalog/sdk@2.19.0
  - @eventcatalog/linter@1.0.20

## 3.27.0

### Minor Changes

- 748c528: Expanding a message group node now renders the full downstream graph (channels, consumers, producers) matching the ungrouped view

### Patch Changes

- Updated dependencies [748c528]
  - @eventcatalog/visualiser@3.17.0

## 3.26.16

### Patch Changes

- Updated dependencies [ee142e4]
  - @eventcatalog/sdk@2.18.4
  - @eventcatalog/linter@1.0.19

## 3.26.15

### Patch Changes

- 39539b3: Fix circular reference error when rendering AsyncAPI specs with oneOf/allOf discriminator patterns

## 3.26.14

### Patch Changes

- 141b7c1: Add `eventcatalog export` CLI command to export catalog as JSON using dumpCatalog SDK function

## 3.26.13

### Patch Changes

- Updated dependencies [88795d0]
  - @eventcatalog/sdk@2.18.3
  - @eventcatalog/linter@1.0.18

## 3.26.12

### Patch Changes

- 3b68937: Bump astro-compress to ^2.4.0 and sort dependencies alphabetically

## 3.26.11

### Patch Changes

- a02b8f9: Clarify licensing boundaries: add root MIT LICENSE, add EventCatalog Commercial License to enterprise directory, move paid feature flags and routes into enterprise scope, add license headers to all enterprise files, and fix package.json license fields

## 3.26.10

### Patch Changes

- f1680b6: Fix fields explorer crash when JSON Schema uses array type syntax for nullable fields (e.g. `"type": ["string", "null"]`)

## 3.26.9

### Patch Changes

- 6dcb136: fix fields index build failing with "entries is not iterable" when a catalog has no events, commands, or queries

## 3.26.8

### Patch Changes

- 6418562: Fix auth behind reverse proxy: default trustHost to true and add signout error handling

## 3.26.7

### Patch Changes

- 1035f52: Replace better-sqlite3 (native module) with sql.js (WASM) to eliminate native compilation requirements during npm install

## 3.26.6

### Patch Changes

- 038e402: Fix SSR compatibility: remove CSS import from NodeGraph that breaks server-side rendering, add proper type assertion for lazy-loaded component, and export NodeGraphProps type
- Updated dependencies [038e402]
  - @eventcatalog/visualiser@3.16.1

## 3.26.5

### Patch Changes

- 26f2b3d: Fix SSR crash on schema/fields page by adding @xyflow/react to vite.ssr.noExternal so Vite handles CSS imports during SSR

## 3.26.4

### Patch Changes

- 214d9df: Fix SSR crash on schema/fields page by moving @xyflow/react CSS import from static to dynamic

## 3.26.3

### Patch Changes

- 6cbccb5: Widen @tailwindcss/vite version range to >=4.1.5 <4.2.2

## 3.26.2

### Patch Changes

- 223ac55: pin @tailwindcss/vite to ~4.2.1 to avoid breaking changes from minor releases

## 3.26.1

### Patch Changes

- 02747f8: Update Astro dependency to ^6.0.8

## 3.26.0

### Minor Changes

- 1539e71: add schema fields explorer with field traceability, conflict detection, and node graph visualization

### Patch Changes

- Updated dependencies [1539e71]
  - @eventcatalog/visualiser@3.16.0

## 3.25.6

### Patch Changes

- 925eb0b: update astro and astro integration dependencies to latest patch versions

## 3.25.5

### Patch Changes

- cfeac9b: fix(core): disambiguate multiple specs per service in schema explorer by adding filename to group key

## 3.25.4

### Patch Changes

- Updated dependencies [4639ec3]
  - @eventcatalog/sdk@2.18.2
  - @eventcatalog/linter@1.0.17

## 3.25.3

### Patch Changes

- Updated dependencies [e2b0460]
  - @eventcatalog/sdk@2.18.1
  - @eventcatalog/linter@1.0.16

## 3.25.2

### Patch Changes

- cd78c03: Support flows in nested directories and across domains and services by using recursive glob patterns

## 3.25.1

### Patch Changes

- ed1bfdf: Add entity map visualiser for services, matching the existing domain entity map. Services with entities now show an "Entity Map" link in the sidebar under Architecture. Also fix entity map edge arrows not visible in dark mode.
- Updated dependencies [ed1bfdf]
  - @eventcatalog/visualiser@3.15.4

## 3.25.0

### Minor Changes

- e8ab8db: Continue running remaining generators when one fails instead of stopping the entire generation process

## 3.24.0

### Minor Changes

- 913ca20: feat: add field-level usage tracking for message consumers

  Services and domains can now declare which specific fields they depend on in their `receives` (and `sends`) pointers using an optional `fields` array. When declared, a new Field Usage page appears in the message sidebar showing all schema properties alongside their consumers. Supports JSON Schema, Avro, and Protobuf schemas. Includes detection of fields declared by consumers that don't exist in the schema.

### Patch Changes

- Updated dependencies [913ca20]
  - @eventcatalog/sdk@2.18.0
  - @eventcatalog/linter@1.0.15

## 3.23.3

### Patch Changes

- 3ea125d: allow scalar configuration to be passed through to the OpenAPI spec component via `scalarConfiguration` config option
- 3411565: Add export to PDF for message pages (events, commands, queries) with print-friendly layout, schema viewer, producer/consumer tables, version history, and owner details

## 3.23.2

### Patch Changes

- 7946203: update dependencies: bump @asyncapi/parser, astro-compress, and jsonpath to latest versions

## 3.23.1

### Patch Changes

- 2ba795d: fix(core): populate actor node data in flow node graphs
- 13958d6: fix(core): sidebar navigation loses sync with custom base path

## 3.23.0

### Minor Changes

- 85c1d5c: Upgrade to Astro 6, Zod 4, Vite 7, and Vitest 4. Migrate content collection schemas to Zod 4 API (z.record two-arg, .extend over .merge), update z imports to astro/zod, and rename ContentCollectionKey to CollectionKey.

### Patch Changes

- 96c0bf3: fix version sorting to use semver comparison instead of lexicographic ordering

## 3.22.1

### Patch Changes

- 83aca74: add usage examples support for messages in schema explorer with optional config metadata
- Updated dependencies [83aca74]
  - @eventcatalog/sdk@2.17.4
  - @eventcatalog/linter@1.0.14

## 3.22.0

### Minor Changes

- 3d40745: Redesign schema explorer UI with modern layout, dark mode support, and improved code organization

## 3.21.0

### Minor Changes

- 0517d15: Add analytics integrations support (GA4, GTM, PostHog) for Scale plan users with adapter-based tracking system

## 3.20.4

### Patch Changes

- Updated dependencies [46a2292]
  - @eventcatalog/sdk@2.17.3
  - @eventcatalog/linter@1.0.13

## 3.20.3

### Patch Changes

- 1ac3ffc: fix resource docs without explicit version being silently dropped — they now inherit the version from their parent resource

## 3.20.2

### Patch Changes

- Updated dependencies [0514bb1]
  - @eventcatalog/sdk@2.17.2
  - @eventcatalog/linter@1.0.12

## 3.20.1

### Patch Changes

- 6456054: Fix schema API returning empty response in SSR mode and add getSchemaForMessage SDK function
- Updated dependencies [6456054]
  - @eventcatalog/sdk@2.17.1
  - @eventcatalog/linter@1.0.11

## 3.20.0

### Minor Changes

- 7ebc6b2: Bump hono dependency from 4.11.7 to 4.12.4

## 3.19.4

### Patch Changes

- Updated dependencies [af2d4f4]
  - @eventcatalog/sdk@2.17.0
  - @eventcatalog/linter@1.0.10

## 3.19.3

### Patch Changes

- 2015fc0: Bump astro dependency from ^5.17.3 to ^5.18.0 and sort @tailwindcss/vite alphabetically in package.json
- a5e20a3: Add changelog link to left sidebar Quick Reference section for all resource types and remove redundant "Read changelog" link from right-side panel
- Updated dependencies [283c147]
  - @eventcatalog/sdk@2.16.0
  - @eventcatalog/linter@1.0.9

## 3.19.2

### Patch Changes

- 29f57f5: Add getChannelsForService utility and display channels in the service sidebar

## 3.19.1

### Patch Changes

- 6338c0d: fix tailwind v4 migration: add CSS import to embed page and expand hover border safelist with missing shades and colors
- Updated dependencies [a43021e]
  - @eventcatalog/visualiser@3.15.2

## 3.19.0

### Minor Changes

- 4ef3e75: migrate from Tailwind CSS v3 to v4 with native Vite plugin, reducing dev server startup from ~6.7s to ~1.1s and first page TTFB from ~6.7s to ~1.7s

## 3.18.5

### Patch Changes

- 143fe9c: fix first-run vite dep-scan errors by adding awaitWriteFinish to chokidar watcher config

## 3.18.4

### Patch Changes

- da693fb: fix service sidebar entities to render as navigable links instead of unresolved pointers

## 3.18.3

### Patch Changes

- 58fdcf2: fix dark mode for embedded Flow border and footer text by using theme CSS variables instead of hardcoded colors

## 3.18.2

### Patch Changes

- 56fae87: Include visualiser dist files in tailwind content paths for published package installs

## 3.18.1

### Patch Changes

- Updated dependencies [b5bbb3d]
  - @eventcatalog/sdk@2.15.1
  - @eventcatalog/linter@1.0.8

## 3.18.0

### Minor Changes

- e11249b: Refine UI theme: improve sidebar active states with accent colors, brighten dark mode text, add subtle gradients, update homepage layout, and add dark mode icon invert support

### Patch Changes

- a67f051: fix visualiser URL builder to support configurable base paths via setBuildUrlFn
- 31b931c: Use relative content paths in tailwind config and lazy-load visualizer styles to prevent CSS conflicts
- ad8b333: Fix Tailwind content paths to be relative to config file, preventing missing utilities in production builds when Astro runs from a different working directory
- 0d4892a: chore(core): updated rimraf version
- Updated dependencies [e11249b]
- Updated dependencies [a67f051]
- Updated dependencies [31b931c]
  - @eventcatalog/visualiser@3.15.0

## 3.17.6

### Patch Changes

- 3a3b9ec: fix(mcp): create McpServer and transport per-request to fix stateless transport reuse error

## 3.17.5

### Patch Changes

- d35fbbe: bump astro to 5.17.3 and @astrojs/node to 9.5.4
- Updated dependencies [f435078]
  - @eventcatalog/visualiser@3.14.1

## 3.17.4

### Patch Changes

- Updated dependencies [7531be8]
- Updated dependencies [a1c5012]
- Updated dependencies [25acfdd]
  - @eventcatalog/sdk@2.15.0
  - @eventcatalog/linter@1.0.8

## 3.17.3

### Patch Changes

- e9012cb: Fix resource docs not appearing when folder name differs from frontmatter id

## 3.17.2

### Patch Changes

- 22bd7b8: Use double-star glob patterns for resource doc category collection to support nested directory structures

## 3.17.1

### Patch Changes

- 88de335: Fix resource docs glob patterns to support nested directory structures using double-star wildcards

## 3.17.0

### Minor Changes

- 9d279cc: Add message hydration for DSL export, shared managed keys for all message types, and fix query edge labels in visualizer

## 3.16.0

### Minor Changes

- 0f946fe: Fix NodeGraph version-specific channel routing and add semver/x-pattern version matching support

  **Bug Fix:**

  - Fixed NodeGraph visualisation incorrectly routing all event versions to the same channel instead of their version-specific channels when a service sends multiple versions of the same event to different channels

  **New Features:**

  - Services can now use semver range patterns (^1.0.0, ~1.2.0) and x-patterns (1.x, 1.2.x) in their `sends` and `receives` configurations, and these will correctly resolve in the graph visualiser

## 3.15.6

### Patch Changes

- e1aa05e: upgrade @asyncapi/react-component from 2.4.3 to 3.0.2
- 19b0bc8: Upgrade glob dependency from v10 to v13
- ce665d0: upgrade jsonpath dependency from v1.2.0 to v1.2.1
- deaacc2: upgrade @asyncapi/parser from 3.4.0 to 3.6.0
- Updated dependencies [f3685b6]
  - @eventcatalog/sdk@2.14.3
  - @eventcatalog/linter@1.0.7

## 3.15.5

### Patch Changes

- fbe8860: Fix dark theme support on custom documentation feature page by replacing hardcoded dark: variants with CSS variables
- da4c50d: Add `doc` resource reference type support for custom documentation pages, extract badge styling into shared utility, and fix theming to use CSS variables
- a7288ea: Remove the "View Documentation" CTA from the domain integrations visualizer page.

## 3.15.4

### Patch Changes

- Updated dependencies [6a4e582]
  - @eventcatalog/sdk@2.14.2
  - @eventcatalog/linter@1.0.6

## 3.15.3

### Patch Changes

- 6bf21c4: Replace `concurrently` with native `spawn` for dev server process management, improving output filtering and replacing astro version line with eventcatalog version

## 3.12.6-beta.0

### Patch Changes

- Monorepo migration: Moved EventCatalog core to packages/core and fixed content path resolution for monorepo structure. Uses relative paths when CATALOG_DIR is set, maintaining backward compatibility with standalone installations.

## 3.12.6

### Patch Changes

- c8c2330: verify required config fields before copying core to prevent Vite restart race conditions

## 3.12.5

### Patch Changes

- 6bd6369: Remove unused dependencies: @eventcatalog/generator-ai, @tanstack/react-query, date-fns, rehype-raw, tw-animate-css, @playwright/test

## 3.12.4

### Patch Changes

- bc85255: configure esbuild jsx automatic mode in vite optimizeDeps
- daab80f: upgrade axios from 1.7.7 to 1.13.5

## 3.12.3

### Patch Changes

- 4287f97: Upgrade astro dependency from 5.16.16 to 5.17.1
- 31a0efe: update dependencies: @modelcontextprotocol/sdk, diff2html, and jsonpath
- 94f3b93: fix(core): resolve PlantUML rendering race condition

## 3.12.2

### Patch Changes

- 404ca30: Downgrade react-syntax-highlighter to v15.6.6 for CJS/ESM compatibility and override prismjs to >=1.30.0 to fix CVE-2024-53382

## 3.12.1

### Patch Changes

- f2255d9: feat(core): added support for clickable folder navigation in custom documentation when index files exist
- ff678ea: Fix MCP server to support AI SDK tool() helper inputSchema property

## 3.12.0

### Minor Changes

- 265ec79: Add focus mode to visualizer for exploring node connections
  - Click any node in the visualizer to open a focus mode modal
  - Shows clicked node in center with incoming connections on left, outgoing on right
  - Click connected nodes to switch focus with smooth slide animation
  - Displays placeholder message when no inputs/outputs exist
  - Includes documentation link and switch actions for each node
  - Features zoom controls and edge hover animations
  - Disabled for flow and entity visualizers

### Patch Changes

- 2c300de: Add transition:persist to Header and Footer to prevent asset re-requests during View Transitions navigation

## 3.11.0

### Minor Changes

- 11e34d4: feat: add visualizer layout persistence in dev mode (#2035)

  Add ability to save and restore custom node positions in the visualizer during development. Layouts are saved to `_data/visualizer-layouts/` and can be committed to git for team sharing. Dev-only feature with UI indicators for layout changes and save/reset options in the visualizer dropdown menu.

### Patch Changes

- 11e34d4: Add config option to disable /api/catalog endpoint during static builds to reduce memory usage for large catalogs (fixes #2050)

## 3.10.2

### Patch Changes

- 11963f0: Add config option to disable /api/catalog endpoint during static builds to reduce memory usage for large catalogs (fixes #2050)

## 3.10.1

### Patch Changes

- caea0ec: Update diff package from v7 to v8.0.3
- 6dd86e3: chore(core): updated astro
- 9e758f6: update hono dependency from 4.11.4 to 4.11.7

## 3.10.0

### Minor Changes

- 3c573c4: Add resource counting to build telemetry (events, services, domains, etc.)

## 3.9.1

### Patch Changes

- 9d0042b: Add configurable maxTextSize for mermaid diagrams to allow rendering larger diagrams

## 3.9.0

### Minor Changes

- 0c69558: Add mermaid export support for NodeGraph visualizations with view mode switching and shareable URLs

### Patch Changes

- 8f92272: Fix containers collection glob pattern to support nested directories

## 3.8.2

### Patch Changes

- dcdebdc: fix(core): fixed issue with custom docs on windows

## 3.8.1

### Patch Changes

- 732d7f6: Fix type errors in data product builder test file by adding proper type casting and missing required fields
- 732d7f6: fix(sidebar): resolve typescript type errors in data product builder tests

## 3.8.0

### Minor Changes

- 05f0e2e: feat(core): added Data Products collection support

## 3.7.2

### Patch Changes

- d1bb4db: Extract shared specification processing utilities to reduce code duplication

## 3.7.1

### Patch Changes

- be0ba03: fix(schema-viewer): add support for oneOf and anyOf JSON Schema keywords

  - Add handling for `anyOf` in processSchema function (was missing entirely)
  - Fix `oneOf` rendering to show selected variant's properties instead of merged properties
  - Add variant selector UI for nested `oneOf`/`anyOf` within properties
  - Add support for `oneOf`/`anyOf` in array items
  - Show variant type indicator ("anyOf" or "oneOf") in property type display

  Fixes #1965

- 141a126: chore(core): updated astro versions

## 3.7.0

### Minor Changes

- 4cbd86f: Add sends and receives properties to domains, allowing domains to directly document event flows without requiring services as intermediaries

## 3.6.2

### Patch Changes

- d4d09e8: Fix type errors in ResourceRef and SearchModal components, add type check script
- 66d5769: Default to teams page in directory navigation when no users are defined

## 3.6.1

### Patch Changes

- 971adf4: chore(core): bumped hono version up
- cbf9071: fix sidebar favorites removal for deleted nodes and add theme support to plans and custom docs pages
- e6b54fb: Add inline resource references with wiki-style syntax and hover tooltips. Use `[[type|ResourceName]]` syntax to create interactive links that display resource details on hover.

## 3.6.0

### Minor Changes

- ac114f0: Add new Discover page with enhanced table filtering and tabbed navigation for browsing catalog resources

### Patch Changes

- 6d7dff5: fix(sidebar): reduce build size with node references and static json api

## 3.5.2

### Patch Changes

- caaf899: Fix visualizer showing incorrect "subscribed by" edge when producer references non-existent channel version

## 3.5.1

### Patch Changes

- 3177b34: Fix Avro schema file downloads in context menu by using actual schema filename from schemaPath instead of hardcoded 'schema.json'

## 3.5.0

### Minor Changes

- 672bcd8: Fixed duplicate search results in sidebar by filtering out unversioned node keys. Added grouping of search results by type with alphabetical sorting. Extracted shared `getBadgeClasses` utility for consistent theming using CSS variables. Added missing Channel type to filter mapping.

### Patch Changes

- d3ce092: Fixed search results not respecting base path and trailing slash configuration. Search result URLs now correctly include the configured base path and trailing slash settings.

## 3.4.2

### Patch Changes

- be85edd: Fix React Rules of Hooks violation in NestedSideBar by moving isFavorited hook before early returns

## 3.4.1

### Patch Changes

- c1a349f: feat(core): add interactive controls to mermaid and plantuml

## 3.4.0

### Minor Changes

- 5162696: feat(core): add mcp server and shared catalog tools

## 3.3.1

### Patch Changes

- 1bd23c3: fix(core): fixed schema explorer in srr mode on start

## 3.3.0

### Minor Changes

- a4645bf: feat(core): added new resource type diagrams

## 3.2.2

### Patch Changes

- d1b2172: fix(core): changelog theme styles

## 3.2.1

### Patch Changes

- c8e2c5c: feat(core): added support for icepanel diagrams

## 3.2.0

### Minor Changes

- 31c0bfe: feat(core): added ability to add custom tools to AI assistant

## 3.1.0

### Minor Changes

- c518cf3: core(feat): added support for dark mode and custom themes

## 3.0.0

### Major Changes

- 1d1111d: feat(core): eventcatalog-v3 release
- bf6fe18: chore(core): release of v3

### Patch Changes

- 786db2d: chore(core): added icons to spec files in sidebar
- f49aade: feat(core): updated architecture overview pages
- 80399f5: chore(core): updated ubi lang styles
- 6c33b1f: feat(core): visualizer now has presentation mode
- d1e0979: feat(core): updated chat features
- c5592f1: fix(core): fixed issue embedding pages on build
- 39fbd2f: feat(core): added support for titles on admonitions
- 5525414: chore(core): removed md to mdx checks
- 8db71c9: fix(core): fixed issue embedding pages on build
- 507d14d: fix(core): fixed deployment of example catalogs on releases
- 341279e: fix(core): fixed issue embedding pages on build
- 713c535: chore(core): updated logger for the ecstudio watcher
- de19451: feat(core): simplified eventcatalog chat
- c43115d: feat(core): added channel support in nav and search
- 8ed1960: chore(core): removed unused icons on domain grid
- 17c1abc: chore(core): updated tables styles
- 0bc73d3: chore(core): auth is now more explict opt in
- f7ef380: feat(fix): fixed search throughout the application
- 35f760b: chore(core): updated styles for v3
- 1a0bc7d: chore(core): removed some redundant files
- 9ec4525: chore(core): refactored features into astro custom integrations
- 2a32d7c: chore(core): added empty state to nested sidebar
- fcd3e9c: chore(core): removed some redundant files
- ddc8af5: fix(core): fixed issues with nested sidebar state
- dfce0b7: chore(core): llms-txt is now enabled by default
- 4a17954: chore(core): updated sidebar styles
- 1cc63fa: chore(core): added v3 beta message update
- 7b1311b: chore(core): updated packages
- 8ca5436: chore(core): fixing circular dep in JS
- 57d1496: chore(core): auth is now more explict opt in
- b8730a9: fix(core): mdx pages are added to teams and users
- 5a7f45b: chore(core): updated the schema explorer UI
- 08f0c81: chore(core): updated cli logger
- dac4dc5: feat(core): updated homepage styles
- aff2f92: fix(core): removed duplicated edge labels
- cd713b8: feat(core): updated default homepage
- 5b4095e: fix(core): fixed accessibility issues
- c0372e5: feat(core): embedding visualizer can be embedded with animations
- 525c809: chore(core): updated react-syntax-highlighter
- c270a98: fix(core): problems with asyncapi loading in the DOM

## 3.0.0-beta.28

### Patch Changes

- dfce0b7: chore(core): llms-txt is now enabled by default

## 3.0.0-beta.27

### Patch Changes

- f49aade: feat(core): updated architecture overview pages

## 3.0.0-beta.26

### Patch Changes

- 80399f5: chore(core): updated ubi lang styles
- 5525414: chore(core): removed md to mdx checks
- 17c1abc: chore(core): updated tables styles
- 4a17954: chore(core): updated sidebar styles
- 5a7f45b: chore(core): updated the schema explorer UI
- cd713b8: feat(core): updated default homepage

## 3.0.0-beta.25

### Patch Changes

- f7ef380: feat(fix): fixed search throughout the application

## 3.0.0-beta.24

### Patch Changes

- d1e0979: feat(core): updated chat features

## 3.0.0-beta.23

### Patch Changes

- aff2f92: fix(core): removed duplicated edge labels

## 3.0.0-beta.22

### Patch Changes

- fcd3e9c: chore(core): removed some redundant files

## 3.0.0-beta.21

### Patch Changes

- 1a0bc7d: chore(core): removed some redundant files

## 3.0.0-beta.20

### Patch Changes

- 9ec4525: chore(core): refactored features into astro custom integrations

## 3.0.0-beta.19

### Patch Changes

- de19451: feat(core): simplified eventcatalog chat
- 7b1311b: chore(core): updated packages

## 3.0.0-beta.18

### Patch Changes

- 1cc63fa: chore(core): added v3 beta message update

## 3.0.0-beta.17

### Patch Changes

- c0372e5: feat(core): embedding visualizer can be embedded with animations

## 3.0.0-beta.16

### Patch Changes

- 786db2d: chore(core): added icons to spec files in sidebar

## 3.0.0-beta.15

### Patch Changes

- 5b4095e: fix(core): fixed accessibility issues

## 3.0.0-beta.14

### Patch Changes

- 57d1496: chore(core): auth is now more explict opt in
- c270a98: fix(core): problems with asyncapi loading in the DOM

## 3.0.0-beta.13

### Patch Changes

- 0bc73d3: chore(core): auth is now more explict opt in
- b8730a9: fix(core): mdx pages are added to teams and users

## 3.0.0-beta.12

### Patch Changes

- 8ed1960: chore(core): removed unused icons on domain grid

## 3.0.0-beta.11

### Patch Changes

- 39fbd2f: feat(core): added support for titles on admonitions
- dac4dc5: feat(core): updated homepage styles

## 3.0.0-beta.10

### Patch Changes

- c5592f1: fix(core): fixed issue embedding pages on build

## 3.0.0-beta.9

### Patch Changes

- 8db71c9: fix(core): fixed issue embedding pages on build

## 3.0.0-beta.8

### Patch Changes

- 507d14d: fix(core): fixed deployment of example catalogs on releases

## 3.0.0-beta.7

### Patch Changes

- 341279e: fix(core): fixed issue embedding pages on build

## 3.0.0-beta.6

### Patch Changes

- 713c535: chore(core): updated logger for the ecstudio watcher
- 2a32d7c: chore(core): added empty state to nested sidebar

## 3.0.0-beta.5

### Patch Changes

- 525c809: chore(core): updated react-syntax-highlighter

## 3.0.0-beta.4

### Patch Changes

- c43115d: feat(core): added channel support in nav and search

## 3.0.0-beta.3

### Patch Changes

- 08f0c81: chore(core): updated cli logger

## 3.0.0-beta.2

### Patch Changes

- 6c33b1f: feat(core): visualizer now has presentation mode

## 3.0.0-beta.1

### Patch Changes

- 35f760b: chore(core): updated styles for v3
- ddc8af5: fix(core): fixed issues with nested sidebar state
- 8ca5436: chore(core): fixing circular dep in JS

## 3.0.0-beta.0

### Major Changes

- 1d1111d: feat(core): eventcatalog-v3 release

## 2.65.1

### Patch Changes

- fa47d1e: feat(core): added ability for defult homepage and turn visualizer off

## 2.65.0

### Minor Changes

- 0392e72: fix(core): fixed bug for missing adapter on static sites
- 1bf9a0f: feat(core): added new channel 2.0
- 9d8e419: fix(core): fixed a bug with avro schema viewer layout
- 81033b8: feat(core): refactored channel configuration for eventcataog

### Patch Changes

- 544f480: fix(plugin): fix versions of asyncapi plugin
- 41f3637: fix(core): fixed a bug with avro schema viewer and union options
- 682c149: feat(core): added ability to get latest schema in the schema api
- a3e8bfe: chore(core): updated astro versions
- 38958d2: chore(core): updated glob version of package
- c5ec61b: fix(core): fixed minor issues with new channel updates

## 2.65.0-beta.5

### Patch Changes

- c5ec61b: fix(core): fixed minor issues with new channel updates

## 2.65.0-beta.4

### Patch Changes

- 544f480: fix(plugin): fix versions of asyncapi plugin

## 2.65.0-beta.3

### Patch Changes

- 682c149: feat(core): added ability to get latest schema in the schema api
- 38958d2: chore(core): updated glob version of package

## 2.65.0-beta.2

### Minor Changes

- 9d8e419: fix(core): fixed a bug with avro schema viewer layout

### Patch Changes

- 41f3637: fix(core): fixed a bug with avro schema viewer and union options
- a3e8bfe: chore(core): updated astro versions

## 2.65.0-beta.1

### Minor Changes

- 0392e72: fix(core): fixed bug for missing adapter on static sites

## 2.65.0-beta.0

### Minor Changes

- 81033b8: feat(core): refactored channel configuration for eventcataog

## 2.64.4

### Patch Changes

- ac4cf00: fix(core): Schemaviewer required flags for Avro schemas now working

## 2.64.3

### Patch Changes

- c0d466e: chore(core): removed unsed dependency

## 2.64.2

### Patch Changes

- c48484f: fix(core): fixed issue fetching specifications on ssr mode for pages
- c009458: chore(core): updated astro versions

## 2.64.1

### Patch Changes

- ca1478d: feat(core): avro schema viewer now shows required fields

## 2.64.0

### Minor Changes

- 4235eb3: feat(core): added schema registry page
- f37fbad: feat(core): added schemas.txt and also schema API

### Patch Changes

- 5d40372: chore(core): allowed allowed host configuration for server

## 2.63.0

### Minor Changes

- 465d8b8: feat(core): added configuration for eventcatalog tables

## 2.62.1

### Patch Changes

- 750c983: fix(core): https proxy added for license server

## 2.62.0

### Minor Changes

- 7b62734: fix(core): public paths to download schemas fixed

### Patch Changes

- 7b62734: fix(core): fixed an issue when downloading schemas with foldername and id mismatches

## 2.61.9

### Patch Changes

- 1b7b6b1: chore(core): eventcatalog no longer compresses static output by default

## 2.61.8

### Patch Changes

- 77c109a: feat(core): added ability to hide orphaned messages

## 2.61.7

### Patch Changes

- ba3d4cc: fix(core): users can now hide studio on the sidebar

## 2.61.6

### Patch Changes

- 57a1f3f: fix(core): resource versions can be strings or numbers
- 3c1e854: fix(core): replaced commonjs imports for tailwind
- cfb08cf: chore(core): catalog api is enabled by default

## 2.61.5

### Patch Changes

- 44ae131: feat(core): mermaid diagrams now support ELK layout

## 2.61.4

### Patch Changes

- a8c060a: feat(core): users can now load all resources into studio

## 2.61.3

### Patch Changes

- f3817eb: fix(core): fixed issue with broken sidebar

## 2.61.2

### Patch Changes

- 788b4f4: feat(core): added support for remote spec files

## 2.61.1

### Patch Changes

- fa838a6: chore(core): updated astro to 5.14.1
- 02d4217: chore(core): simplify eventcatalog chat

## 2.61.0

### Minor Changes

- e32da88: chore(core): simplify eventcatalog chat

## 2.60.0

### Minor Changes

- df59049: feat(core): services are now nested in domains for the sidebar

## 2.59.1

### Patch Changes

- aff5ad1: fix(core): fixed changelogs for data stores

## 2.59.0

### Minor Changes

- 1901c50: feat(core): added database containers as a resource type

## 2.58.2

### Patch Changes

- 4d30128: fix(core): fixed code styling issues

## 2.58.1

### Patch Changes

- dbdd4d7: fix(core): fixed small type issue with astro

## 2.58.0

### Minor Changes

- 3ed761b: feat(core): added support for graphql specs in EventCatalog

## 2.57.2

### Patch Changes

- ed05f34: chore(core): fixing vite issues using eventcataog with pnpm
- 1a2ddca: feat(core): added ability to add attachments to all resources

## 2.57.1

### Patch Changes

- def4aaf: chore(core): updated visualizer version

## 2.57.0

### Minor Changes

- 99c2474: feat(core): added ability to open visualizer into studio

## 2.56.4

### Patch Changes

- 068cdf6: feat(core): added new mermaid file loader component

## 2.56.3

### Patch Changes

- d5299f2: chore(core): updated astro version
- e378fc7: fix(core): fix copy button for trialing slash catalogs

## 2.56.2

### Patch Changes

- 2509425: feat(core): added ability to mofidy the service label in the sidebar

## 2.56.1

### Patch Changes

- 551a687: chore(core): updated astro versions

## 2.56.0

### Minor Changes

- fad3998: feat(core): added support for offline license checks

### Patch Changes

- 9877fcb: chore(core): updated astro versions

## 2.55.6

### Patch Changes

- 290d4d1: fix(core): SchemaViewer now display constant values
- b0928a8: fix(core): enums and items now shown on entity properties map
- 821fdd0: fix(core): fixed actor details now showing in visualizer

## 2.55.5

### Patch Changes

- 1c9a4bb: fix(core): fixed architecture page for filtered messages with services

## 2.55.4

### Patch Changes

- ba5b02a: feat(core): added ability to switch column layout for architecture pages

## 2.55.3

### Patch Changes

- 362933f: fix(core): reduced the pagesize of the architecture/messages page

## 2.55.2

### Patch Changes

- bf83b89: fix(core): fixed schemaviewer for array rooted schemas

## 2.55.1

### Patch Changes

- e77e6fc: feat(viualizer): added support for webrtc in channels

## 2.55.0

### Minor Changes

- 5ba7868: feat(core): updated visualizer and setup for designs
  - Visualizer now pulls information from @eventcatalog/visualizer package
  - Project now supports .ecstudio files (For EventCatalog Studio)
  - Project now supports Designs as a Resource type (EventCatalog Studio)

### Patch Changes

- 4f4a911: chore(core): architecture pages now single column
- b3e5636: feat(core): added support for avsc files in diffs
- b3dfb93: fix(core): added data nodes from studio into eventcatalog
- 68cbd22: feat(core): fixed type checks in build

## 2.54.8

### Patch Changes

- f3f8f5d: fix(core): fixed issue with pagefind when users have trailingslash configured

## 2.54.7

### Patch Changes

- 7a2cd70: fix(core): schema viewer now renders in the correct location
- cbc8d2b: fix(core): fixed custom docs layout issues

## 2.54.6

### Patch Changes

- 6f2f4f9: fix(core): pagefind now includes the base config param

## 2.54.5

### Patch Changes

- 8c87054: Fix cross-platform path resolution for OpenAPI specs and schemas

  Addresses issues #1652 and #1644 by improving the path resolution logic in the `resolveProjectPath` function with full cross-platform compatibility. This fix ensures that paths starting with `../` are resolved correctly on Windows, macOS, and Linux systems.

  **Key improvements:**

  - Normalizes path separators (`/` and `\`) for cross-platform compatibility
  - Prevents `../` paths from incorrectly resolving outside the project directory
  - Fixes OpenAPI specifications and schemas failing to load after version 2.54.4
  - Maintains security boundaries while ensuring functionality across all operating systems

  This resolves the root cause that wasn't fully addressed in version 2.54.4, ensuring that both OpenAPI specifications and AsyncAPI specifications render correctly across all platforms.

## 2.54.4

### Patch Changes

- 2d563c9: fix(core): resolve SchemaViewer path resolution for relative paths

  Fixes SchemaViewer components failing to load schema files with paths starting with "../". The issue was caused by inconsistent path resolution logic in SchemaViewerRoot.astro.

  - Added resolveProjectPath function to handle "../" paths correctly
  - Updated getAbsoluteFilePathForAstroFile to use the new path resolution logic
  - SchemaViewerRoot.astro now uses resolveProjectPath for consistent path handling

## 2.54.3

### Patch Changes

- 3f99807: chore(core): updated astro
- 898e53f: fix(core): entities now render in services pages

## 2.54.2

### Patch Changes

- 6b1b554: fix(core): search no longer loads every result on load

## 2.54.1

### Patch Changes

- 44ac76f: fix(core): fixed pagefind output directory on build
- cba92ab: fix(core): fixed entity spelling on search modal

## 2.54.0

### Minor Changes

- 3944204: feat(core): update search to custom pagefind solution

## 2.53.1

### Patch Changes

- f811fb0: fix(core): fixed issue with scrolling on docs and nodegraphs

## 2.53.0

### Minor Changes

- c4074d0: feat(core): added ability to customize detail panels on all pages

## 2.52.0

### Minor Changes

- 6c7433e: feat(core): added ability to fetch schemas from a remote url

## 2.51.1

### Patch Changes

- 2622135: feat:(core): added ability to restrict which entities are shown on the EntityMap component

## 2.51.0

### Minor Changes

- 560c3a8: feat(core): updated ubiquitous language page, now renders subdomains …

## 2.50.3

### Patch Changes

- a14c3e8: feat(core): added customization (props) to nodegraphs and flow compon…
- 34d6bfa: fix(core): mermaid and plantuml now render in accordian

## 2.50.2

### Patch Changes

- 498b9e4: feat(core): dropdown cta for all resource pages are now shown by default

## 2.50.1

### Patch Changes

- 7f6da53: fix(core): fixed issue loading files in SSR mode

## 2.50.0

### Minor Changes

- fff1249: fix(core): fixed issue loading files in SSR mode

## 2.49.5

### Patch Changes

- 789a248: fix(core): fixed domain language explorer in SSR mode

## 2.49.4

### Patch Changes

- f9d22d8: feat(core): added edit links into resource pages

## 2.49.3

### Patch Changes

- 7130716: fix(core): no longer compress css

## 2.49.2

### Patch Changes

- 8b0ae38: fix(core): fixed broken sidebar styles on list view settings

## 2.49.1

### Patch Changes

- 9e0b525: feat(core): compressing build is now optional (again)

## 2.49.0

### Minor Changes

- 48de32d: feat(core): added domain entity map visualizer pages

## 2.48.5

### Patch Changes

- ab83e48: feat(core): compressing build is now optional

## 2.48.4

### Patch Changes

- 99a34cf: feat(core): added draft support for resources

## 2.48.3

### Patch Changes

- cf4f246: feat(core): added draft support for resources

## 2.48.2

### Patch Changes

- f0d88aa: feat(core): added environments switcher

## 2.48.1

### Patch Changes

- b77aa3b: fix(core): fixed list view sidebar scrolling to resources
- 49f794e: feat(core): added support for MDX snippets

## 2.48.0

### Minor Changes

- 49d8395: feat(core): added support for MDX snippets

### Patch Changes

- a35c5b2: feat(core): sidebar now has collapse buttons

## 2.47.1

### Patch Changes

- c7f7ca1: chore(core): updated width of services in architecture page

## 2.47.0

### Minor Changes

- 66edd2e: chore(core): refactor sidebar to reduce page weights

## 2.46.0

### Minor Changes

- 9ad51a1: feat(core): added support for plantuml code blocks

## 2.45.3

### Patch Changes

- d9b144e: feat(core): added ability to link to headings

## 2.45.2

### Patch Changes

- 79ec914: feat(core): added search and expand features to schema viewer

## 2.45.1

### Patch Changes

- 59d3275: chore(core): renamed new domain feature

## 2.45.0

### Minor Changes

- 537281e: feat(core): added domain integration visualizer

## 2.44.5

### Patch Changes

- 125f14d: fix(core): fixing type errors

## 2.44.4

### Patch Changes

- 3247596: feat(core): added node walkthroughs for flows
- 5a27960: feat(core): improved search, now searched by name and id

## 2.44.3

### Patch Changes

- 46600ff: fix(core): fix for schema viewer

## 2.44.2

### Patch Changes

- c42518e: fix(core): fixed path matching for middleware
- d4fd84a: fix(core): removed redundant error log

## 2.44.1

### Patch Changes

- 885bd94: feat(core): added search on visualizer

## 2.44.0

### Minor Changes

- e0d3efe: chore(core): added auth middleware for rbac

## 2.43.5

### Patch Changes

- e09594b: chore(core): updated astro versions

## 2.43.4

### Patch Changes

- a070530: chore(core): added feature logs

## 2.43.3

### Patch Changes

- c70e610: feat(core): added google authentication options

## 2.43.2

### Patch Changes

- 1bc6ee4: feat(core): added entra to auth providers

## 2.43.1

### Patch Changes

- 0dbdeae: feat(core): added auth0 to list of providers for auth

## 2.43.0

### Minor Changes

- 1b6c725: feat(core): added authentication and SSR options

## 2.42.10

### Patch Changes

- 3b5138c: fix(core): services and domains visualizers now read the channel type

## 2.42.9

### Patch Changes

- 6522f76: chore(core): added host configuration support for eventcatalog
- 650cd38: fix(core): added headers and tabs into openapi render

## 2.42.8

### Patch Changes

- 5f58157: feat(core): added new end point for producers and consumers
- ea92c89: feat(core): Added entities and ubquitous lang, and channels to llms txt

## 2.42.7

### Patch Changes

- de85086: feat(core): Added entities and ubquitous lang, and channels to llms txt

## 2.42.6

### Patch Changes

- 4c635fa: feat(core): added ability to turn off changelogs

## 2.42.5

### Patch Changes

- cb0c00a: fix(core): fixed issue with long list of messages on architecture page

## 2.42.4

### Patch Changes

- b8e0725: fix(core): fixed broken zindex for search on asyncapi page
- 2a5574b: fix(core): fixed a bug where schema viewer did not support ref definitions

## 2.42.3

### Patch Changes

- c04abcd: feat(core): added ability to remove minor branding
- 01d3db9: fix(core): deprecated dates can now be strings

## 2.42.2

### Patch Changes

- 2e4b4f1: fix(core): fix for broken visualizer

## 2.42.1

### Patch Changes

- ad4ece8: feat(core): added producers and consumers to channel docs

## 2.42.0

### Minor Changes

- 1b95c70: Allow channels to be displayed as a single node (Fix #989)

## 2.41.1

### Patch Changes

- 3d8df99: fix(core): fixed base url for llms txt endpoint

## 2.41.0

### Minor Changes

- ab7203c: feat(core): added schemas to AI features

## 2.40.1

### Patch Changes

- 3174cbd: fix(core): now hides glob loader warning in dev mode

## 2.40.0

### Minor Changes

- dc6a17c: feat(core): added subdomain folder support

## 2.39.2

### Patch Changes

- 0094562: feat(core): added ability to turn of visualizer per resource

## 2.39.1

### Patch Changes

- 7dcd349: fix(core): fixing badges for specification files and types

## 2.39.0

### Minor Changes

- e1578ae: feat(core): added support for multi spec files for services

## 2.38.1

### Patch Changes

- e3374f5: feat(core): version dropdown added to visualizer

## 2.38.0

### Minor Changes

- 7c6ad76: feat(core): added google and anthropic models to chat feature

### Patch Changes

- c23584e: fix(core): fix protocol icon nullability issue

## 2.37.4

### Patch Changes

- 186b308: feat(core) added azure messaging protocols

## 2.37.3

### Patch Changes

- c77bc89: feat(core): added ability to embed any nodegraph in your docs

## 2.37.2

### Patch Changes

- 394537f: feat(core): added ability to copy pages and schemas to clipboard

## 2.37.1

### Patch Changes

- 4c3cdd4: fix(core): fixed issue loading in custom landing pages

## 2.37.0

### Minor Changes

- 76464b3: feat(core): added ability for custom landing page for EventCatalog

## 2.36.1

### Patch Changes

- 0c0d378: feat(core): added new protocols for tibco

## 2.36.0

### Minor Changes

- 1042621: feat(core): added entity support to eventcatalog

## 2.35.10

### Patch Changes

- b67bd66: feat(core): badges now accept protocol icons

## 2.35.9

### Patch Changes

- bc5c9a3: fix(core): now loads the eventcatalog stylesheet

## 2.35.8

### Patch Changes

- e4482cc: feat(core): added openai embeddings model option for chat

## 2.35.7

### Patch Changes

- db73875: fix(core): added queries to mention box for chat

## 2.35.6

### Patch Changes

- e3c1b68: fix(core): fixed problem loading config in the chat feature

## 2.35.5

### Patch Changes

- 40336a4: chore(core): generate script now reads .env files
- 5e480cd: chore(core): removed redundant log

## 2.35.4

### Patch Changes

- 2e78817: fix(core): fixed start command for server catalogs

## 2.35.3

### Patch Changes

- d703b5f: feat(core): env file support and eventcatalog chat updates

## 2.35.2

### Patch Changes

- d52166b: fix(core): fixed redirect for the chat feature

## 2.35.1

### Patch Changes

- 51ac0a6: fix(core): style of sidebar labels
- 8db9242: fix(core): propagate vite error in eventcatalog build correctly

## 2.35.0

### Minor Changes

- 2cb0534: feat(core): added chat v2 - bring your own keys and server rendered EventCatalog

## 2.34.7

### Patch Changes

- e76317c: fix(core): embedding now works with scale plan

## 2.34.6

### Patch Changes

- 196e711: fix(core): add missing query badge
- 196098e: feat(core): added figjam component

## 2.34.5

### Patch Changes

- d77355c: feat(core): added support for drawio component

## 2.34.4

### Patch Changes

- e0765c4: feat(core): added support for lucid component

## 2.34.3

### Patch Changes

- 30ac1c7: chore(core): updated catalog sdk version
- 2f445b2: chore(core): updated astro version

## 2.34.2

### Patch Changes

- d0cfa4d: feat(core): allow flows to reference other flows

## 2.34.1

### Patch Changes

- 933bafd: feat(core): added support for subdomains

## 2.34.0

### Minor Changes

- 7d80063: feat(core): added support for subdomains

### Patch Changes

- fdd24d4: fix(core): consistent layout on User and Team pages
- a5bca18: fix(core): use the node label in `simple` mode too

## 2.33.12

### Patch Changes

- 39d9f70: fix(core): fix versions list in changelog

## 2.33.11

### Patch Changes

- 57a3879: fix(core): update to schema viewer to support more usecases

## 2.33.10

### Patch Changes

- cb0ce3b: feat(core): deprecation field now supports booleans

## 2.33.9

### Patch Changes

- 80ba8c5: feat(core): added ability to deprecate resources in eventcatalog

## 2.33.8

### Patch Changes

- ce4948d: feat(core): added customization to nodes in visualizer

## 2.33.7

### Patch Changes

- 9a51be2: fix(core): add colors for missing types in NodeGraph legend
- 8526a17: feat(core): added experimental api for catalog
- 3a7ca75: feat(core): added customization to nodes in visualizer

## 2.33.6

### Patch Changes

- 5dad823: fix(core): revert for 1340

## 2.33.5

### Patch Changes

- ba769ab: fix(core): astro loaders no longer read node_modules
- f8c762b: fix(core): visualizer no longer zoomes on moving nodes
- 1f3ed45: feat(core): added miro components to eventcatalog
- 8bca5dd: fix(core): changelogs now support EventCatalog components
- a047db9: feat(core): added miro components to eventcatalog

## 2.33.4

### Patch Changes

- 57dc25c: feat(core): added supported for nested custom docs
- 9c5893c: feat(core): added ability to add custom link in docs sidebar

## 2.33.3

### Patch Changes

- 59fae38: feat(core): fixes and improvements for ResourceLink
- d5270b6: fix(core): prevent icon shrinking in PillListFlat.tsx
- 7dfc047: feat(badges): enhance badge functionality with dynamic icons
- a6b5cb5: chore(core): updated astro
- 646f085: feat(core): added GRPC & ZMQ protocol to channels

## 2.33.2

### Patch Changes

- f1576ac: chore(core): replaced schema viewer with new one

## 2.33.1

### Patch Changes

- 23266b5: feat(core): added llms-txt support for custom docs
- 5f5e81f: feat(core): embed visualizer into custom docs

## 2.33.0

### Minor Changes

- ca07ee5: feat(core): updated custom pages logic

## 2.32.2

### Patch Changes

- fc29b52: feat(core): added new link components
- a384781: chore(core): updated astro

## 2.32.1

### Patch Changes

- edda4c3: fix(core): types for resource group

## 2.32.0

### Minor Changes

- aa2bda5: feat(core): added resource groups

## 2.31.5

### Patch Changes

- 36291f6: fix(core): fixed highlighting in custom docs and nested docs

## 2.31.4

### Patch Changes

- 18b7d57: fix(core): fixed missing types and removed redundant scroll code for doc pages

## 2.31.3

### Patch Changes

- 41798fb: feat(core): added next and previous to custom docs

## 2.31.2

### Patch Changes

- 8de6538: fix(core): custom-docs now show summaries

## 2.31.1

### Patch Changes

- 43488cb: fix:(core): fixed issue with missing docs in catalogs

## 2.31.0

### Minor Changes

- 145f3ba: feat(core): added custom documentation to eventcatalog

## 2.30.8

### Patch Changes

- 33b2dc3: feat(core): collapse everything except domains in TreeView
- 79f66a8: feat(core): improve search quality
- cd99bd5: feat(core): added sidebar to flow resource types and changelog support for flows

## 2.30.7

### Patch Changes

- 548580d: core(fix): update getCollection filter function to match `changelog.mdx`

## 2.30.6

### Patch Changes

- f9fe7a5: feat(core): added ability to add custom nodes in flows

## 2.30.5

### Patch Changes

- b59706f: fix(core): tabs now support optional title param

## 2.30.4

### Patch Changes

- ab46611: chore(core): updated astro versions

## 2.30.3

### Patch Changes

- 53a363a: fix(core): fixed render issue with large message names on architecture view

## 2.30.2

### Patch Changes

- 96e3403: fix(core): fixed custom pages/index.mdx not showing in eventcatalog

## 2.30.1

### Patch Changes

- 86a1ca3: feat(core): sidebar items can now be hidden
- cc9ba67: feat(core): added optional language prop for Schema component
- cc9ba67: feat(Schema): add optional language prop for code highlighting

## 2.30.0

### Minor Changes

- 34e3cce: feat(core): moving to astro glob loaders

## 2.29.4

### Patch Changes

- 6aec3b7: fix(core): rss pages now render OK with empty catalog

## 2.29.3

### Patch Changes

- d63ce45: feat(core): customize sidebar labels and badge for messages

## 2.29.2

### Patch Changes

- 9696f82: fix(core): Redirects to latest version now work correctly when basePath is used
- ba09ab6: fix(core): fixed issue with chat not working when config has path or url in it

## 2.29.1

### Patch Changes

- 9c94fdf: fix(core): fixed icon images which were broken when a base path was used

## 2.29.0

### Minor Changes

- 238db19: feat(core): replaced openapi renderer with new UI

## 2.28.3

### Patch Changes

- 14c748c: fix(core): fixed broken architecture pages when the trailing slash feature was enabled

## 2.28.2

### Patch Changes

- 6bfab57: fix(core): fixed ui issues with architecture in docs

## 2.28.1

### Patch Changes

- 1342032: fix(core): fixed styles in nav bar

## 2.28.0

### Minor Changes

- 5bb6579: feat(core): new nav type and new ui features for docs

### Patch Changes

- dcd6274: chore(core): updated landing page

## 2.27.0

### Minor Changes

- e408977: feat: new architecture pages and initial landing page for EventCatalog

### Patch Changes

- 661eee9: chore(core): added missing tests for url builder

## 2.26.1

### Patch Changes

- b5404ef: refactor(core): migrate `users`/`teams` to Astro new content layer API
- db9633f: fix(core): fixed broken link in AI instructions

## 2.26.0

### Minor Changes

- c787162: feat(core): added new message table component

## 2.25.1

### Patch Changes

- d84fa26: feat: add protocol check to tile component's href handling
- 11eac24: fix(core): fixed long edge labels for flows
- c7fac97: fix(core): fixed broken link on ai page
- a1ee7da: chore(core): updated astro versions

## 2.25.0

### Minor Changes

- 278b440: feat(core): added context menus to all nodes in visualizer

### Patch Changes

- 375b924: fix(core): remove empty index page to prevent blank docs page
- 470d62f: fix(core): improved `basePathname` selection in `getTreeView` for the sidebar

## 2.24.3

### Patch Changes

- a9aec83: feat(core): resources added to ai results
- 2ff4d7e: fix(core): changed default model for AI chat

## 2.24.2

### Patch Changes

- b45488f: fix(core): added browser checks for AI features
- 0d924f8: fix(plugin): moved the generated ai file location to public dir

## 2.24.1

### Patch Changes

- d8fdb7a: fix(plugin): moved the generated ai file location to public dir

## 2.24.0

### Minor Changes

- 5cc528e: feat(core): added new EventCatalog AI assistant

## 2.23.3

### Patch Changes

- bf92c1d: fix(core): fixed issue for new sidebar for windows

## 2.23.2

### Patch Changes

- a2db8df: fix(core): messages now rendered correctly on service table

## 2.23.1

### Patch Changes

- ec3039e: feat(core): added cli logs to let users know about updates
- 6501081: chore(core): updated astro version

## 2.23.0

### Minor Changes

- dc707bc: feat(core): added new sidebar type "tree_view". A new sidebar nav that matches your file system

## 2.22.0

### Minor Changes

- 6d967ee: feat(core): added support for llms.txt

## 2.21.5

### Patch Changes

- 5a7801c: chore(core): small ui improvements

## 2.21.4

### Patch Changes

- ee884df: chore(core): added backstage license checks to embed eventcatalog

## 2.21.3

### Patch Changes

- 49ede5c: chore(core): added backstage license checks to embed eventcatalog

## 2.21.2

### Patch Changes

- eec1f5a: chore(core): added catalog update version check

## 2.21.1

### Patch Changes

- e10da45: fix(core): rss feed now gets file dates from git

## 2.21.0

### Minor Changes

- 67ad29f: feat(core): added rss feed for all resources

### Patch Changes

- 85ed55a: chore(core): updated astro versions

## 2.20.3

### Patch Changes

- 22cf545: chore(core): removed redundant/duplicated package.json files for EventCatalog

## 2.20.2

### Patch Changes

- 3891571: fix(core): fixed map of users and teams to owned resources

## 2.20.1

### Patch Changes

- b2fa2ef: fix(core): removed hard coded static page for users

## 2.20.0

### Minor Changes

- 2e0a37e: feat(core): moved users away from docs into directory

## 2.19.9

### Patch Changes

- 577c781: feat(plugin): if apigateway schemas are empty the render-schema-viewe…

## 2.19.8

### Patch Changes

- 21524b3: feat(core): <SchemaViewer/> visibility can be controlled by schema it…

## 2.19.7

### Patch Changes

- e7a1cf9: fix(core): fixed issue with double scroll bars on spec pages

## 2.19.6

### Patch Changes

- 3211cad: refactor(core): reduced amount of data the discover table needs

## 2.19.5

### Patch Changes

- 3872726: chore(core): removed css dependency on spotlight

## 2.19.4

### Patch Changes

- 0d035f5: feat(core): users can now filter by latest version of resources on the discover page
- c8f86b7: fix(core): fixed dependencies frontmatter quoting when values would be interpreted as non-scalar
- 8955521: chore(core): updated expressive code plugin for astro
- 63b4bec: feat(core): changelog collapsed lines simplified

## 2.19.3

### Patch Changes

- 7ffbf6f: chore(core): setup pnpm on the project

## 2.19.2

### Patch Changes

- 0dda8b3: fix(core): removed cache from `getMessages` function as child functions already cache
- be3a5c1: fix(core): fixed issue where changelog page would show the wrong information

## 2.19.1

### Patch Changes

- 166b0ed: fix(core): ubiquitous language pages now render without any data
- 475f2b0: fix(core): use slug for changelog matching
- 1915b3e: fix(core): refactored how versions are sorted across the catalog

## 2.19.0

### Minor Changes

- 5f8dbfe: feat(core): updated astro and also added ubiquitous lang page support

### Patch Changes

- 00f9c2c: fix(core): added ability to sort by semver and numbers
- 4a710a5: fix(core): fixed the tab component rendering issues on load of page
- 04ab91d: fix(core): fixed issue with teams/owners not showing in the UI

## 2.18.7

### Patch Changes

- f4e8985: fix(core): visualizer now defaults to correct messages
- 73b80ae: fix(core): ubiquitous-language matching by domains, also astro upgrade to 5.1.x

## 2.18.6

### Patch Changes

- 1a9b102: fix(core): fixed matching for ubiquitous lang
- efad265: feat(core): added kinesis protocol to channels

## 2.18.5

### Patch Changes

- a60e94f: feat(core): resources across eventcatalog are now ordered by name
- 12bbcaa: feat(core) enabled remark-gfm enabling tables in markdown

## 2.18.4

### Patch Changes

- eb01981: fix(core): fixed issue with version ordering now uses semver

## 2.18.3

### Patch Changes

- c8f1847: fix(core): fixing cache issues on build

## 2.18.2

### Patch Changes

- 6f5746b: fix(core): ubiquitous lang now renders on domains

## 2.18.1

### Patch Changes

- 2a0592e: feat(core): added icons packs for mermaid diagrams

## 2.18.0

### Minor Changes

- 972478d: feat(core): added ability to specify dependencies for catalogs

## 2.17.3

### Patch Changes

- f0d68f4: chore(core): updated mermaid to v11

## 2.17.2

### Patch Changes

- 9f960c8: chore(core): cache data between build generation and added script to generate large catalogs
- 9a61833: fix(core): fixed broken context map link in sidebar

## 2.17.1

### Patch Changes

- 0c2f681: chore(core): removed --root and --port flags from astro preview command
- fb6c0f2: feat(core): markdown files now support comments

## 2.17.0

### Minor Changes

- 8746d32: chore(core): update to astro 5

## 2.16.6

### Patch Changes

- f73eb3d: feat(core): added admonitions using markdown

## 2.16.5

### Patch Changes

- 45da645: feat(core): forward extra args to astro cli via `--`
- 46545ee: feat(core): added new <Tabs> component

## 2.16.4

### Patch Changes

- 44ad73d: fix(core): fixed small fontsizes for mermaid diagrams

## 2.16.3

### Patch Changes

- 9c84f9c: feat(core): added inital version of the domain map to visualizer

## 2.16.2

### Patch Changes

- fb2b5c3: chore(core): removed changelog
- 7559d42: chore(core): revert commit for workspaces

## 2.16.1

### Patch Changes

- a907d96: feat(core): added ubiquitous language support
- ff449d7: feat(core): added ability to filter by badges

## 2.16.0

### Minor Changes

- ccd3a5a: feat(core): added ubiquitous language support

### Patch Changes

- 18b6478: feat(core): added ability to zoom out even further in visualizer
- ec7c16c: fix(core): fixed issue rendering animated nodes with flow diagrams
- dea456a: feat(core): services in the discover table now shows expandable sections
- e87bb9b: feat(core): sidebar collapsed states now persisted between page loads
- 38e6165: feat(core): schema viewer now renders yaml files

## 2.15.0

### Minor Changes

- 8e95677: chore(core): refactor to code base moving files to new src directory
- e260995: chore(core): refactor project files and folders

### Patch Changes

- 920be57: feat(core): added ability to turn channels on/off

## 2.14.3

### Patch Changes

- eb2c620: feat(core): added support to teams chat url in users and teams pages
- 95ed136: feat(core): added support for rendering avro schema formats in AsyncApi page

## 2.14.2

### Patch Changes

- bb4d278: fix(core): fixed styles for links in the step component

## 2.14.1

### Patch Changes

- a904248: Revert "fix/service-node-graph-metadata (#964)"

## 2.14.0

### Minor Changes

- 536511e: chore(core): refactor core logic to simplify the code

## 2.13.4

### Patch Changes

- 2ad9561: fix(core): fixed issues with node graphs for services and metadata in the nodes

## 2.13.3

### Patch Changes

- b893559: fix(core): fixed issue with styling of schema files

## 2.13.2

### Patch Changes

- 1c79a5f: chore(core): moved types deps to dev deps

## 2.13.1

### Patch Changes

- 240a9d3: fix(core): fixed channel information component

## 2.13.0

### Minor Changes

- 003c1f2: feat(core): adding channels to eventcatalog

## 2.12.3

### Patch Changes

- d0d13c9: chore(core): fixing z-index issue with the header nav and removing the max-width

## 2.12.2

### Patch Changes

- 93e224c: fix(core): custom defined landing page for docs now render on docs tab

## 2.12.1

### Patch Changes

- a57282e: fix(core): new property for AsyncAPI rendering
- d739d7b: fix(core): changelog buttons now render the correct changelog

## 2.12.0

### Minor Changes

- a136d50: feat(core): services can now send and receive the same messages in vis…

## 2.11.7

### Patch Changes

- 159e2d4: feat(core): added ability to embed discovery table

## 2.11.6

### Patch Changes

- 9a531d2: feat(core): added ability to embed discovery table
- 2352fc0: feat(core): added ability to embed catalog pages
- 112f735: feat(core): added ability to embed visualiser without footers

## 2.11.5

### Patch Changes

- 61e5cf1: fix(core): fixed outdir to output to users directory now
- 6e88fcf: chore(core): moved some GitHub CI/CD to pnpm
- b29d4f9: chore(core): removed code that copies over files twice to users catalog.
- a283534: fix(docs): remove blank space from the version tag

## 2.11.4

### Patch Changes

- 7749acd: feat(core): added support for outDir

## 2.11.3

### Patch Changes

- 5442d40: fix(core): counters on homepage only include latest versions

## 2.11.2

### Patch Changes

- 48d61f3: feat(core): added repo support for all resources

## 2.11.1

### Patch Changes

- 214f164: chore(core): minor changes to ui

## 2.11.0

### Minor Changes

- 597dcf2: feat(core): UI improvements to EventCatalog

## 2.10.1

### Patch Changes

- e2c99e7: fix(core): fixed issue adding additional properties to users frontmatter on build

## 2.10.0

### Minor Changes

- aa2090b: feat(core): added support for query message types/resources

## 2.9.1

### Patch Changes

- 5fa9228: fix(core): moving rimraf to dep of project

## 2.9.0

### Minor Changes

- 70d27a7: feat(core): support nested folder structures for domains, services and messages

## 2.8.12

### Patch Changes

- e7cb5d7: chore(core): added astro file path to resources

## 2.8.11

### Patch Changes

- b1912da: fix(core): fixed rapi-docs for large openapi files

## 2.8.10

### Patch Changes

- 2f4b7af: fix(core): fixed issue with using tmp directories

## 2.8.9

### Patch Changes

- 4e0823d: fix(core): fixed issue with importing users package json files

## 2.8.8

### Patch Changes

- 3d3f56e: chore(core): changed the way eventcatalog file is now imported into the project

## 2.8.7

### Patch Changes

- ce04693: fix(core): fixed visualization node graph for domains, reduced overlapping

## 2.8.6

### Patch Changes

- b4c49ef: feat(core): added links to the landing page and fixed resource counter values

## 2.8.5

### Patch Changes

- db41392: fix(core): flows now work with latest semver for services
- 8376da8: chore(core): fixed url builder for server/client components

## 2.8.4

### Patch Changes

- 95ca9aa: chore(core): removed type checks for consuming catalogs

## 2.8.3

### Patch Changes

- d07a946: chore(core): updated astro versions

## 2.8.2

### Patch Changes

- 591e06f: chore(core): fixed css issues with badges on pages

## 2.8.1

### Patch Changes

- 16c6a28: feat(core): added api path and http verb in openapi viewer
- c8118b7: fix(core): downloading images in visualizer now shows the whole diagram

## 2.8.0

### Minor Changes

- 6f882b3: feat(core): added ability to focus nodes in the node graph on visualiser
- dddb730: feat(core): added basic theming support for colors

## 2.7.16

### Patch Changes

- 4d15fdf: fix(core): fixed windows issue for fetching config files

## 2.7.15

### Patch Changes

- 7e63592: fix(core): user ownership on resources within a team

## 2.7.14

### Patch Changes

- c45ebd0: feat(core): added new steps component

## 2.7.13

### Patch Changes

- 6268155: feat(core): new styles added to header and docs sidebar

## 2.7.12

### Patch Changes

- 3016b7f: feat(core): added tile MDX components

## 2.7.11

### Patch Changes

- b106e34: chore(core): added logs for builds

## 2.7.10

### Patch Changes

- d4e2013: chore(core): added ability to check and add properties on users catal…

## 2.7.9

### Patch Changes

- 4cad2eb: fix(core): fixing generate command (again)

## 2.7.8

### Patch Changes

- c67052f: fix(core): fixed generate command

## 2.7.7

### Patch Changes

- f699aed: feat(core): added utils to read and write catalog files

## 2.7.6

### Patch Changes

- bb7333d: feat(core): added protobuf support for auto diffs

## 2.7.5

### Patch Changes

- fde6544: chore(core): updated astro versions

## 2.7.4

### Patch Changes

- 0189ebb: fix(core): ignore trailing slash for icons

## 2.7.3

### Patch Changes

- 1c56b8d: feat(core): added automatic diffs for changelogs for json, yml and avro files

## 2.7.2

### Patch Changes

- ac64dc4: fix(core): only generate discover page for each collection

## 2.7.1

### Patch Changes

- 29ccffc: fix(core): fixed changelogs path matching

## 2.7.0

### Minor Changes

- 515b01f: feat(core): added ability to full screen visuals, new icons for messages and new landing page

## 2.6.4

### Patch Changes

- 0459eec: chore(core): fixed styled for openapi pages

## 2.6.3

### Patch Changes

- d35846b: chore(core): refactored the way pages are rendered reducing code

## 2.6.2

### Patch Changes

- 498f58c: fix(core): generate command now removes any tmp files required for ge…

## 2.6.1

### Patch Changes

- 4aecf6a: fix(core): fixed broken images for specifications on the service page

## 2.6.0

### Minor Changes

- 76bebd7: feat(core): added AsyncAPI pages and new specifications frontmatter api. Deprecated the AsyncAPI and OpenAPI MDX components

## 2.5.5

### Patch Changes

- 2b84b47: fix(core): moved node graphs to only load on client fixing the invalid hook call warning

## 2.5.4

### Patch Changes

- b6052d9: fix(core): added client side url builder

## 2.5.3

### Patch Changes

- a7f1bd0: fix(core): fixed generate script for plugins

## 2.5.2

### Patch Changes

- deacd55: fix(core): can now add producers/consumers without required version number or latest or undefined
- 2d8ef10: fix(core): homepage redirect status code from permanent to temporary

## 2.5.1

### Patch Changes

- 2bbccf8: feat(core): added new MDX component for Flows

## 2.5.0

### Minor Changes

- 067fd89: feat(core): added flows to eventcatalog
- c336807: feat(core): only latest versions are now shown in visualizer
- 20c2cba: fix(core): fixing search not working after builds
- 7476fa6: fix(core): nodegraphs for domains now work with semver versions
- 737380a: feat(core): added ability to see how many domains a team and users own
- a1490d3: chore(core): updated astro versions
  feat(core): visuzlier arrows stroke width increased
- 58d6a2d: chore(core): fixing default for flows

## 2.4.0

### Minor Changes

- 3a4b8ec: feat(c0re): add semantic version support, referencing services or messages can now be done with semver

## 2.3.4

### Patch Changes

- a99057e: feat(core): added ability to drag nodes in visualizer

## 2.3.3

### Patch Changes

- dad4df7: fix(core): visualiser now truncates labels on sidebar

## 2.3.2

### Patch Changes

- 90c9219: feat(core): added page redirect to latest version when going to /{resource/{id}

## 2.3.1

### Patch Changes

- 0de35d9: fix(core): vitest no longer added to the npm package

## 2.3.0

### Minor Changes

- d662cb1: feat(core): added custom component support for eventcatalog

## 2.2.7

### Patch Changes

- d7148fa: chore(core): fixed long labels on the documentation sidebar

## 2.2.6

### Patch Changes

- 50a43e0: core(fix): removed forward slash before # to prevent double trailing slash
- 8104078: chore(core): added windows tests and fixed watcher to work with changelogs files on windows

## 2.2.5

### Patch Changes

- edd58a6: fix(core): enforce the leading slash to the logo
- 269aef9: fix(core): fixed url paths for EC assets

## 2.2.4

### Patch Changes

- 34fa215: fix(core): now word wrapping code blocks by default in markdown files so not to break the layout of the page

## 2.2.3

### Patch Changes

- ea7302b: fix(core): fixed changelog urls on resource pages

## 2.2.2

### Patch Changes

- 5ec8513: chore(core): added new footer component to tidy up code
- 7a0e839: fix(core): added defaults for no pages in catalog

## 2.2.1

### Patch Changes

- abac0a7: fix(core): fixed urls on changelogs

## 2.2.0

### Minor Changes

- 9b92648: feat(core): added changelog support for domains, services and messages

## 2.1.0

### Minor Changes

- 35fa4a3: feat(core): added ability to customize the landing page

## 2.0.31

### Patch Changes

- c4f6f40: fix(core): discover table width now fixed on long summarys

## 2.0.30

### Patch Changes

- 32f93a9: fix(core): running eventcatalog on windows (cross-compatibility between operational systems)
- 956dd32: fix(core): updated service list to render with with name rather than id
- 6580ff2: fix(core): fixed missing base in redirect target

## 2.0.29

### Patch Changes

- 83d76b7: fix(core): fixed the json schema viewer require issues

## 2.0.28

### Patch Changes

- 0bad036: feat(core): added beta version of generators

## 2.0.27

### Patch Changes

- c6da224: feat(core): added ability to configure landing page

## 2.0.26

### Patch Changes

- 3dc05d8: fix(core): fixed search, now set output path on build

## 2.0.25

### Patch Changes

- 109ce19: feat(core): added optimize flag to make eventcatalog work with large catalogs

## 2.0.24

### Patch Changes

- db66733: fix(core): favicon having invalid url with default base url configuration
- 26a4a37: fix perf issues for discover pages in build step
- f29d718: fix(core): sidebar configuration for section visibility is now optional
- 3426ea8: fix(core): temp fix for domains for users

## 2.0.23

### Patch Changes

- 66a764c: fix(core: fixed additional ts errors)

## 2.0.22

### Patch Changes

- 58a02a1: chore(core): removed console logs

## 2.0.21

### Patch Changes

- 22e4b6d: fix(core): fixed issues with styling

## 2.0.20

### Patch Changes

- 5de772b: fix(core): fixed typescript errors

## 2.0.19

### Patch Changes

- 4be2512: feat(core): added ability to configure port on EventCatlog

## 2.0.18

### Patch Changes

- 209e428: fix(core): fixed domain nav bar in discovery page

## 2.0.17

### Patch Changes

- 6337769: feat(core): added ability to customise header text and logo

## 2.0.16

### Patch Changes

- cae7c0a: fix(core): added missing urls for slash support

## 2.0.15

### Patch Changes

- 73a40b4: fix(core): added support for trailingSlash in the EventCatalog types.

## 2.0.14

### Patch Changes

- 9d61581: feat(core): added support for base url and slashes

## 2.0.13

### Patch Changes

- 1e4c805: feat(core): Adding <SchemaViewer /> component

## 2.0.12

### Patch Changes

- 18f1c3d: fix(core): fixed start and preview commands

## 2.0.11

### Patch Changes

- 45ea9f6: feat(core): added types file for eventcatalog.config.js

## 2.0.10

### Patch Changes

- 62422dd: fix to build
- 1c42b9f: feat(core): added ability to hide resources in sidebar

## 2.0.9

### Patch Changes

- d4916a0: fix(core): configure width for nodes in visualiser (#560)

## 2.0.8

### Patch Changes

- 5bde1d4: feat(core): versions now show as a dropdown

## 2.0.7

### Patch Changes

- b82d79e: feat(core): Renders names for services side bars and also links to services from domains fixed

## 2.0.6

### Patch Changes

- c098f12: fix(core): hydrate content before building

## 2.0.5

### Patch Changes

- 4410826: feat(core): adding preview and start commands to eventcatalog

## 2.0.4

### Patch Changes

- 00def6d: bug(core): now loads /docs when going to /

## 2.0.3

### Patch Changes

- dc89208: fix(core): core folder now copied on buld

## 2.0.2

### Patch Changes

- a4bfa8b: chore(core): update the project url to the github org

## 2.0.1

### Patch Changes

- 20aa425: chore(misc): Testing the release of EventCatalog

## 2.0.0

New version launched of EventCatalog with major changes.

## 1.2.7

### Patch Changes

- [`65aa33d`](https://github.com/boyney123/eventcatalog/commit/65aa33d618b9f415768554bb85a926c1f1913698) [#510](https://github.com/boyney123/eventcatalog/pull/510) Thanks [@boyney123](https://github.com/boyney123)! - Update mermaid version to latest

## 1.2.6

### Patch Changes

- [`1fce9a2`](https://github.com/boyney123/eventcatalog/commit/1fce9a298ff1820056fcbc4dc75cfd6f18535f60) [#499](https://github.com/boyney123/eventcatalog/pull/499) Thanks [@marciovmartins](https://github.com/marciovmartins)! - feat: add search via query parameter for events, services and domains (#498)

## 1.2.5

### Patch Changes

- [`56b9f0d`](https://github.com/boyney123/eventcatalog/commit/56b9f0daefde6cba75b68c4a5a33742376b540dd) [#485](https://github.com/boyney123/eventcatalog/pull/485) Thanks [@dreglad](https://github.com/dreglad)! - fix: (#484) ensure link exists before opening link in visualizer

- [`56b9f0d`](https://github.com/boyney123/eventcatalog/commit/56b9f0daefde6cba75b68c4a5a33742376b540dd) [#485](https://github.com/boyney123/eventcatalog/pull/485) Thanks [@dreglad](https://github.com/dreglad)! - fix: (#484) ensure link exists before opening link in visualizer.

## 1.2.4

### Patch Changes

- [`821a1a7`](https://github.com/boyney123/eventcatalog/commit/821a1a7553dbfebb6793923d1e49a81fee27826d) [#482](https://github.com/boyney123/eventcatalog/pull/482) Thanks [@WaYdotNET](https://github.com/WaYdotNET)! - fix: visualization of asyncapi: 3.0.0 file

## 1.2.3

### Patch Changes

- [`c2faad3`](https://github.com/boyney123/eventcatalog/commit/c2faad32c756589f4e11e82b7a5b659257e6b98b) [#480](https://github.com/boyney123/eventcatalog/pull/480) Thanks [@boyney123](https://github.com/boyney123)! - fix: bug when copy styles over

## 1.2.2

### Patch Changes

- [`e8846cb`](https://github.com/boyney123/eventcatalog/commit/e8846cb66620581e6cc33a0c8d36ddac912c78b9) [#477](https://github.com/boyney123/eventcatalog/pull/477) Thanks [@boyney123](https://github.com/boyney123)! - feat - fixing copy over

## 1.2.1

### Patch Changes

- [`65a46b1`](https://github.com/boyney123/eventcatalog/commit/65a46b1ecea14837f9cbfa5e66ba3b369f36646a) [#475](https://github.com/boyney123/eventcatalog/pull/475) Thanks [@boyney123](https://github.com/boyney123)! - feat - copy over styles on dev and build

## 1.2.0

### Minor Changes

- [`59fc853`](https://github.com/boyney123/eventcatalog/commit/59fc853878b1e3c5413f7c6fd5bf982b30165693) [#473](https://github.com/boyney123/eventcatalog/pull/473) Thanks [@boyney123](https://github.com/boyney123)! - feat - added ability to add css overrides

## 1.1.2

### Patch Changes

- [`b08f273`](https://github.com/boyney123/eventcatalog/commit/b08f2733b8f6cfea8b89e0708f3ad88bc2e9903f) [#470](https://github.com/boyney123/eventcatalog/pull/470) Thanks [@boyney123](https://github.com/boyney123)! - fix - fixed build with swagger version

## 1.1.1

### Patch Changes

- [`7eb8c93`](https://github.com/boyney123/eventcatalog/commit/7eb8c93a2f13088e45c725dc18699e4f66bdf2c5) [#462](https://github.com/boyney123/eventcatalog/pull/462) Thanks [@boyney123](https://github.com/boyney123)! - fix - copy config file on build

## 1.1.0

### Minor Changes

- [`4b34273`](https://github.com/boyney123/eventcatalog/commit/4b34273931e141a651c0a56e1bc6fba5543869eb) [#447](https://github.com/boyney123/eventcatalog/pull/447) Thanks [@rberger](https://github.com/rberger)! - Force the dependency trim to be version 0.0.3 with a resolution to eliminate a high vulnerability

## 1.0.7

### Patch Changes

- [`63abb59`](https://github.com/boyney123/eventcatalog/commit/63abb596bb2a63caad6349d93b201bac01434f79) [#445](https://github.com/boyney123/eventcatalog/pull/445) Thanks [@boyney123](https://github.com/boyney123)! - fix- build for typescript and react types

## 1.0.6

### Patch Changes

- [`fc2dcd5`](https://github.com/boyney123/eventcatalog/commit/fc2dcd5acc09ea8e03e796537e6b8597f08d5546) [#440](https://github.com/boyney123/eventcatalog/pull/440) Thanks [@rtoro](https://github.com/rtoro)! - feat - added new page for users

## 1.0.5

### Patch Changes

- [`4834e9f`](https://github.com/boyney123/eventcatalog/commit/4834e9f4d1761615e7e5d4740e98c66c00fdc99e) [#438](https://github.com/boyney123/eventcatalog/pull/438) Thanks [@boyney123](https://github.com/boyney123)! - fix: set key on rendered serices, no longer duplicates them

## 1.0.4

### Patch Changes

- [`40a6221`](https://github.com/boyney123/eventcatalog/commit/40a62216f4d9a2d4bfba525bd1f9c92cbd63ecdb) [#414](https://github.com/boyney123/eventcatalog/pull/414) Thanks [@pebbz](https://github.com/pebbz)! - chore(core) - FIX-408 - upgrade typescript

## 1.0.3

### Patch Changes

- [`9476d74`](https://github.com/boyney123/eventcatalog/commit/9476d74af8fc3af8f1aaceb4e6def77e61c5e17f) [#428](https://github.com/boyney123/eventcatalog/pull/428) Thanks [@jlee-spt](https://github.com/jlee-spt)! - feat: Allow fetching of remote asyncapi docs

## 1.0.2

### Patch Changes

- [`69298ce`](https://github.com/boyney123/eventcatalog/commit/69298ce8b46b77c2662ab789af7c00295cb7fe06) [#432](https://github.com/boyney123/eventcatalog/pull/432) Thanks [@boyney123](https://github.com/boyney123)! - chore - locking down Asyncapi version

- [`bfdd189`](https://github.com/boyney123/eventcatalog/commit/bfdd18917d3ec4e51a78dd6c4c93c445e6430e67) [#431](https://github.com/boyney123/eventcatalog/pull/431) Thanks [@jslim](https://github.com/jslim)! - Chore: including fs false by default

## 1.0.1

### Patch Changes

- [`a83e9e5`](https://github.com/boyney123/eventcatalog/commit/a83e9e5e7922689b6ac3326c680a84b9ce582c2a) [#415](https://github.com/boyney123/eventcatalog/pull/415) Thanks [@rafaelrenanpacheco](https://github.com/rafaelrenanpacheco)! - feat: sort sidebar filters

## 1.0.0

### Major Changes

- [`24634aa`](https://github.com/boyney123/eventcatalog/commit/24634aa00d14c05b56cf9fd6e5e7e7dcdd943b07) [#409](https://github.com/boyney123/eventcatalog/pull/409) Thanks [@pebbz](https://github.com/pebbz)! - FIX-276 - Fix bug 276 by upgrading packages

## 0.6.12

### Patch Changes

- [`3bf1979`](https://github.com/boyney123/eventcatalog/commit/3bf19799880cb379e8fbea1bf4cdc40b0c7be7b1) [#400](https://github.com/boyney123/eventcatalog/pull/400) Thanks [@boyney123](https://github.com/boyney123)! - feat- allow props to be used in openAPI components

## 0.6.11

### Patch Changes

- [`21c6260`](https://github.com/boyney123/eventcatalog/commit/21c6260b04bd849f93c11a571c6a6c9b55501911) [#397](https://github.com/boyney123/eventcatalog/pull/397) Thanks [@boyney123](https://github.com/boyney123)! - feta - Adding support for OpenAPI files in events.

## 0.6.10

### Patch Changes

- [`97c0da5`](https://github.com/boyney123/eventcatalog/commit/97c0da5c2976f024286f7760cd688e93b9c53701) [#340](https://github.com/boyney123/eventcatalog/pull/340) Thanks [@michelgrootjans](https://github.com/michelgrootjans)! - - feat - added ability to show node graphs on the event and service overview pages.

## 0.6.9

### Patch Changes

- [`264b6c8`](https://github.com/boyney123/eventcatalog/commit/264b6c8525e59c76bc28bec11d093c5740cf73bf) [#328](https://github.com/boyney123/eventcatalog/pull/328) Thanks [@dremonkey](https://github.com/dremonkey)! - fix: support spaces in projectDIR path

## 0.6.8

### Patch Changes

- [`78945be`](https://github.com/boyney123/eventcatalog/commit/78945be651c48e9194794eff4a73566cb8a045b4) [#360](https://github.com/boyney123/eventcatalog/pull/360) Thanks [@boyney123](https://github.com/boyney123)! - (fix) - fixing 404 issues with domain page

## 0.6.7

### Patch Changes

- [`a93ab13`](https://github.com/boyney123/eventcatalog/commit/a93ab13bf939d8ebdfc771cc6fff23167420a403) [#350](https://github.com/boyney123/eventcatalog/pull/350) Thanks [@ldiego73](https://github.com/ldiego73)! - fix to correctly display the user when there are no events associated with a domain.

- [`a93ab13`](https://github.com/boyney123/eventcatalog/commit/a93ab13bf939d8ebdfc771cc6fff23167420a403) [#350](https://github.com/boyney123/eventcatalog/pull/350) Thanks [@ldiego73](https://github.com/ldiego73)! - fix: correct display of users in domain

## 0.6.6

### Patch Changes

- [`c8b765b`](https://github.com/boyney123/eventcatalog/commit/c8b765b62446097781fd650675b04fe1d4daa287) [#354](https://github.com/boyney123/eventcatalog/pull/354) Thanks [@rafaelrenanpacheco](https://github.com/rafaelrenanpacheco)! - feat: add event tags

## 0.6.5

### Patch Changes

- [`b63773b`](https://github.com/boyney123/eventcatalog/commit/b63773bbb774a1bbf518f3dd0195bba6c09687cd) [#348](https://github.com/boyney123/eventcatalog/pull/348) Thanks [@boyney123](https://github.com/boyney123)! - fix for 260 - nodegraphs used over mermaid graphs when writing to eve…

## 0.6.4

### Patch Changes

- [`adeda51`](https://github.com/boyney123/eventcatalog/commit/adeda51f7f1f5c375e0b54248ac33d4dd2476054) Thanks [@boyney123](https://github.com/boyney123)! - OpenAPI component now supports remote spec files.

## 0.6.3

### Patch Changes

- [`16e792e`](https://github.com/boyney123/eventcatalog/commit/16e792ea72ed524ac80108754a16f655ec6a2a91) [#336](https://github.com/boyney123/eventcatalog/pull/336) Thanks [@boyney123](https://github.com/boyney123)! - adding fix for 324 - domains with services edit link now correct

## 0.6.2

### Patch Changes

- [`8f72480`](https://github.com/boyney123/eventcatalog/commit/8f724804873317940d62b2887aa8f54ced430260) [#330](https://github.com/boyney123/eventcatalog/pull/330) Thanks [@michelgrootjans](https://github.com/michelgrootjans)! - Fix to the 3D node graph

## 0.6.1

### Patch Changes

- [`9315416`](https://github.com/boyney123/eventcatalog/commit/931541626315a753d630593083e2f1f87c7c51cc) [#320](https://github.com/boyney123/eventcatalog/pull/320) Thanks [@mikaelvesavuori](https://github.com/mikaelvesavuori)! - Mermaid component not working

## 0.6.0

### Minor Changes

- [`34358f5`](https://github.com/boyney123/eventcatalog/commit/34358f5b55fa58a8502a81ed44fb9c4b1901bdd2) [#314](https://github.com/boyney123/eventcatalog/pull/314) Thanks [@martzcodes](https://github.com/martzcodes)! - Feature: Add Badge Filtering to Domains, Events, and Services

## 0.5.2

### Patch Changes

- [`7372407`](https://github.com/boyney123/eventcatalog/commit/73724077d528d48d16bfffaa97231e7f63e3903f) [#312](https://github.com/boyney123/eventcatalog/pull/312) Thanks [@boyney123](https://github.com/boyney123)! - fix version for spotlight

## 0.5.1

### Patch Changes

- [`8419a50`](https://github.com/boyney123/eventcatalog/commit/8419a506c7ffa686fb474235474261462949f888) [#308](https://github.com/boyney123/eventcatalog/pull/308) Thanks [@boyney123](https://github.com/boyney123)! - chore: updating to minify files and change cdn for font-awesome

## 0.5.0

### Minor Changes

- [`a790134`](https://github.com/boyney123/eventcatalog/commit/a7901349fc12efce430f5aeda87d5befb03bd628) [#303](https://github.com/boyney123/eventcatalog/pull/303) Thanks [@dpwdec](https://github.com/dpwdec)! - feat: added new badges for event, services and domains

## 0.4.0

### Minor Changes

- [`cda7105`](https://github.com/boyney123/eventcatalog/commit/cda7105b03e5d5aa6fc9451552cc89c1e88e8859) [#304](https://github.com/boyney123/eventcatalog/pull/304) Thanks [@lcsbltm](https://github.com/lcsbltm)! - feat: added support for asyncapi file in service directory. Now supports new AsyncAPI MDX component.

## 0.3.4

### Patch Changes

- [`390f0a1`](https://github.com/boyney123/eventcatalog/commit/390f0a103ca011afbb7611f88f69daf06a930bd5) [#297](https://github.com/boyney123/eventcatalog/pull/297) Thanks [@boyney123](https://github.com/boyney123)! - fix - autoprefix warning in console

## 0.3.3

### Patch Changes

- [`1e30f43`](https://github.com/boyney123/eventcatalog/commit/1e30f439364143022bac7094e06bfbed11e51af9) [#295](https://github.com/boyney123/eventcatalog/pull/295) Thanks [@boyney123](https://github.com/boyney123)! - chore - update mermaid package

## 0.3.2

### Patch Changes

- [`d7368d0`](https://github.com/boyney123/eventcatalog/commit/d7368d0a5dec261e99b3f556af4c90572d4bb38c) [#293](https://github.com/boyney123/eventcatalog/pull/293) Thanks [@boyney123](https://github.com/boyney123)! - fix - allow button configuration on the homescreen

## 0.3.1

### Patch Changes

- [`8ccc733`](https://github.com/boyney123/eventcatalog/commit/8ccc733c69b7b262c6d1d9751d331a101719de42) [#291](https://github.com/boyney123/eventcatalog/pull/291) Thanks [@boyney123](https://github.com/boyney123)! - fix - overflow issues with too many examples in the Examples MDX comp…

## 0.3.0

### Minor Changes

- [`93db111`](https://github.com/boyney123/eventcatalog/commit/93db11169279435a762a8098c2f50014a5698504) [#286](https://github.com/boyney123/eventcatalog/pull/286) Thanks [@boyney123](https://github.com/boyney123)! - feat - users can now edit header links

## 0.2.20

### Patch Changes

- [`3ca978a`](https://github.com/boyney123/eventcatalog/commit/3ca978a5fd16267f3479d67c54fa0f8007f94dc9) [#281](https://github.com/boyney123/eventcatalog/pull/281) Thanks [@dytyniuk](https://github.com/dytyniuk)! - Fix a broken link behind View in Visualiser button on the Event Details page

## 0.2.19

### Patch Changes

- [`6848067`](https://github.com/boyney123/eventcatalog/commit/68480677ed079bb73c0b8e19f60e15abb3aff707) [#264](https://github.com/boyney123/eventcatalog/pull/264) Thanks [@rtoro](https://github.com/rtoro)! - feat: adding search box into service page

## 0.2.18

### Patch Changes

- [`602f726`](https://github.com/boyney123/eventcatalog/commit/602f72693f9b4f3f9dd9838dd8cad2da6c4ff6a2) [#254](https://github.com/boyney123/eventcatalog/pull/254) Thanks [@drub0y](https://github.com/drub0y)! - fix(core): Fixes getEditUrl to build URLs w/URL vs just path.join

## 0.2.17

### Patch Changes

- [`c5330cd`](https://github.com/boyney123/eventcatalog/commit/c5330cd9776de26389271a2bd7b0c589a59b0982) [#265](https://github.com/boyney123/eventcatalog/pull/265) Thanks [@boyney123](https://github.com/boyney123)! - fix: fixing small padding issues on various pages

## 0.2.16

### Patch Changes

- [`6ffc4af`](https://github.com/boyney123/eventcatalog/commit/6ffc4afe7059b98c02b496349ca624c9b672dbcb) [#261](https://github.com/boyney123/eventcatalog/pull/261) Thanks [@boyney123](https://github.com/boyney123)! - fix(core): Fixes node domain service/event linking

## 0.2.15

### Patch Changes

- [`c5cb51f`](https://github.com/boyney123/eventcatalog/commit/c5cb51f60926d2edad806de59873aadab61e0d9d) [#258](https://github.com/boyney123/eventcatalog/pull/258) Thanks [@boyney123](https://github.com/boyney123)! - fix: now checks events folder in domains before moving them to public…

## 0.2.14

### Patch Changes

- [`17a5883`](https://github.com/boyney123/eventcatalog/commit/17a5883bcc15480872c2944296fcac503bfab8c4) [#251](https://github.com/boyney123/eventcatalog/pull/251) Thanks [@boyney123](https://github.com/boyney123)! - fix: build issues with eventcatalog core

## 0.2.13

### Patch Changes

- [`5211140`](https://github.com/boyney123/eventcatalog/commit/5211140b254353b7aa1c5baead6be416a853cc9d) [#240](https://github.com/boyney123/eventcatalog/pull/240) Thanks [@thim81](https://github.com/thim81)! - feat: Analytics - Added Google Analytics option

## 0.2.12

### Patch Changes

- [`4269b19`](https://github.com/boyney123/eventcatalog/commit/4269b199809807bd08968ce4f9c6e025c5d14794) [#241](https://github.com/boyney123/eventcatalog/pull/241) Thanks [@donaldpipowitch](https://github.com/donaldpipowitch)! - chore: improve typings

## 0.2.11

### Patch Changes

- [`8c3c719`](https://github.com/boyney123/eventcatalog/commit/8c3c719b94e005921f6caec16106466da3f86992) [#244](https://github.com/boyney123/eventcatalog/pull/244) Thanks [@otbe](https://github.com/otbe)! - Fix broken links for services that have no domain on events detail page

## 0.2.10

### Patch Changes

- [`41f6b5a`](https://github.com/boyney123/eventcatalog/commit/41f6b5a03645bfac2006f80c013ed7315cbe3add) [#229](https://github.com/boyney123/eventcatalog/pull/229) Thanks [@rtoro](https://github.com/rtoro)! - feat(core): allow the use of swagger ui in service pages

## 0.2.9

### Patch Changes

- [`3740427`](https://github.com/boyney123/eventcatalog/commit/37404275e021c4d55ae43f5efbf12e321bf65025) [#230](https://github.com/boyney123/eventcatalog/pull/230) Thanks [@boyney123](https://github.com/boyney123)! - fix: visualiser now supports long names in diagram (again)

## 0.2.8

### Patch Changes

- [`2985a14`](https://github.com/boyney123/eventcatalog/commit/2985a14ecdebb5f15ea0ff6512ee88f8863e676f) [#227](https://github.com/boyney123/eventcatalog/pull/227) Thanks [@boyney123](https://github.com/boyney123)! - feat: adding new node in visualiser to show all events and services

## 0.2.7

### Patch Changes

- [`4e03a95`](https://github.com/boyney123/eventcatalog/commit/4e03a95f1420c36169232723f277e88b12c3d5f7) [#224](https://github.com/boyney123/eventcatalog/pull/224) Thanks [@boyney123](https://github.com/boyney123)! - feat: visualiser on click now sets query params

## 0.2.6

### Patch Changes

- [`ccb524a`](https://github.com/boyney123/eventcatalog/commit/ccb524abc97ec7c58b66fd8b1fcb34b0f9a7bd02) [#217](https://github.com/boyney123/eventcatalog/pull/217) Thanks [@otbe](https://github.com/otbe)! - fix: add a stable render key for events/services in visualizer

## 0.2.5

### Patch Changes

- [`65ee3da`](https://github.com/boyney123/eventcatalog/commit/65ee3daab667c0f8b960733c738e3fb12f683144) [#215](https://github.com/boyney123/eventcatalog/pull/215) Thanks [@otbe](https://github.com/otbe)! - add a stable render key for events

## 0.2.4

### Patch Changes

- [`c833a2a`](https://github.com/boyney123/eventcatalog/commit/c833a2a74b049e231c804504550b942d4dc33e70) [#213](https://github.com/boyney123/eventcatalog/pull/213) Thanks [@boyney123](https://github.com/boyney123)! - chore: update to new nextjs version

## 0.2.3

### Patch Changes

- [`a0b90f9`](https://github.com/boyney123/eventcatalog/commit/a0b90f9a4ce9bfd0409b2dff44da5f00bafdfa87) [#211](https://github.com/boyney123/eventcatalog/pull/211) Thanks [@boyney123](https://github.com/boyney123)! - fix: fixing domain mappings and change log issues with domains

## 0.2.2

### Patch Changes

- [`7dcdd9e`](https://github.com/boyney123/eventcatalog/commit/7dcdd9efa077ab9beafcb92bf4789359f9eed02c) [#209](https://github.com/boyney123/eventcatalog/pull/209) Thanks [@boyney123](https://github.com/boyney123)! - fix: now check for events dir before moving schemas

## 0.2.1

### Patch Changes

- [`ccefeee`](https://github.com/boyney123/eventcatalog/commit/ccefeeee93e80620c1c3755676bd0dbe448b4a8a) [#206](https://github.com/boyney123/eventcatalog/pull/206) Thanks [@boyney123](https://github.com/boyney123)! - feat: fixing domains and adding them to create package

## 0.2.0

### Minor Changes

- [`8352416`](https://github.com/boyney123/eventcatalog/commit/835241609aa03cb8158b7a5a1c662c57f8e22505) [#204](https://github.com/boyney123/eventcatalog/pull/204) Thanks [@boyney123](https://github.com/boyney123)! - feat: adding domain support to eventcatalog

## 0.1.19

### Patch Changes

- [`a6f5ae3`](https://github.com/boyney123/eventcatalog/commit/a6f5ae3684279b57cbb4c337e98a5373a2facabb) [#195](https://github.com/boyney123/eventcatalog/pull/195) Thanks [@donaldpipowitch](https://github.com/donaldpipowitch)! - fix(logs): break line in diff view

* [`f48322a`](https://github.com/boyney123/eventcatalog/commit/f48322ab96be22a65baa4cbd5b5ce6d7a0fadd8b) [#167](https://github.com/boyney123/eventcatalog/pull/167) Thanks [@thim81](https://github.com/thim81)! - feat: set page title, description, favicon and og metadata

## 0.1.18

### Patch Changes

- [`3eb7f3b`](https://github.com/boyney123/eventcatalog/commit/3eb7f3b98ef5061beaff4d1ebfac3874cab33c95) [#190](https://github.com/boyney123/eventcatalog/pull/190) Thanks [@boyney123](https://github.com/boyney123)! - chore: added new footer link for visualiser

## 0.1.17

### Patch Changes

- [`d57e67b`](https://github.com/boyney123/eventcatalog/commit/d57e67bf38be9391841b3c6dee6ab360b2eb1325) [#188](https://github.com/boyney123/eventcatalog/pull/188) Thanks [@boyney123](https://github.com/boyney123)! - fixing visualiser for mobile devices

## 0.1.16

### Patch Changes

- [`2d10847`](https://github.com/boyney123/eventcatalog/commit/2d108470af945e1cec59c114627878c56d7385dd) [#186](https://github.com/boyney123/eventcatalog/pull/186) Thanks [@boyney123](https://github.com/boyney123)! - feat: added new visualiser feature

## 0.1.15

### Patch Changes

- [`60bea4d`](https://github.com/boyney123/eventcatalog/commit/60bea4db471bf3c63a936b86ce7ee549e73972a6) [#182](https://github.com/boyney123/eventcatalog/pull/182) Thanks [@thim81](https://github.com/thim81)! - fix: optional title for all MDX components

* [`bf5bab4`](https://github.com/boyney123/eventcatalog/commit/bf5bab44b9be92c5888c6548694c42d1fa83a678) [#184](https://github.com/boyney123/eventcatalog/pull/184) Thanks [@thim81](https://github.com/thim81)! - fix: increase node width for NodeGraph

## 0.1.14

### Patch Changes

- [`1558d17`](https://github.com/boyney123/eventcatalog/commit/1558d17b1c9f925c8e74d22b57edbfc4195a73a6) [#178](https://github.com/boyney123/eventcatalog/pull/178) Thanks [@boyney123](https://github.com/boyney123)! - feat: added better code example component

## 0.1.13

### Patch Changes

- [`ca01bef`](https://github.com/boyney123/eventcatalog/commit/ca01bef1659b2c364210a86e0f9e916f6c1fbaa4) [#166](https://github.com/boyney123/eventcatalog/pull/166) Thanks [@thim81](https://github.com/thim81)! - feat: new nodegraph component to render services and events

## 0.1.12

### Patch Changes

- [`5dcc188`](https://github.com/boyney123/eventcatalog/commit/5dcc188dbd68f70b867e38df91211ba077f14189) [#175](https://github.com/boyney123/eventcatalog/pull/175) Thanks [@thim81](https://github.com/thim81)! - fix: mermaid diagram with pub/sub of same service now shows correctly

## 0.1.11

### Patch Changes

- [`0976201`](https://github.com/boyney123/eventcatalog/commit/0976201a6949f4a78934a4ddfb75e7ea4598caae) [#172](https://github.com/boyney123/eventcatalog/pull/172) Thanks [@boyney123](https://github.com/boyney123)! - fix: header logo now reads from config

## 0.1.10

### Patch Changes

- [`b44bd6c`](https://github.com/boyney123/eventcatalog/commit/b44bd6ca73194165e6448abebd020e3d6f3007a2) [#169](https://github.com/boyney123/eventcatalog/pull/169) Thanks [@thim81](https://github.com/thim81)! - fix: logic for services publish & subscribe nodes

## 0.1.9

### Patch Changes

- [`c4d78c7`](https://github.com/boyney123/eventcatalog/commit/c4d78c77da6bc18638c6612e865c2c8cdd596e0b) [#139](https://github.com/boyney123/eventcatalog/pull/139) Thanks [@thim81](https://github.com/thim81)! - feat: add new eventcatalog config property to set homepage url

## 0.1.8

### Patch Changes

- [`fd9b26a`](https://github.com/boyney123/eventcatalog/commit/fd9b26a24fd94e298b79b59777f148988a7c89b1) [#151](https://github.com/boyney123/eventcatalog/pull/151) Thanks [@thim81](https://github.com/thim81)! - feat: new mdx component json schema viewer

## 0.1.7

### Patch Changes

- [`740c504`](https://github.com/boyney123/eventcatalog/commit/740c5041f033aff975a7ce89e99b3722b271e2b3) [#154](https://github.com/boyney123/eventcatalog/pull/154) Thanks [@boyney123](https://github.com/boyney123)! - fix: trying to fix npm versions problem

## 0.1.6

### Patch Changes

- [`00e3c89`](https://github.com/boyney123/eventcatalog/commit/00e3c898ca8bf72bd563d246d6a2ee8620dd8284) [#143](https://github.com/boyney123/eventcatalog/pull/143) Thanks [@thim81](https://github.com/thim81)! - feat: mermaid name and link

* [`b4774fb`](https://github.com/boyney123/eventcatalog/commit/b4774fbf9773e66e1f85d71e99992e699833bf99) [#141](https://github.com/boyney123/eventcatalog/pull/141) Thanks [@thim81](https://github.com/thim81)! - bug: use title when setting page title

## 0.1.5

### Patch Changes

- [`1975995`](https://github.com/boyney123/eventcatalog/commit/1975995e2a77662742e8f7d95b827ff3cb0e4ac2) [#136](https://github.com/boyney123/eventcatalog/pull/136) Thanks [@boyney123](https://github.com/boyney123)! - fix: header link now goes to landing page

## 0.1.4

### Patch Changes

- [`71d0b85`](https://github.com/boyney123/eventcatalog/commit/71d0b85139cb057db718c10bf5f5aa6017cfe43c) [#132](https://github.com/boyney123/eventcatalog/pull/132) Thanks [@boyney123](https://github.com/boyney123)! - fix: build directory is now copied over to the users proejct dir

## 0.1.3

### Patch Changes

- [`904c4df`](https://github.com/boyney123/eventcatalog/commit/904c4dff59bfdac681d8c18879a5840862aeb616) [#127](https://github.com/boyney123/eventcatalog/pull/127) Thanks [@boyney123](https://github.com/boyney123)! - bug: fixed issue with purging css from the admonition component

## 0.1.2

### Patch Changes

- [`cc8eb2f`](https://github.com/boyney123/eventcatalog/commit/cc8eb2fe14501447206bdb8fe141a0575c753636) [#121](https://github.com/boyney123/eventcatalog/pull/121) Thanks [@otbe](https://github.com/otbe)! - Allow to configure "trailingSlash"

* [`dacd9eb`](https://github.com/boyney123/eventcatalog/commit/dacd9eb41e3f519341f32e60c4de27df5a9137b7) [#120](https://github.com/boyney123/eventcatalog/pull/120) Thanks [@thim81](https://github.com/thim81)! - feat: Hide owners section if the events has owners defined

## 0.1.1

### Patch Changes

- [`23930c8`](https://github.com/boyney123/eventcatalog/commit/23930c8f4f4a9234e037473aaeccae3dafdfe385) [#114](https://github.com/boyney123/eventcatalog/pull/114) Thanks [@boyney123](https://github.com/boyney123)! - feat: adding search to events page

* [`e37ff4b`](https://github.com/boyney123/eventcatalog/commit/e37ff4b31c06779ae89f2b17beb14cb409d464e3) [#113](https://github.com/boyney123/eventcatalog/pull/113) Thanks [@otbe](https://github.com/otbe)! - Configure base path

## 0.1.0

### Minor Changes

- [`688e2da`](https://github.com/boyney123/eventcatalog/commit/688e2da9ade503e4276c6710c77e45f4652e19a1) [#111](https://github.com/boyney123/eventcatalog/pull/111) Thanks [@boyney123](https://github.com/boyney123)! - feat: catalog now staticlly exports rather than using server code

## 0.0.14

### Patch Changes

- [`7c23703`](https://github.com/boyney123/eventcatalog/commit/7c237039535d7f5d6f229396cf59eb5cbf5b0645) [#109](https://github.com/boyney123/eventcatalog/pull/109) Thanks [@boyney123](https://github.com/boyney123)! - fix: issue with long names for services and events rendering incorrectly

## 0.0.13

### Patch Changes

- [`732dac2`](https://github.com/boyney123/eventcatalog/commit/732dac24c1de62537732083a53c2218c2794773a) [#102](https://github.com/boyney123/eventcatalog/pull/102) Thanks [@boyney123](https://github.com/boyney123)! - feat: allow default frontmatter when creating events

## 0.0.12

### Patch Changes

- [`dd1b29f`](https://github.com/boyney123/eventcatalog/commit/dd1b29f81658a3c5bea9ed92c1cf54265c7feb0b) [#98](https://github.com/boyney123/eventcatalog/pull/98) Thanks [@boyney123](https://github.com/boyney123)! - feat: adding more mermaid support in mdx

## 0.0.11

### Patch Changes

- [`97e447a`](https://github.com/boyney123/eventcatalog/commit/97e447aa0ec255b2c879eac7fa83d7b705230790) [#95](https://github.com/boyney123/eventcatalog/pull/95) Thanks [@boyney123](https://github.com/boyney123)! - fix: edit url is now optional in not found pages and no longer fetche…

## 0.0.10

### Patch Changes

- [`df372c6`](https://github.com/boyney123/eventcatalog/commit/df372c675e76a4a5980740222ccf8268c0c71540) [#91](https://github.com/boyney123/eventcatalog/pull/91) Thanks [@boyney123](https://github.com/boyney123)! - feat: fix-generator

## 0.0.9

### Patch Changes

- [`b7202dc`](https://github.com/boyney123/eventcatalog/commit/b7202dcd7548d1d0f406ce9d979182cd4c09232a) [#82](https://github.com/boyney123/eventcatalog/pull/82) Thanks [@boyney123](https://github.com/boyney123)! - fix: event log page now displays correct name

## 0.0.8

### Patch Changes

- [`534bec1`](https://github.com/boyney123/eventcatalog/commit/534bec11f57bcabe7f79f40338ae02bef134efc2) [#78](https://github.com/boyney123/eventcatalog/pull/78) Thanks [@thim81](https://github.com/thim81)! - feat: externalLinks for services

* [`b557ff8`](https://github.com/boyney123/eventcatalog/commit/b557ff8f7186b939cbe1e23f2c0e1e9a7254c907) [#79](https://github.com/boyney123/eventcatalog/pull/79) Thanks [@boyney123](https://github.com/boyney123)! - fix: adding keys on maps in react

- [`407d9e0`](https://github.com/boyney123/eventcatalog/commit/407d9e0d7f8d5eab4747ce0af6d5079204b53d21) [#75](https://github.com/boyney123/eventcatalog/pull/75) Thanks [@thim81](https://github.com/thim81)! - feat: optional editUrl config

* [`9eb7463`](https://github.com/boyney123/eventcatalog/commit/9eb7463b32baa09a6dd693e7f0eede63e33cd39c) [#71](https://github.com/boyney123/eventcatalog/pull/71) Thanks [@thim81](https://github.com/thim81)! - feat: link to external event documentation added

## 0.0.7

### Patch Changes

- [`ee17db8`](https://github.com/boyney123/eventcatalog/commit/ee17db8958ac6368f7d833f0d3ebec2604722e42) [#56](https://github.com/boyney123/eventcatalog/pull/56) Thanks [@boyney123](https://github.com/boyney123)! - feat: changelog.md files now belong inside the versioned folders

## 0.0.6

### Patch Changes

- [`ad66a66`](https://github.com/boyney123/eventcatalog/commit/ad66a66b526a167cc8da43dd2371642c9f9029f2) [#49](https://github.com/boyney123/eventcatalog/pull/49) Thanks [@boyney123](https://github.com/boyney123)! - fix: now supports any extension for event examples also added missing docs

## 0.0.5

### Patch Changes

- [`576debd`](https://github.com/boyney123/eventcatalog/commit/576debdfc5dbc2fbbf98e2b3f4d78b84f9a07669) [#46](https://github.com/boyney123/eventcatalog/pull/46) Thanks [@boyney123](https://github.com/boyney123)! - fix: using cross-env to fix issues with windows OS

## 0.0.4

### Patch Changes

- [`1eb4572`](https://github.com/boyney123/eventcatalog/commit/1eb4572918ac06afb64554fef2fc1a3877fbf06d) [#44](https://github.com/boyney123/eventcatalog/pull/44) Thanks [@boyney123](https://github.com/boyney123)! - feat: added more customise options and documentation for them

## 0.0.3

### Patch Changes

- [`23a96fc`](https://github.com/boyney123/eventcatalog/commit/23a96fc651907517cee937657be14cbf9fe95fb9) [#42](https://github.com/boyney123/eventcatalog/pull/42) Thanks [@boyney123](https://github.com/boyney123)! - fix: now remove the .next folder before we start the dev server foric…

## 0.0.2

### Patch Changes

- [`53b27cb`](https://github.com/boyney123/eventcatalog/commit/53b27cb5bb5ab7fa8d526309c6dd50e1f17f3db1) [#39](https://github.com/boyney123/eventcatalog/pull/39) Thanks [@boyney123](https://github.com/boyney123)! - feat: removed ids from services
