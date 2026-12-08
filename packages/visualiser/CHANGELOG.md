# @eventcatalog/visualiser

## 5.6.0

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

## 5.5.1

### Patch Changes

- e32721f: feat(visualiser): edge labels are small neutral pills, as Vercel's: tighter, with a soft shadow, the first line (e.g. "publishes") in the text colour and the lines after it (the message, the rest of a route) muted instead of in italics. Flow edges' labels match
- e32721f: feat(visualiser): every node's colours are Radix's scales (the palette Vercel's Geist colours are built on) in place of Tailwind's: events orange, services pink, commands and data stores blue, queries green, channels a neutral gray, actors and domains amber, external systems purple, data products indigo, views cyan, and the rest likewise, shade for shade. The legend, the minimap, the handles' glow, the node search's type icons, group nodes and Studio's node icons (and their lighter dark-theme shades) and team node match, and version and summary text on events is neutral grey. Custom nodes' colour palettes (their `color`) move to Radix too, each keeping its own scale (slate and gray, amber and yellow stay distinct). Colours set with `styles.node.color` and layouts are unchanged
- ae660c8: feat(visualiser): a node's card (on a diagram when a node is clicked, and in Studio) is quieter: its type in an outlined mono pill, the version in a mono pill, a lighter title and summary, "Open diagram" filled in the text colour and Docs outlined, connections on neutral chips with no colour (as search), greying on hover, and a softer shadow
- e32721f: feat(visualiser): the canvas uses Vercel's neutral greys: a #fafafa background with soft dots in light mode, and in dark mode a #111111 canvas (a step above the app's #0a0a0a pages) with #1c1c1c cards, #2e2e2e borders and neutral text in place of the blue-greys. Studio's canvas matches
- e32721f: feat(visualiser): the tools around a diagram are neutral, as Vercel's: the title button and its menu (rounded rows, grey hovers), the bottom toolbar (the selected level or tool on a grey, not the accent; the zoom in mono), the zoom controls, the node search (a neutral focus ring and highlighted suggestion) and the legend (muted rows that come forward on hover), all with a softer shadow. Studio's canvas bar and menu match
- e32721f: feat(visualiser): a flow's walkthrough is neutral, as Vercel's: Next and Finish filled in the text colour, the progress bar and play icon in the text colour, grey hovers, the step count in mono, and the numbered badges on the steps in the text colour (the one shown ringed in grey) instead of the accent. Its hover backgrounds, which never showed inside the visualiser, now do

## 5.5.0

### Minor Changes

- e6aa9f4: feat(core): channels can have a `type` of `queue`, `topic` or `stream`, for how they deliver messages. Each type has its own label and icon on its card in diagrams and Studio, and its own icon in the sidebar, and is shown in `<ChannelInformation />`. A dead letter channel with a type is labelled as one, e.g. "Dead Letter Queue".
- e6aa9f4: feat(core): document dead letter channels. A channel can point to the channel it sends undeliverable messages to with `deadLetterChannel`, which is then drawn with a red border and a dark "Dead Letter Channel" badge with a stop sign icon (in diagrams and Studio), given a stop sign icon and "Dead Letter Channel" and "Dead Letters From" sections in the sidebar, and joined to its source channels by a dashed red "dead-letters to" edge that leaves the bottom of the channel and turns right into the dead letter channel, laid out below the channel's consumers, and linked from `<ChannelInformation />`. Federation carries `deadLetterChannel` through the catalog index and resolves it like `routes`, so a missing dead letter channel is reported.
- a0931bf: feat(core): Studio can set a channel's type (queue, topic or stream) and make it a dead letter channel, from the channel's card, and agents can too (`add_to_canvas` and `update_node`, and Studio on the web's model with `channelType` and `deadLetter`). Dragging a connection from a channel's bottom handle to another channel makes it the channel's dead letter channel.

## 5.4.3

### Patch Changes

- acad2b9: Edit an entity's properties from its card in Studio (rename, retype, add and remove them), as Studio on the web does. Connections from a property now follow it when it's renamed, and join the entity itself when it's removed, instead of disappearing.

## 5.4.2

### Patch Changes

- 8d28ba2: feat(visualiser): add `rememberMinimap` to `NodeGraph` (defaults to true); set it to false for diagrams embedded in a page, so they start without the minimap and showing it there isn't remembered

## 5.4.1

### Patch Changes

- c8b2e85: Allow `QUERY`, `HEAD` and `OPTIONS` as the `operation.method` of a message, so endpoints that use the HTTP `QUERY` method (OpenAPI 3.2 `query` operations) can be documented

## 5.4.0

### Minor Changes

- 458181d: feat(visualiser): L2 edges that skip hidden channels now say how the messages travel: the channel and its protocol ("publishes OrderPlaced via orders (kafka)"), or for a route through several channels where it starts and ends ("via Product Events (kafka) → +1 → Search Indexer Queue (sqs)"), in diagrams and in Studio

## 5.3.0

### Minor Changes

- 12f12a3: feat(visualiser): entity maps can be grouped with the "Group by" picker, by the domain, system or team each entity belongs to (`data.lanes`, as flows use). Entities show a ring when selected, like the other nodes, and picking an entity in search moves the diagram to it and selects it. Entities are laid out at the size they render, a row for each property, so they no longer overlap.

  Fixes search results opening under the "Group by" picker.

## 5.2.5

### Patch Changes

- 542e365: fix(visualiser): clicking the background of a diagram no longer zooms out to fit the whole graph, so an accidental click on a large diagram keeps your place. It still clears what's highlighted or selected, and Fit view in the bottom bar still fits the graph.

## 5.2.4

### Patch Changes

- 530b127: fix(visualiser): diagram nodes use the `styles.node.color` and `styles.node.label` set in a resource's frontmatter again (ignored since 2.55.0). The label replaces the node's type badge ("Service", "Event"...), and the colour (a Tailwind colour name like `blue`, or a hex colour like `#0ea5e9`) colours its border, badge, handles and owners, on default and post-it nodes, for services, events, commands, queries, channels, data stores, data products and agents. Flow nodes now draw their colour too.

## 5.2.3

### Patch Changes

- 71a0a25: fix(visualiser): an agent's tools are level 3 detail, so level 2 leaves them out along with messages and channels

## 5.2.2

### Patch Changes

- 588c5bd: feat(visualiser): Studio's hotspots are easier to work through. The list at the bottom left shows one row each, as the assistant lists the hotspots it flags, goes to a hotspot when you click or rest on it, and stays open. Markers on the canvas are just their severity's icon (with how many, when there's more than one), and an opened hotspot reads more clearly. The right-click menu is in groups (writing, the clipboard, adding, deleting), with Cut, Paste and a note's colour, and "Edit text" on notes and text. An opened hotspot opens beside its marker, pointing at it, and stays there as the canvas zooms. A hotspot being added can be dragged somewhere else with its form open, an open hotspot is deleted with Delete or Backspace, the hotspot tool's pointer is a faded marker, and deleting a node (by people or agents) deletes the hotspots on it (undo brings them back) rather than leaving them where it was. On an empty canvas, the hint to drag resources in points at the palette's tabs when it's folded away

## 5.2.1

### Patch Changes

- 9f08640: feat(core): draw on a Studio canvas with the assistant. "Draw with AI" opens the assistant on the canvas, which draws there live with the catalog's configured model (the same tools agents use over MCP, faster), follows it while it works and tidies the canvas when it's done. It can add a domain or system with everything in it (`contents`) or a resource with what it connects to (`connections`), flag hotspots, write sticky notes and text kept clear of nodes, take you to nodes, walk you through how something works step by step, and reference what's on the canvas so hovering or clicking takes you there. MCP and WebMCP agents' `addToCanvas` gets `contents`, `connections`, notes and text (`fontSize`), and `getCanvas` lists hotspots. `eventcatalog.chat.js` can pass the model provider's options (`configuration.providerOptions`). The assistant shows what it's doing as it works. Sticky notes are written smaller, from their top left.

## 5.2.0

### Minor Changes

- 945ebb2: feat: clicking a node on a diagram shows its card, in place of focus mode: what it is and which domain or system it's in, its name, version and summary, what it's connected to, with each resource's icon (a message's producers and consumers, through its channels and the channels they route to, what a service sends and receives, and what a channel carries, who produces and consumes it and where it routes: click one to go to it; long groups show the first few until opened, and the list scrolls under the card's header), and links to open its diagram and its docs. It's Studio's node card, so a node reads the same on a diagram and on a canvas. Domain and system boxes show theirs from their header, cmd/ctrl-click opens a node's diagram in a new tab, and picking a node in search moves the diagram to it and shows its card. Flow diagrams and entity maps are unchanged. The visualiser's `NodeGraph` takes a `getNodeDiagramUrl` prop for the diagram a node's card opens; `FocusModeModal` is removed, and `linksToVisualiser` no longer does anything

### Patch Changes

- 6959689: feat(visualiser): Studio's canvas can make what a connection connects to. Let go of a connection on empty canvas and a placeholder appears there with a list beside it (suggested connections first, searchable, arrow keys and Enter) to choose what it is. The new node is added where you let go, connected, in one undo step, and its card opens to name it. Exports `useConnectNew`, `ConnectChooser`, `ConnectPlaceholderNode` and the helpers in `connect-new.ts`, and `EditableText` can start empty (`startEmpty`); used by EventCatalog's Studio and Studio on the web.

## 5.1.2

### Patch Changes

- de4a87a: feat(core): attach any specification file to a service, domain or message with `type: generic`, such as a WSDL, an XML Schema, or a JSON or YAML contract. Each gets a page that shows its source (XML, JSON and YAML are highlighted) and is listed in the sidebar, the resource's badges, the Schema Explorer and the visualiser, with an optional custom `icon`

  feat(core): the Schema Explorer filters list every format in the catalog (XML, YAML, GraphQL and more) with counts that follow the selected types, in a compact redesign; specification pages show their source in the Schema Explorer's code box

## 5.1.1

### Patch Changes

- c7b8159: fix(visualiser): resources added to a laid out canvas go inside their domain or system. They were placed relative to the canvas, so a new service in a new domain was drawn far outside it, and a place an agent gave something inside a container (in canvas coordinates) is now ignored when it falls outside it

## 5.1.0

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

## 5.0.1

### Patch Changes

- d08a3c5: Edges in the visualiser and Studio land on their nodes again. Nodes often render shorter than the layout estimates, so edge ends sat below the node (and missed its handle); they now keep where the layout spread them along a node's side, measured from the node's middle as it renders. Diagrams opened in Studio keep the heights their nodes were laid out at, so their edges land the same way.

## 5.0.0

### Major Changes

- eb79ef0: EventCatalog v5: new visualiser diagrams with levels.

  Diagrams are now laid out with ELK instead of dagre. Edges are routed at right angles around nodes, each with its own connection point so they no longer run on top of each other, and edge labels sit on their edge. Nested groups (subdomains and systems in a domain) are laid out in one pass, and relayouts in the browser load ELK on demand.

  Every diagram uses the same three levels, shown as L1, L2 and L3 in the canvas toolbar (and `?level=1|2|3` in the URL): L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Domain and system pages have a single Diagram page with all three levels.

  Breaking changes:

  - Domain and system diagrams live at `/visualiser/domains/:id/:version` and `/visualiser/systems/:id/:version`, with levels. The domain System Diagram (`/systems-context`), the system Context Diagram (`/context`) and the service Data Dependency Graph (`/data`) pages now redirect to the matching level. The old domain and system Resource Diagram pages are replaced by the Diagram page.
  - Sidebar links are renamed: "System Diagram", "Resource Diagram" and "Context Diagram" become "Diagram", "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram" and "System Context Map" becomes "System Context Diagram". The "Data Dependency Graph" link is removed.
  - `?level=` values follow the new levels (`1` overview, `2` services and data stores, `3` messages and channels).
  - Diagrams are laid out differently, so layouts saved in dev mode for old Resource Diagrams don't carry over to the new pages.
  - `@eventcatalog/visualiser`: `layoutGraph` now returns a promise, the dagre helpers (`createDagreGraph`, `layoutDagreGraph`, `getNodesAndEdgesFromDagre`, `calculatedNodes`) are removed, and edges are drawn along the route in `data.route` when there is one. A new `@eventcatalog/visualiser/layout` entry (no React) exports `layoutWithElk`, `getNodeSize`, `hideMessageNodes`, `hideNodes`, `getMessagesLabel`, `isCarrier` and `isMessageNode`.

### Minor Changes

- eb79ef0: A domain's visualiser page (`/visualiser/domains/:id/:version`) now has levels, like a system's. The domain sidebar has a single "Diagram" link in place of "System Diagram" and "Resource Diagram", and the System Diagram page (`/visualiser/domains/:id/:version/systems-context`) now redirects to level 1. Layouts saved in dev mode for a domain's old Resource Diagram don't carry over to the new page, as its graph is laid out differently (nested in the domain's boxes); save the layout again if needed. L1 shows the domain with its systems and the other domains they send messages to or receive them from. L2 expands the systems into their services and data stores, and L3 adds messages and channels. Subdomains are shown as domains inside the domain, with their own systems and services (at L1, a subdomain without systems is a single card). Other domains' subdomains are shown inside a box for their parent domain. Services not in a system are shown with what they connect to, and a domain without systems or subdomains opens at L2 with L1 greyed out. Services inside a subdomain's systems (`domains/*/subdomains/*/systems/*/services/*`) are now loaded. The visualiser lays out nested groups (systems inside a domain), adds a domain group node, and animates several systems expanding at once. Messages and channels that only other domains send through are placed outside the domain. The canvas toolbar has a section for tools specific to the resource shown; on a domain's diagram it has "Highlight cross-domain communication", which picks out the edges to and from other domains on the level shown (it doesn't change the level). A domain's `<NodeGraph />` on its docs page now shows its Diagram (opening at level 1), rather than an empty graph when its services are in systems. Empty domains are drawn at a proper size, domains with `visualiser: false` get no Diagram page, a service a domain lists itself is shown in it even when another domain's system has it, messages are placed with the service publishing them, and a subdomain's own page labels it as a subdomain.
- eb79ef0: Group a flow's steps by domain, system or team, or by domain with its systems nested inside. A "Group by" menu (top right, or press G) shows how many groups each option makes and whether to draw them as boxes around their steps or as full-width lanes. Groups come from the catalog (each step's domain, system and owning team), so flows need no changes; messages and custom steps sit with the step before them, and actors and external systems get a group of their own. The choice is kept in the URL (`?group=system&groupStyle=boxes`), and `<Flow lanes="team" />` / `<NodeGraph lanes="domain" />` start a flow grouped. Flows no longer show the L1/L2/L3 levels. The step-by-step walkthrough is smaller and starts at the first step: it numbers the steps walked so far, rings the current step, offers a dropdown at branches, expands long summaries, and carries on from the same step when the flow is regrouped. Saving a layout is hidden while a flow is grouped, and the Mermaid export leaves the groups out. Handle animations now run on the compositor and flow pages send less data to the browser, so large flows pan and animate more smoothly.
- eb79ef0: Add a floating canvas toolbar to the visualiser with levels of detail, simulate messages, minimap and fit to view. The levels are the same on every diagram: L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Levels a diagram doesn't have are greyed out (e.g. L1 on a service's diagram). The level is kept in the URL (`?level=2` / `?level=3`) so shared links open at the same level. Adds a "Hide messages" option to the canvas menu, makes the toolbar follow the catalog theme colour, and removes the "Open in EventCatalog Studio" menu item. Clicking a legend entry now hides (or shows again) those nodes rather than highlighting them, re-laying out the graph with an animation and fading the entry while hidden; hidden messages and channels keep the nodes either side connected. Nodes leaving the graph when switching levels now fade out. The level is remembered for each kind of diagram (e.g. services and flows separately), legend entries hidden stay hidden when switching levels, and diagrams levels don't apply to (e.g. entity maps) don't show them.
- eb79ef0: feat(visualiser): Studio's canvas is now part of the visualiser, at `@eventcatalog/visualiser/studio` (with its styles at `@eventcatalog/visualiser/studio.css`), shared by EventCatalog Studio and Studio on the web: the canvas's document, levels, layout and placement, live presence, and its nodes, comments, hotspots and controls. EventCatalog Studio uses it, and its components list gains the kinds of data store (database, cache, search index, object store), teams and entities.

  Studio's canvas shares its Yjs document with the app using it, so `yjs` is an optional peer dependency (`^13.6.0`): install it alongside the visualiser to use `@eventcatalog/visualiser/studio` (one copy of Yjs, the app's). Diagrams (`NodeGraph`) don't need it. `zod` is a new dependency (the model at `@eventcatalog/visualiser/model`).

- eb79ef0: A system's visualiser page (`/visualiser/systems/:id/:version`) now has levels. L1 shows the system context diagram. L2 keeps the context but expands the system into its services and how they connect, with its relationships and actors connected to the expanded system. L3 adds messages and channels. Switching levels animates, and `?level=1|2|3` opens a level directly (the page opens at level 1 otherwise, as it does for domains). Layouts saved in dev mode for the system context carry over to level 1, but those saved for a system's old Resource Diagram don't carry over to levels 2 and 3, as they're laid out differently (inside the system's box). The separate System Context page now redirects to level 1, and the system sidebar has a single "Diagram" link in place of "Context Diagram" and "Resource Diagram". The system being viewed is marked "Viewing" on the context diagram, context layouts leave room for edge labels, and the visualiser `NodeGraph` accepts an `overviewGraph` to show as level 1.
- eb79ef0: Add `showMenu`, `compactSearch` and `hideAttribution` props to `NodeGraph`, for hosts that embed the visualiser in small spaces (e.g. EventCatalog's MCP App view). They default to the current behaviour.

### Patch Changes

- eb79ef0: Bump `@xyflow/react` from 12.8.6 to 12.12.0.
- eb79ef0: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- eb79ef0: fix(visualiser): put an edge's label on its own line when the layout hasn't routed it

  Edges drawn as a step between two nodes (e.g. added in Studio from the catalog) had their label in the middle, where edges from one node to nodes in the same column run on top of each other, so a label could sit on another edge's line ("reads and writes" on the line to an event). The label now sits on the edge's last stretch, into its target.

- eb79ef0: feat(core): Studio's canvas menu (top left) and its bar at the top right now look like the visualiser's menu at the top left of a diagram: the same button, title, menu icon and menu items, from styles the visualiser exports (`DIAGRAM_MENU_*`) and uses itself. The people list at the top right is no longer shown (with its divider) when you're signed in and nobody else is on the canvas.
- eb79ef0: feat(core): "Open in Studio" in the visualiser's menu (when Studio is on) asks what to call the canvas (the diagram's name to start with) and starts it from the diagram, as a starting point for a new design: all its catalog resources and actors (from any level, a domain or system comes with everything in it), where they are, in the domains and systems they're in, with the connections between them, opened at the level the diagram was shown at, with its levels looking exactly as the diagram showed them (until the canvas is changed). The Studio API can create a canvas with nodes and edges (`POST /api/studio/canvases` with `nodes` and `edges`, as the `add_to_canvas` MCP tool takes them), and containers can be given a size. Connections on a Studio canvas are now drawn like the visualiser's, along the routes its layout gives them (around the nodes, following them when they're moved): copied from the diagram, and when the canvas is laid out (Reorder, or the `layout_canvas` tool). Studio's actors and levels now look like the visualiser's (its actor card, external systems, subdomains, relationships between systems). Studio and the visualiser share their canvas background, legend, bottom bar, fit to screen, zoom controls (the visualiser's bar can now zoom in and out, and shows the zoom) and tooltips. The visualiser has an `onOpenInStudio` callback for it. Studio's components and catalog lists only show what the level you're on shows, and what you add there stays on that level. Catalog resources go on a canvas at their latest version, so a diagram of an older version opens with the latest ones. L1 and L2 on a canvas can now be edited like L3 (move, resize, connect, delete, edit), each level keeps its own layout (a diagram's to start with), and adding something never reorganises what's there.
- eb79ef0: perf(core): Studio and the visualiser do far less work, mostly while nothing is happening. Nothing animates forever anymore: handles' glow pulses only on the node you're on or have selected, and the page's loading bar and the closed chat panel no longer animate while hidden (on every page). Simulated messages pause while the canvas is panned, zoomed or dragged, the envelopes are no longer dashed, and graphs of more than 30 nodes only simulate messages when asked (with the toggle or `?animate=true`), even if they were turned on for another graph. Expanded message groups follow "Simulate messages". Clicking the canvas no longer redraws every node and edge, and no longer animates flow edges. In Studio, a dragged node (or everything in a dragged container) no longer redraws its content on every frame, zooming no longer redraws comment pins and other people's pointers, and nodes are only written to the canvas when they change (a drop in a container no longer rewrites everything in it). L1 and L2 keep what didn't change when they're arranged again, and deleting a node removes where it was on them.
- eb79ef0: Export `DomainCardNode`, add a `navigable` option to the domain card and system nodes (set it to `false` to render them without links), and type the note node's props as React Flow `NodeProps`.
- eb79ef0: Switching between levels in the visualiser is faster: nodes no longer render again on every frame of the layout animation, keep their measured size while they move, and name labels no longer force a layout recalculation as they mount.
- eb79ef0: fix(visualiser): the version dropdown only navigates to one of the version links it was given
- eb79ef0: fix(visualiser): the View node uses the same card design as the other resource nodes
- eb79ef0: fix: require `zod` 4.6.6 or later, which fixes a denial of service when parsing large arrays (SNYK-JS-ZOD-20510278)

## 5.0.0-beta.8

### Patch Changes

- f70805e: fix: require `zod` 4.6.6 or later, which fixes a denial of service when parsing large arrays (SNYK-JS-ZOD-20510278)

## 5.0.0-beta.7

### Patch Changes

- fc67125: fix(visualiser): put an edge's label on its own line when the layout hasn't routed it

  Edges drawn as a step between two nodes (e.g. added in Studio from the catalog) had their label in the middle, where edges from one node to nodes in the same column run on top of each other, so a label could sit on another edge's line ("reads and writes" on the line to an event). The label now sits on the edge's last stretch, into its target.

## 5.0.0-beta.6

### Minor Changes

- 3ad5590: feat(visualiser): Studio's canvas is now part of the visualiser, at `@eventcatalog/visualiser/studio` (with its styles at `@eventcatalog/visualiser/studio.css`), shared by EventCatalog Studio and Studio on the web: the canvas's document, levels, layout and placement, live presence, and its nodes, comments, hotspots and controls. EventCatalog Studio uses it, and its components list gains the kinds of data store (database, cache, search index, object store), teams and entities.

  Studio's canvas shares its Yjs document with the app using it, so `yjs` is an optional peer dependency (`^13.6.0`): install it alongside the visualiser to use `@eventcatalog/visualiser/studio` (one copy of Yjs, the app's). Diagrams (`NodeGraph`) don't need it. `zod` is a new dependency (the model at `@eventcatalog/visualiser/model`).

## 5.0.0-beta.5

### Patch Changes

- be93ced: feat(core): Studio's canvas menu (top left) and its bar at the top right now look like the visualiser's menu at the top left of a diagram: the same button, title, menu icon and menu items, from styles the visualiser exports (`DIAGRAM_MENU_*`) and uses itself. The people list at the top right is no longer shown (with its divider) when you're signed in and nobody else is on the canvas.
- be93ced: feat(core): "Open in Studio" in the visualiser's menu (when Studio is on) asks what to call the canvas (the diagram's name to start with) and starts it from the diagram, as a starting point for a new design: all its catalog resources and actors (from any level, a domain or system comes with everything in it), where they are, in the domains and systems they're in, with the connections between them, opened at the level the diagram was shown at, with its levels looking exactly as the diagram showed them (until the canvas is changed). The Studio API can create a canvas with nodes and edges (`POST /api/studio/canvases` with `nodes` and `edges`, as the `add_to_canvas` MCP tool takes them), and containers can be given a size. Connections on a Studio canvas are now drawn like the visualiser's, along the routes its layout gives them (around the nodes, following them when they're moved): copied from the diagram, and when the canvas is laid out (Reorder, or the `layout_canvas` tool). Studio's actors and levels now look like the visualiser's (its actor card, external systems, subdomains, relationships between systems). Studio and the visualiser share their canvas background, legend, bottom bar, fit to screen, zoom controls (the visualiser's bar can now zoom in and out, and shows the zoom) and tooltips. The visualiser has an `onOpenInStudio` callback for it. Studio's components and catalog lists only show what the level you're on shows, and what you add there stays on that level. Catalog resources go on a canvas at their latest version, so a diagram of an older version opens with the latest ones. L1 and L2 on a canvas can now be edited like L3 (move, resize, connect, delete, edit), each level keeps its own layout (a diagram's to start with), and adding something never reorganises what's there.
- be93ced: perf(core): Studio and the visualiser do far less work, mostly while nothing is happening. Nothing animates forever anymore: handles' glow pulses only on the node you're on or have selected, and the page's loading bar and the closed chat panel no longer animate while hidden (on every page). Simulated messages pause while the canvas is panned, zoomed or dragged, the envelopes are no longer dashed, and graphs of more than 30 nodes only simulate messages when asked (with the toggle or `?animate=true`), even if they were turned on for another graph. Expanded message groups follow "Simulate messages". Clicking the canvas no longer redraws every node and edge, and no longer animates flow edges. In Studio, a dragged node (or everything in a dragged container) no longer redraws its content on every frame, zooming no longer redraws comment pins and other people's pointers, and nodes are only written to the canvas when they change (a drop in a container no longer rewrites everything in it). L1 and L2 keep what didn't change when they're arranged again, and deleting a node removes where it was on them.

## 5.0.0-beta.4

### Patch Changes

- 95102d1: fix(visualiser): the View node uses the same card design as the other resource nodes

## 5.0.0-beta.3

### Patch Changes

- eae18f0: Export `DomainCardNode`, add a `navigable` option to the domain card and system nodes (set it to `false` to render them without links), and type the note node's props as React Flow `NodeProps`.

## 5.0.0-beta.2

### Patch Changes

- b5f4d00: Switching between levels in the visualiser is faster: nodes no longer render again on every frame of the layout animation, keep their measured size while they move, and name labels no longer force a layout recalculation as they mount.

## 5.0.0-beta.1

### Patch Changes

- f55c13f: Bump `@xyflow/react` from 12.8.6 to 12.12.0.

## 5.0.0-beta.0

### Major Changes

- f754d22: EventCatalog v5: new visualiser diagrams with levels.

  Diagrams are now laid out with ELK instead of dagre. Edges are routed at right angles around nodes, each with its own connection point so they no longer run on top of each other, and edge labels sit on their edge. Nested groups (subdomains and systems in a domain) are laid out in one pass, and relayouts in the browser load ELK on demand.

  Every diagram uses the same three levels, shown as L1, L2 and L3 in the canvas toolbar (and `?level=1|2|3` in the URL): L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Domain and system pages have a single Diagram page with all three levels.

  Breaking changes:

  - Domain and system diagrams live at `/visualiser/domains/:id/:version` and `/visualiser/systems/:id/:version`, with levels. The domain System Diagram (`/systems-context`), the system Context Diagram (`/context`) and the service Data Dependency Graph (`/data`) pages now redirect to the matching level. The old domain and system Resource Diagram pages are replaced by the Diagram page.
  - Sidebar links are renamed: "System Diagram", "Resource Diagram" and "Context Diagram" become "Diagram", "Map" becomes "Diagram", "Entity Map" becomes "Entity Diagram" and "System Context Map" becomes "System Context Diagram". The "Data Dependency Graph" link is removed.
  - `?level=` values follow the new levels (`1` overview, `2` services and data stores, `3` messages and channels).
  - Diagrams are laid out differently, so layouts saved in dev mode for old Resource Diagrams don't carry over to the new pages.
  - `@eventcatalog/visualiser`: `layoutGraph` now returns a promise, the dagre helpers (`createDagreGraph`, `layoutDagreGraph`, `getNodesAndEdgesFromDagre`, `calculatedNodes`) are removed, and edges are drawn along the route in `data.route` when there is one. A new `@eventcatalog/visualiser/layout` entry (no React) exports `layoutWithElk`, `getNodeSize`, `hideMessageNodes`, `hideNodes`, `getMessagesLabel`, `isCarrier` and `isMessageNode`.

### Minor Changes

- f754d22: A domain's visualiser page (`/visualiser/domains/:id/:version`) now has levels, like a system's. The domain sidebar has a single "Diagram" link in place of "System Diagram" and "Resource Diagram", and the System Diagram page (`/visualiser/domains/:id/:version/systems-context`) now redirects to level 1. Layouts saved in dev mode for a domain's old Resource Diagram don't carry over to the new page, as its graph is laid out differently (nested in the domain's boxes); save the layout again if needed. L1 shows the domain with its systems and the other domains they send messages to or receive them from. L2 expands the systems into their services and data stores, and L3 adds messages and channels. Subdomains are shown as domains inside the domain, with their own systems and services (at L1, a subdomain without systems is a single card). Other domains' subdomains are shown inside a box for their parent domain. Services not in a system are shown with what they connect to, and a domain without systems or subdomains opens at L2 with L1 greyed out. Services inside a subdomain's systems (`domains/*/subdomains/*/systems/*/services/*`) are now loaded. The visualiser lays out nested groups (systems inside a domain), adds a domain group node, and animates several systems expanding at once. Messages and channels that only other domains send through are placed outside the domain. The canvas toolbar has a section for tools specific to the resource shown; on a domain's diagram it has "Highlight cross-domain communication", which picks out the edges to and from other domains on the level shown (it doesn't change the level). A domain's `<NodeGraph />` on its docs page now shows its Diagram (opening at level 1), rather than an empty graph when its services are in systems. Empty domains are drawn at a proper size, domains with `visualiser: false` get no Diagram page, a service a domain lists itself is shown in it even when another domain's system has it, messages are placed with the service publishing them, and a subdomain's own page labels it as a subdomain.
- 5bc87e1: Group a flow's steps by domain, system or team, or by domain with its systems nested inside. A "Group by" menu (top right, or press G) shows how many groups each option makes and whether to draw them as boxes around their steps or as full-width lanes. Groups come from the catalog (each step's domain, system and owning team), so flows need no changes; messages and custom steps sit with the step before them, and actors and external systems get a group of their own. The choice is kept in the URL (`?group=system&groupStyle=boxes`), and `<Flow lanes="team" />` / `<NodeGraph lanes="domain" />` start a flow grouped. Flows no longer show the L1/L2/L3 levels. The step-by-step walkthrough is smaller and starts at the first step: it numbers the steps walked so far, rings the current step, offers a dropdown at branches, expands long summaries, and carries on from the same step when the flow is regrouped. Saving a layout is hidden while a flow is grouped, and the Mermaid export leaves the groups out. Handle animations now run on the compositor and flow pages send less data to the browser, so large flows pan and animate more smoothly.
- f754d22: Add a floating canvas toolbar to the visualiser with levels of detail, simulate messages, minimap and fit to view. The levels are the same on every diagram: L1 for domains, systems and their relationships, L2 for services and data stores, and L3 adding messages and channels. Levels a diagram doesn't have are greyed out (e.g. L1 on a service's diagram). The level is kept in the URL (`?level=2` / `?level=3`) so shared links open at the same level. Adds a "Hide messages" option to the canvas menu, makes the toolbar follow the catalog theme colour, and removes the "Open in EventCatalog Studio" menu item. Clicking a legend entry now hides (or shows again) those nodes rather than highlighting them, re-laying out the graph with an animation and fading the entry while hidden; hidden messages and channels keep the nodes either side connected. Nodes leaving the graph when switching levels now fade out. The level is remembered for each kind of diagram (e.g. services and flows separately), legend entries hidden stay hidden when switching levels, and diagrams levels don't apply to (e.g. entity maps) don't show them.
- f754d22: A system's visualiser page (`/visualiser/systems/:id/:version`) now has levels. L1 shows the system context diagram. L2 keeps the context but expands the system into its services and how they connect, with its relationships and actors connected to the expanded system. L3 adds messages and channels. Switching levels animates, and `?level=1|2|3` opens a level directly (the page opens at level 1 otherwise, as it does for domains). Layouts saved in dev mode for the system context carry over to level 1, but those saved for a system's old Resource Diagram don't carry over to levels 2 and 3, as they're laid out differently (inside the system's box). The separate System Context page now redirects to level 1, and the system sidebar has a single "Diagram" link in place of "Context Diagram" and "Resource Diagram". The system being viewed is marked "Viewing" on the context diagram, context layouts leave room for edge labels, and the visualiser `NodeGraph` accepts an `overviewGraph` to show as level 1.
- 2d6e53b: Add `showMenu`, `compactSearch` and `hideAttribution` props to `NodeGraph`, for hosts that embed the visualiser in small spaces (e.g. EventCatalog's MCP App view). They default to the current behaviour.

### Patch Changes

- 3b46a41: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

## 4.1.5

### Patch Changes

- f2fd5b7: Render flow steps that reference a catalog system as System nodes, including their docs link, instead of generic Step boxes.

## 4.1.4

### Patch Changes

- d2a6402: Use dagre's tight-tree ranker for large node graphs so domain and architecture maps layout in hundreds of milliseconds instead of several seconds.

## 4.1.3

### Patch Changes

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

## 4.1.2

### Patch Changes

- 3395e8c: fix: bump vulnerable dependencies flagged by npm audit (hono, mermaid, react-syntax-highlighter, uuid)

## 4.1.1

### Patch Changes

- 5dd9f5d: Add recursive embedded entity properties and opt-in whole-entity relationship targets, render embedded properties in entity documentation and visualiser nodes, and keep generated entity maps more compact.

## 4.1.0

### Minor Changes

- 6bd170f: Allow services, domains, and agents to document messages triggered by any received message and show both sides of those relationships in message sidebars and node graphs. Messages with documented trigger relationships include a dedicated Trigger paths page with one visual row per path and its optional scenarios; messages without paths do not generate the page. The SDK supports trigger pointers and includes domains when resolving message producers and consumers. Message, service, and data store visualizers now keep the currently viewed resource visibly marked as the graph's focus, and resource context menus can focus another node in its own map. Edge labels now render above graph edges so intersecting paths do not obscure their text.

## 4.0.1

### Patch Changes

- f963964: Fix visualiser image export (download visual) so grouped graphs are no longer cropped and SVG edges/labels keep their colors in the exported PNG

## 4.0.0

### Major Changes

- 728ca67: Add support for a new `systems` collection. Systems are a versioned resource that can be defined in any folder (including inside domains), rendered as documentation pages, and listed in the sidebar with their own icon and color. Systems can group services, flows, entities, data stores (containers), and diagrams, have their own architecture overview page (`/architecture/systems/[id]`) listing their entities, services, external integrations, data stores, and flows, be visualised as an architecture map, be browsed and filtered on a dedicated discover page (`/discover/systems`), and be targeted by architecture decision records (`appliesTo: [{ type: 'system' }]`). Domains can reference one or more systems, which are listed in the domain sidebar, rendered as expandable sections on the domain's architecture page (listing the system's services, like subdomains, with external services shown under "External Integrations"), and merged into the domain's architecture map (each referenced system's services are grouped within the domain graph). Teams and users can own systems, which are surfaced on their profile pages.

  Systems can also declare `relationships` to other systems (each with an optional `version` and `label`), which power a new **Context Diagram** visualiser (`/visualiser/systems/[id]/[version]/context`, linked from the system sidebar under Architecture). Starting from a system, the diagram walks its relationships outward to build the reachable neighbourhood of systems, rendering each as a node (showing its service, entity, and data store counts) connected by labelled edges. Clicking a system node opens that system's architecture map.

  Systems support a `scope` of `internal` (default) or `external`. External systems represent third-party/SaaS systems you integrate with (e.g. "Resend", "Stripe") and are shaded and badged as "External System" in the Context Diagram.

  Systems can also declare `actors` — people or roles that interact with the system (e.g. a Customer or Support Agent). Each actor has an `id` (used to de-duplicate the same actor across systems), an optional `name`/`label`, and a `direction` (`inbound` = actor → system, e.g. "logs into"; `outbound` = system → actor, e.g. "sends notifications to"). Actors are rendered as nodes on the Context Diagram connected to their system by a labelled, directional edge.

## 4.0.0-beta.0

### Major Changes

- 728ca67: Add support for a new `systems` collection. Systems are a versioned resource that can be defined in any folder (including inside domains), rendered as documentation pages, and listed in the sidebar with their own icon and color. Systems can group services, flows, entities, data stores (containers), and diagrams, have their own architecture overview page (`/architecture/systems/[id]`) listing their entities, services, external integrations, data stores, and flows, be visualised as an architecture map, be browsed and filtered on a dedicated discover page (`/discover/systems`), and be targeted by architecture decision records (`appliesTo: [{ type: 'system' }]`). Domains can reference one or more systems, which are listed in the domain sidebar, rendered as expandable sections on the domain's architecture page (listing the system's services, like subdomains, with external services shown under "External Integrations"), and merged into the domain's architecture map (each referenced system's services are grouped within the domain graph). Teams and users can own systems, which are surfaced on their profile pages.

  Systems can also declare `relationships` to other systems (each with an optional `version` and `label`), which power a new **Context Diagram** visualiser (`/visualiser/systems/[id]/[version]/context`, linked from the system sidebar under Architecture). Starting from a system, the diagram walks its relationships outward to build the reachable neighbourhood of systems, rendering each as a node (showing its service, entity, and data store counts) connected by labelled edges. Clicking a system node opens that system's architecture map.

  Systems support a `scope` of `internal` (default) or `external`. External systems represent third-party/SaaS systems you integrate with (e.g. "Resend", "Stripe") and are shaded and badged as "External System" in the Context Diagram.

  Systems can also declare `actors` — people or roles that interact with the system (e.g. a Customer or Support Agent). Each actor has an `id` (used to de-duplicate the same actor across systems), an optional `name`/`label`, and a `direction` (`inbound` = actor → system, e.g. "logs into"; `outbound` = system → actor, e.g. "sends notifications to"). Actors are rendered as nodes on the Context Diagram connected to their system by a labelled, directional edge.

## 3.22.1

### Patch Changes

- c3b0958: fix node graph styling when rendered inside prose containers and prevent prose styles from affecting visualiser images

## 3.22.0

### Minor Changes

- 50b38f6: Add agents as a first-class resource type. Agents can now be documented alongside services, with support for AI model metadata, tools (MCP servers, APIs), and rendered as distinct nodes in the visualiser. Closes #2564.

## 3.21.1

### Patch Changes

- 8db08c5: Visualiser nodes now show a tooltip with the full resource name on hover when the name is truncated.

## 3.21.0

### Minor Changes

- 6d7151b: Unify resource reference colors across tables, MDX components, and the sidebar via a shared collection-colors utility. Add data-product support to ResourceRef with rich tooltip styling, custom icon support, and updated visualiser data node palette.

## 3.20.3

### Patch Changes

- 3fd03c0: Improve `<Flow />` and `<NodeGraph />` MDX embeds: support boolean MDX props for `search`, `legend`, and `walkthrough`; avoid duplicate page node graph when a `<Flow />` or `<NodeGraph />` is already embedded; use unique portal IDs per flow embed; render a compact NodeGraph menu button when no title is provided.

## 3.20.2

### Patch Changes

- 1c9c217: Add support for `container` and `dataProduct` steps in flows. Flows can now reference data stores (containers) and data products directly as steps, rendered in the flow node graph and sidebar. SDK adds `addDataStoreStep`, `addContainerStep`, and `addDataProductStep` builders.

## 3.20.1

### Patch Changes

- 8f32dc1: Enhance custom flow nodes with richer styling and metadata: color palettes, icons, type badges, summary text, key/value properties, and optional context menu links.

## 3.20.0

### Minor Changes

- 313388f: feat(visualiser): expandable message groups and improved search for large catalogs

  Visualiser now supports expanding grouped message nodes inline so producers/consumers with many messages stay readable on domain and service diagrams. Surrounding nodes are packed around the expanded group so they no longer overlap, and search has been overhauled with icons, resource-type filtering, and better keyboard navigation. Addresses #2079.

## 3.19.0

### Minor Changes

- 3ba10fd: Sub-flow references inside a flow can now be expanded inline. Clicking a sub-flow node in the visualiser inlines the referenced flow's steps in place (mirroring the message-group expand/collapse pattern), with the Collapse button in the header restoring the single-node view. Expanded sub-flow children participate in the business-flow walkthrough, and the graph recentres via `fitView` on both expand and collapse.

## 3.18.4

### Patch Changes

- 1f6fc59: fix: restore custom right-click context menu for message and service nodes in flow diagrams. `flows-node-graph` now populates `contextMenu` on step nodes (previously only non-flow graphs did, so flow pages fell through to the browser default menu). Context-menu items also get explicit colour and no-underline styling so they no longer inherit browser-default purple/underlined link styling when the host page has no link resets.

## 3.18.3

### Patch Changes

- 8c4bee8: Auto-disable message animation when the graph has more than 30 nodes and the user has no stored preference. Explicit `animated` prop, `?animate=` URL param, and localStorage choice still take precedence.

## 3.18.2

### Patch Changes

- 792458e: Add custom icon support to resources via `styles.icon`. Icons render on visualiser nodes, in the sidebar, on documentation page headers, and in the search modal. Accepts a path under the catalog's `public/` folder or an absolute URL. When no custom icon is set, resources now fall back to collection-appropriate default icons. Also maps container `container_type` to a human-readable label on data nodes.

## 3.18.1

### Patch Changes

- 7dee222: fix(visualiser): center multi-line edge labels, add backgrounds to data-store edges, and make the "Layout changed" Save button theme-safe

## 3.18.0

### Minor Changes

- 8f724a7: feat: add `externalSystem` flag to services for modelling third-party integrations

  Services can now set `externalSystem: true` in their frontmatter to be rendered as external systems. This changes their presentation without changing their capabilities — they still send and receive messages, have owners, and support specifications like any other service.

  - Visualiser: external services render purple with a Globe icon and an "External System" badge
  - Sidebar (root): a dedicated "External Systems" section lists externals; the regular "Services" section excludes them
  - Sidebar (domain): externals appear under a new "External Integrations" group, separate from "Services In Domain"
  - Per-service nav badge reads "External System" instead of "Service"
  - `/discover`: a new "External Systems" tab alongside the "Services" tab
  - SDK: the `Service` type now accepts `externalSystem?: boolean`

## 3.17.1

### Patch Changes

- 80ff83d: fix security vulnerabilities by upgrading mermaid to 11.12.3 and @astrojs/rss to 4.0.18
- 4d5a01b: Migrate deprecated useHandleConnections to useNodeConnections across all node components

## 3.17.0

### Minor Changes

- 748c528: Expanding a message group node now renders the full downstream graph (channels, consumers, producers) matching the ungrouped view

## 3.16.1

### Patch Changes

- 038e402: Fix SSR compatibility: remove CSS import from NodeGraph that breaks server-side rendering, add proper type assertion for lazy-loaded component, and export NodeGraphProps type

## 3.16.0

### Minor Changes

- 1539e71: add schema fields explorer with field traceability, conflict detection, and node graph visualization

## 3.15.4

### Patch Changes

- ed1bfdf: Add entity map visualiser for services, matching the existing domain entity map. Services with entities now show an "Entity Map" link in the sidebar under Architecture. Also fix entity map edge arrows not visible in dark mode.

## 3.15.3

### Patch Changes

- d41c8c3: Re-enable hide/show channels toggle in the visualiser

## 3.15.2

### Patch Changes

- a43021e: Refactor language server, playground, and visualiser: extract shared helpers to reduce duplication, add browser entrypoint, definition/hover/formatter providers, resource index, catalog resolver, restructure docs, simplify layout utils, and add VSCode extension scaffold

## 3.15.1

### Patch Changes

- 304c5cb: Scope all visualiser CSS under `.eventcatalog-visualizer` so the package is fully self-contained. Fixes broken styles when installed from npm by including Tailwind utilities in the scoped output. Portals now render inside the scoped container (or document.body for full-screen modals) so styles apply correctly. Dark mode background and focus mode modal z-index fixes included.

## 3.15.0

### Minor Changes

- e11249b: Refine UI theme: improve sidebar active states with accent colors, brighten dark mode text, add subtle gradients, update homepage layout, and add dark mode icon invert support

### Patch Changes

- a67f051: fix visualiser URL builder to support configurable base paths via setBuildUrlFn
- 31b931c: Use relative content paths in tailwind config and lazy-load visualizer styles to prevent CSS conflicts

## 3.14.1

### Patch Changes

- f435078: Canvas playground UX overhaul: consistent notes indicator across all node types

## 3.14.0

### Minor Changes

- c178b75: core(feat): updated visualiser support for dark mode, new layout engine
- c178b75: Remove `catalog` object from collection getters, deriving values on-demand instead of pre-computing them for every resource
- c178b75: Redesign visualiser nodes with post-it note style UI
  - New post-it note design for all message and service nodes
  - Folded corner effect and gradient backgrounds
  - Glow handles with pulse animations
  - Owner indicators on nodes
  - Notes indicators for annotated resources
  - Dark mode support via CSS variables
  - Shared styles extracted to shared-styles.ts
  - Group node support

### Patch Changes

- 28fe2d5: fix(visualiser): make focus mode modal styling self-contained

## 3.13.0

### Minor Changes

- 3dc6938: Release stable version from beta

### Patch Changes

- 7d0203c: fix(visualiser): resolve header visibility conflict with tailwind utilities
- c05874a: Beta release of @eventcatalog/visualiser package

  - Fix node icon positioning: icon at top, label at bottom of left bar
  - Color-matched connection handles for all node types
  - Fix animated edge line color (gray-300)
  - Fix FlowEdge label width for multi-word labels
  - Bundle Tailwind CSS utilities in dist/styles.css for consumers
  - Add dynamic color safelist for Flow and Custom nodes
  - Fix StepWalkthrough panel padding and positioning
  - Fix Focus Mode initial render centering

- 579c9e2: Fix visualiser node icon spacing in full mode

## 3.13.0-beta.2

### Patch Changes

- 7d0203c: fix(visualiser): resolve header visibility conflict with tailwind utilities

## 3.12.9-beta.1

### Patch Changes

- 579c9e2: Fix visualiser node icon spacing in full mode

## 0.0.2-beta.0

### Patch Changes

- c05874a: Beta release of @eventcatalog/visualiser package
  - Fix node icon positioning: icon at top, label at bottom of left bar
  - Color-matched connection handles for all node types
  - Fix animated edge line color (gray-300)
  - Fix FlowEdge label width for multi-word labels
  - Bundle Tailwind CSS utilities in dist/styles.css for consumers
  - Add dynamic color safelist for Flow and Custom nodes
  - Fix StepWalkthrough panel padding and positioning
  - Fix Focus Mode initial render centering
