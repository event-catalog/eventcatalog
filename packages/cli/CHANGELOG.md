# @eventcatalog/cli

## 1.4.9

### Patch Changes

- Updated dependencies [438a904]
  - @eventcatalog/sdk@2.35.0
  - @eventcatalog/exporters@0.1.11
  - @eventcatalog/fitness@0.1.8

## 1.4.8

### Patch Changes

- Updated dependencies [0ef2884]
- Updated dependencies [547f6f5]
  - @eventcatalog/sdk@2.34.0
  - @eventcatalog/exporters@0.1.10
  - @eventcatalog/fitness@0.1.7

## 1.4.7

### Patch Changes

- Updated dependencies [b50344d]
  - @eventcatalog/sdk@2.33.2
  - @eventcatalog/exporters@0.1.9
  - @eventcatalog/fitness@0.1.6

## 1.4.6

### Patch Changes

- Updated dependencies [908bd74]
  - @eventcatalog/sdk@2.33.1
  - @eventcatalog/exporters@0.1.8
  - @eventcatalog/fitness@0.1.5

## 1.4.5

### Patch Changes

- Updated dependencies [e6aa9f4]
- Updated dependencies [e6aa9f4]
  - @eventcatalog/sdk@2.33.0
  - @eventcatalog/exporters@0.1.7
  - @eventcatalog/fitness@0.1.4

## 1.4.4

### Patch Changes

- Updated dependencies [c8b2e85]
  - @eventcatalog/sdk@2.32.2
  - @eventcatalog/exporters@0.1.6
  - @eventcatalog/fitness@0.1.3

## 1.4.3

### Patch Changes

- Updated dependencies [adfd873]
  - @eventcatalog/sdk@2.32.1
  - @eventcatalog/exporters@0.1.5
  - @eventcatalog/fitness@0.1.2

## 1.4.2

### Patch Changes

- 9306e41: fix(core): update dependencies with known vulnerabilities (GHSA-v4v9-w7cf-4c6q). Core now needs `@scalar/api-reference-react` 0.9.82 or later (vue, axios, nanoid and `@ai-sdk/provider-utils` fixes) and expressive-code 0.44.3 or later (`postcss-selector-parser` 7). The CLI and exporters need `js-yaml` 4.3.2 or later. The lockfile also picks up fixed versions of undici, fast-uri, dompurify, fast-xml-parser, lodash, minimatch, brace-expansion, sharp and others that the existing ranges already allowed. If your project's lockfile still holds an older version, refresh it (for example `npm update`) to get them
- Updated dependencies [9306e41]
  - @eventcatalog/exporters@0.1.4

## 1.4.1

### Patch Changes

- Updated dependencies [de4a87a]
  - @eventcatalog/sdk@2.32.0
  - @eventcatalog/exporters@0.1.3
  - @eventcatalog/fitness@0.1.1

## 1.4.0

### Minor Changes

- 20f3ed3: feat: architecture fitness functions. Write your architecture rules as `*.fitness.ts` files in a `fitness/` folder (or next to a domain, system, service, message or data store), and run them with `npx eventcatalog fitness check` (or `npx @eventcatalog/cli fitness check`). Each function gets the resource it sits alongside and read-only access to the catalog through the SDK, returns the violations it finds, and the check prints the results, writes them to `.eventcatalog/fitness/results.json` and exits with 1 when a rule fails, so it can gate pull requests. New catalogs come with two starter fitness functions and an `npm run fitness` script.

### Patch Changes

- Updated dependencies [20f3ed3]
- Updated dependencies [20f3ed3]
  - @eventcatalog/fitness@0.1.0
  - @eventcatalog/sdk@2.31.2
  - @eventcatalog/exporters@0.1.2

## 1.3.1

### Patch Changes

- Updated dependencies [ec9d224]
  - @eventcatalog/sdk@2.31.1
  - @eventcatalog/exporters@0.1.1

## 1.3.0

### Minor Changes

