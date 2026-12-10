# @eventcatalog/exporters

## 0.1.11

### Patch Changes

- Updated dependencies [438a904]
  - @eventcatalog/sdk@2.35.0

## 0.1.10

### Patch Changes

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

- Updated dependencies [0ef2884]
- Updated dependencies [547f6f5]
  - @eventcatalog/sdk@2.34.0

## 0.1.9

### Patch Changes

- Updated dependencies [b50344d]
  - @eventcatalog/sdk@2.33.2

## 0.1.8

### Patch Changes

- Updated dependencies [908bd74]
  - @eventcatalog/sdk@2.33.1

## 0.1.7

### Patch Changes

- Updated dependencies [e6aa9f4]
- Updated dependencies [e6aa9f4]
  - @eventcatalog/sdk@2.33.0

## 0.1.6

### Patch Changes

- Updated dependencies [c8b2e85]
  - @eventcatalog/sdk@2.32.2

## 0.1.5

### Patch Changes

- Updated dependencies [adfd873]
  - @eventcatalog/sdk@2.32.1

## 0.1.4

### Patch Changes

- 9306e41: fix(core): update dependencies with known vulnerabilities (GHSA-v4v9-w7cf-4c6q). Core now needs `@scalar/api-reference-react` 0.9.82 or later (vue, axios, nanoid and `@ai-sdk/provider-utils` fixes) and expressive-code 0.44.3 or later (`postcss-selector-parser` 7). The CLI and exporters need `js-yaml` 4.3.2 or later. The lockfile also picks up fixed versions of undici, fast-uri, dompurify, fast-xml-parser, lodash, minimatch, brace-expansion, sharp and others that the existing ranges already allowed. If your project's lockfile still holds an older version, refresh it (for example `npm update`) to get them

## 0.1.3

### Patch Changes

- de4a87a: feat(core): attach any specification file to a service, domain or message with `type: generic`, such as a WSDL, an XML Schema, or a JSON or YAML contract. Each gets a page that shows its source (XML, JSON and YAML are highlighted) and is listed in the sidebar, the resource's badges, the Schema Explorer and the visualiser, with an optional custom `icon`

  feat(core): the Schema Explorer filters list every format in the catalog (XML, YAML, GraphQL and more) with counts that follow the selected types, in a compact redesign; specification pages show their source in the Schema Explorer's code box

- Updated dependencies [de4a87a]
  - @eventcatalog/sdk@2.32.0

## 0.1.2

### Patch Changes

- Updated dependencies [20f3ed3]
  - @eventcatalog/sdk@2.31.2

## 0.1.1

### Patch Changes

- ec9d224: Remove the `hidden` frontmatter field from resources, resource docs, users and teams. Resources that set `hidden: true` are now shown in the catalog, MCP server, API catalog, search and exports; the linter reports `hidden` as an unknown field.
- Updated dependencies [ec9d224]
  - @eventcatalog/sdk@2.31.1

## 0.1.0

### Minor Changes

- 234b262: feat: custom exports, parts of the catalog for people outside the team. Each is a file in `exports/` whose frontmatter chooses what's in it (include and exclude, by id or by custom property such as `x-public: true`; references; hide) and whose body is its introduction. `eventcatalog build` writes them to `exports/<id>.html`, and `eventcatalog export <id> [--check]` writes one or reports what's in it and what was left out

### Patch Changes

- Updated dependencies [234b262]
  - @eventcatalog/sdk@2.31.0

## 0.0.3

### Patch Changes

- 5c54ae4: feat(exporters): add Open Graph and Twitter tags to the architecture reference (title, description and the EventCatalog card image) so shared links preview properly, and stop a catalog without a name of its own reading "the EventCatalog EventCatalog".

## 0.0.2

### Patch Changes

- 9bd631c: fix(exporters): leave hidden resources out of the architecture reference, only link resources (messages, channels, data stores, system and domain members, flow steps) to the versions they point at (exact versions, semver ranges and number-like versions such as `v1`), only link repository and Slack URLs that use http or https, keep numeric and boolean enum values as literals and arrays (including Avro arrays) as arrays in generated TypeScript, give resources whose ids only differ by punctuation their own anchors, link channels to the channels they route to and from, export catalogs that only contain flows, entities or other resources, render mermaid diagrams in large catalogs, and keep highlighting and HTML compaction linear on unusual input.