- 234b262: feat: custom exports, parts of the catalog for people outside the team. Each is a file in `exports/` whose frontmatter chooses what's in it (include and exclude, by id or by custom property such as `x-public: true`; references; hide) and whose body is its introduction. `eventcatalog build` writes them to `exports/<id>.html`, and `eventcatalog export <id> [--check]` writes one or reports what's in it and what was left out

### Patch Changes

- Updated dependencies [234b262]
- Updated dependencies [234b262]
  - @eventcatalog/exporters@0.1.0
  - @eventcatalog/sdk@2.31.0

## 1.2.1

### Patch Changes

- Updated dependencies [5c54ae4]
  - @eventcatalog/exporters@0.0.3

## 1.2.0

### Minor Changes

- 9bd631c: feat(cli): `eventcatalog export --format html` exports the catalog as a single-file HTML architecture reference and opens it in your browser (`--no-open` to skip, `--stdout` to print it). The existing DSL export is unchanged and remains the default format.

### Patch Changes

- Updated dependencies [9bd631c]
  - @eventcatalog/exporters@0.0.2

## 1.1.0

### Minor Changes

- eb79ef0: Every feature is now included in EventCatalog, with no plan or license key needed. Custom documentation, resource docs, custom pages, custom styles, the schema API and `schemas.txt`, Fields Explorer lineage, schema diffs, schema and directory sources, private remote files, analytics integrations, embedding, federation, the assistant, the MCP server, authentication and governance checks all work without `EVENTCATALOG_SCALE_LICENSE_KEY`, a Starter or Scale plan, or a Backstage license key. The assistant, MCP server and authentication still need server output (`output: 'server'`) and their configuration files.

  Breaking changes:

  - The billing settings page (`/settings/billing`) and the upgrade prompts are removed.
  - The EventCatalog branding (the Discord and GitHub links in the header and the footer) is always shown. `EVENTCATALOG_SHOW_BRANDING` is no longer used.
  - `EVENTCATALOG_STARTER`, `EVENTCATALOG_SCALE` and `ENABLE_EMBED` are no longer passed to the Astro runtime, and the plan helpers (`isEventCatalogStarterEnabled`, `isEventCatalogScaleEnabled` and the features gated on them) are removed from `@utils/feature`.
  - `@eventcatalog/core` and `@eventcatalog/cli` no longer depend on `@eventcatalog/license`.
  - Custom pages are served for every catalog, so a `pages/api` directory now requires `output: 'server'`: static builds fail with a message instead of skipping the routes.
  - The header shows the `repositoryUrl` link next to the EventCatalog links when it's set, rather than in place of them.

### Patch Changes

- eb79ef0: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
- Updated dependencies [eb79ef0]
  - @eventcatalog/sdk@2.30.0
  - @eventcatalog/breaking-changes@0.2.1

## 1.1.0-beta.2

### Patch Changes

- Updated dependencies [f70805e]
  - @eventcatalog/sdk@2.30.0-beta.2

## 1.1.0-beta.1

### Patch Changes

- Updated dependencies [a4f072a]
  - @eventcatalog/sdk@2.30.0-beta.1

## 1.1.0-beta.0

### Minor Changes

- 3b46a41: Every feature is now included in EventCatalog, with no plan or license key needed. Custom documentation, resource docs, custom pages, custom styles, the schema API and `schemas.txt`, Fields Explorer lineage, schema diffs, schema and directory sources, private remote files, analytics integrations, embedding, federation, the assistant, the MCP server, authentication and governance checks all work without `EVENTCATALOG_SCALE_LICENSE_KEY`, a Starter or Scale plan, or a Backstage license key. The assistant, MCP server and authentication still need server output (`output: 'server'`) and their configuration files.

  Breaking changes:

  - The billing settings page (`/settings/billing`) and the upgrade prompts are removed.
  - The EventCatalog branding (the Discord and GitHub links in the header and the footer) is always shown. `EVENTCATALOG_SHOW_BRANDING` is no longer used.
  - `EVENTCATALOG_STARTER`, `EVENTCATALOG_SCALE` and `ENABLE_EMBED` are no longer passed to the Astro runtime, and the plan helpers (`isEventCatalogStarterEnabled`, `isEventCatalogScaleEnabled` and the features gated on them) are removed from `@utils/feature`.
  - `@eventcatalog/core` and `@eventcatalog/cli` no longer depend on `@eventcatalog/license`.
  - Custom pages are served for every catalog, so a `pages/api` directory now requires `output: 'server'`: static builds fail with a message instead of skipping the routes.
  - The header shows the `repositoryUrl` link next to the EventCatalog links when it's set, rather than in place of them.

### Patch Changes

- 3b46a41: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- Updated dependencies [3b46a41]
- Updated dependencies [62d08d4]
- Updated dependencies [4561180]
  - @eventcatalog/sdk@2.30.0-beta.0
  - @eventcatalog/breaking-changes@0.2.1-beta.0

## 1.0.10

### Patch Changes

- Updated dependencies [f2fd5b7]
  - @eventcatalog/sdk@2.29.2

## 1.0.9

### Patch Changes

- Updated dependencies [fcb955a]
  - @eventcatalog/sdk@2.29.1

## 1.0.8

### Patch Changes

- Updated dependencies [b0b0b11]
  - @eventcatalog/sdk@2.29.0

## 1.0.7

### Patch Changes

- Updated dependencies [93aedc2]
  - @eventcatalog/sdk@2.28.1

## 1.0.6

### Patch Changes

- Updated dependencies [2d47c4a]
  - @eventcatalog/sdk@2.28.0

## 1.0.5

### Patch Changes

- Updated dependencies [fc71bc8]
  - @eventcatalog/sdk@2.27.4

## 1.0.4

### Patch Changes

- Updated dependencies [653219a]
  - @eventcatalog/sdk@2.27.3

## 1.0.3

### Patch Changes

- Updated dependencies [f59c821]
  - @eventcatalog/sdk@2.27.2

## 1.0.2

### Patch Changes

- Updated dependencies [439161f]
  - @eventcatalog/sdk@2.27.1

## 1.0.1

### Patch Changes

- Updated dependencies [d01cfe6]
  - @eventcatalog/sdk@2.27.0

## 1.0.0

### Major Changes

- 10738b9: Remove the EventCatalog DSL import command and the Compass playground integration from the CLI.

## 0.6.16

### Patch Changes

- Updated dependencies [5dd9f5d]
  - @eventcatalog/sdk@2.26.3
  - @eventcatalog/language-server@0.8.27

## 0.6.15

### Patch Changes

- Updated dependencies [c4c5418]
  - @eventcatalog/sdk@2.26.2
  - @eventcatalog/language-server@0.8.26

## 0.6.14

### Patch Changes

- Updated dependencies [aafd17a]
  - @eventcatalog/sdk@2.26.1
  - @eventcatalog/language-server@0.8.25

## 0.6.13

### Patch Changes

- Updated dependencies [6bd170f]
  - @eventcatalog/sdk@2.26.0
  - @eventcatalog/language-server@0.8.24

## 0.6.12

### Patch Changes

- Updated dependencies [9949f9f]
- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0
  - @eventcatalog/language-server@0.8.23

## 0.6.12-beta.1

### Patch Changes

- Updated dependencies [9949f9f]
  - @eventcatalog/sdk@2.25.0-beta.1
  - @eventcatalog/language-server@0.8.23-beta.1

## 0.6.12-beta.0

### Patch Changes

- Updated dependencies [d64cfab]
  - @eventcatalog/sdk@2.25.0-beta.0
  - @eventcatalog/language-server@0.8.23-beta.0

## 0.6.11

### Patch Changes

- Updated dependencies [29dc055]
  - @eventcatalog/sdk@2.24.2
  - @eventcatalog/language-server@0.8.22

## 0.6.10

### Patch Changes

- Updated dependencies [3334ab1]
  - @eventcatalog/sdk@2.24.1
  - @eventcatalog/language-server@0.8.21

## 0.6.9

### Patch Changes

- Updated dependencies [6b7fc3c]
  - @eventcatalog/sdk@2.24.0
  - @eventcatalog/language-server@0.8.20

## 0.6.8

### Patch Changes

- Updated dependencies [2801b3e]
  - @eventcatalog/sdk@2.23.1
  - @eventcatalog/language-server@0.8.19

## 0.6.7

### Patch Changes

- Updated dependencies [3ad00ad]
  - @eventcatalog/sdk@2.23.0
  - @eventcatalog/language-server@0.8.18

## 0.6.6

### Patch Changes

- Updated dependencies [50b38f6]
  - @eventcatalog/sdk@2.22.0
  - @eventcatalog/language-server@0.8.17

## 0.6.5

### Patch Changes

- Updated dependencies [67940c4]
  - @eventcatalog/sdk@2.21.2
  - @eventcatalog/language-server@0.8.16

## 0.6.4

### Patch Changes

- Updated dependencies [1c9c217]
  - @eventcatalog/sdk@2.21.1
  - @eventcatalog/language-server@0.8.15

## 0.6.3

### Patch Changes

- Updated dependencies [3a7b096]
  - @eventcatalog/sdk@2.21.0
  - @eventcatalog/language-server@0.8.14

## 0.6.2

### Patch Changes

- Updated dependencies [8f724a7]
  - @eventcatalog/sdk@2.20.0
  - @eventcatalog/language-server@0.8.13

## 0.6.1

### Patch Changes

- Updated dependencies [52b4f24]
  - @eventcatalog/sdk@2.19.0
  - @eventcatalog/language-server@0.8.12

## 0.6.0

### Minor Changes

- a3313f6: feat: add breaking schema change detection with governance webhooks

  New `schema_breaking_change` governance trigger that detects breaking JSON Schema changes per compatibility strategy (BACKWARD, FORWARD, FULL, NONE). Users configure `compatibility.strategy` in governance.yaml and subscribe to breaking change webhooks with detailed diff information.

### Patch Changes

- Updated dependencies [a3313f6]
  - @eventcatalog/breaking-changes@0.2.0

## 0.5.11

### Patch Changes

- Updated dependencies [ee142e4]
  - @eventcatalog/sdk@2.18.4
  - @eventcatalog/language-server@0.8.11

## 0.5.10

### Patch Changes

- Updated dependencies [88795d0]
  - @eventcatalog/sdk@2.18.3
  - @eventcatalog/language-server@0.8.10

## 0.5.9

### Patch Changes

- Updated dependencies [4639ec3]
  - @eventcatalog/sdk@2.18.2
  - @eventcatalog/language-server@0.8.9

## 0.5.8

### Patch Changes

- Updated dependencies [e2b0460]
  - @eventcatalog/sdk@2.18.1
  - @eventcatalog/language-server@0.8.8

## 0.5.7

### Patch Changes

- Updated dependencies [913ca20]
  - @eventcatalog/sdk@2.18.0
  - @eventcatalog/language-server@0.8.7

## 0.5.6

### Patch Changes

- Updated dependencies [83aca74]
  - @eventcatalog/sdk@2.17.4
  - @eventcatalog/language-server@0.8.6

## 0.5.5

### Patch Changes

- 21c8095: Add `type: fail` governance action to block CI/CD pipelines when rules trigger. Supports optional `message` field with `$ENV_VAR` interpolation. Rules without a fail action continue to exit 0 (backward compatible).

## 0.5.4

### Patch Changes

- Updated dependencies [46a2292]
  - @eventcatalog/sdk@2.17.3
  - @eventcatalog/language-server@0.8.5

## 0.5.3

### Patch Changes

- Updated dependencies [0514bb1]
  - @eventcatalog/sdk@2.17.2
  - @eventcatalog/language-server@0.8.4

## 0.5.2

### Patch Changes

- Updated dependencies [6456054]
  - @eventcatalog/sdk@2.17.1
  - @eventcatalog/language-server@0.8.3

## 0.5.1

### Patch Changes

- 78bf2d4: Support governance.yml in addition to governance.yaml
- bcef8cc: add message_deprecated governance trigger to notify teams when a producing service deprecates a message

## 0.5.0

### Minor Changes

- af2d4f4: add architecture change detection with governance rules, catalog snapshots, and webhook notifications

### Patch Changes

- Updated dependencies [af2d4f4]
  - @eventcatalog/sdk@2.17.0
  - @eventcatalog/language-server@0.8.2

## 0.4.11

### Patch Changes

- Updated dependencies [283c147]
  - @eventcatalog/sdk@2.16.0
  - @eventcatalog/language-server@0.8.1

## 0.4.10

### Patch Changes

- Updated dependencies [a461a9b]
  - @eventcatalog/language-server@0.8.0

## 0.4.9

### Patch Changes

- Updated dependencies [b86daae]
  - @eventcatalog/language-server@0.7.0

## 0.4.8

### Patch Changes

- cb0235a: Replace playground.eventcatalog.dev URLs with compass.eventcatalog.dev
- Updated dependencies [cb0235a]
  - @eventcatalog/language-server@0.6.2

## 0.4.7

### Patch Changes

- Updated dependencies [a43021e]
  - @eventcatalog/language-server@0.6.1

## 0.4.6

### Patch Changes

- Updated dependencies [b5bbb3d]
  - @eventcatalog/sdk@2.15.1

## 0.4.5

### Patch Changes

- Updated dependencies [2663850]
  - @eventcatalog/language-server@0.6.0

## 0.4.4

### Patch Changes

- Updated dependencies [a85a4d7]
  - @eventcatalog/language-server@0.5.0

## 0.4.3

### Patch Changes

- Updated dependencies [6122f93]
  - @eventcatalog/language-server@0.4.1

## 0.4.2

### Patch Changes

- e6a759e: Default container_type to 'database' when not specified in .ec file imports

## 0.4.1

### Patch Changes

- Updated dependencies [7531be8]
- Updated dependencies [a1c5012]
- Updated dependencies [25acfdd]
  - @eventcatalog/sdk@2.15.0
  - @eventcatalog/language-server@0.4.0

## 0.4.0

### Minor Changes

- cf7fcac: add DSL-managed key merging for import to preserve non-DSL frontmatter, fix deprecated/draft falsy value handling in compiler

### Patch Changes

- Updated dependencies [cf7fcac]
- Updated dependencies [c4104a1]
  - @eventcatalog/language-server@0.3.0

## 0.3.4

### Patch Changes

- Updated dependencies [f3685b6]
  - @eventcatalog/sdk@2.14.3

## 0.3.3

### Patch Changes

- 6a4e582: Improve DSL import with container ref support, resource stubs, and cache upsert; add writes-to and reads-from compilation in the language server.
- Updated dependencies [6a4e582]
  - @eventcatalog/language-server@0.2.3
  - @eventcatalog/sdk@2.14.2

## 0.3.2

### Patch Changes

- d703923: Replace base64 logo blob with actual logo.png asset, add import DSL command, and improve compiler with nested output support and domain/subdomain service pointer generation
- Updated dependencies [d703923]
  - @eventcatalog/language-server@0.2.2

## 0.3.1

### Patch Changes

- 69cb966: add in-memory file index cache to SDK for faster lookups, fix playground URL in CLI export
- Updated dependencies [69cb966]
  - @eventcatalog/sdk@2.14.1

## 0.3.0

### Minor Changes

- c782129: Add CLI export command for exporting catalog resources to EventCatalog DSL (.ec) format. Supports single resource, bulk, and full catalog export with hydration, section grouping, and visualizer blocks. Fix getServices to ignore nested channels, containers, data-products, data-stores, and flows.
- c782129: feat(cli): add export command for DSL (.ec) format

### Patch Changes

- Updated dependencies [c782129]
- Updated dependencies [c782129]
  - @eventcatalog/sdk@2.14.0

## 0.2.1

### Patch Changes

- Updated dependencies [b466daf]
  - @eventcatalog/sdk@2.13.2

## 0.2.0

### Minor Changes

- 0b35904: Extract CLI into new @eventcatalog/cli package for cleaner separation of concerns. The SDK no longer bundles the CLI binary.

### Patch Changes

- Updated dependencies [0b35904]
  - @eventcatalog/sdk@2.13.1
