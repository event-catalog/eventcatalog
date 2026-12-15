# @eventcatalog/create-catalog

## 4.6.5

### Patch Changes

- b242ab9: fix(create-eventcatalog): skip prompts when nothing can answer them, and accept `--skills` or `--no-skills`

  A terminal that is not a TTY, or a run with `CI` set, no longer waits for the organization name or the skills question. Skills are left out unless `--skills` is passed. `--no-skills` skips them on an interactive terminal too.

- b242ab9: fix(create-eventcatalog): spawn npm through cross-spawn 6.0.10 so catalog setup works on Windows

  `cross-spawn` 6.0.8 runs `.cmd` files through `cmd.exe` with a quoted bare name. On Windows that makes `%~dp0` the current directory, so `npm.cmd` looks for `npm-cli.js` inside the new catalog and `npm install` fails. 6.0.10 runs the batch file by its resolved path.

## 4.6.4

### Patch Changes

- b50344d: chore(deps): update dependencies with security fixes (glob 14, @astrojs/node, rimraf, cross-spawn)

## 4.6.3

### Patch Changes

- 5cfefee: Sign in with any OpenID Connect provider (JumpCloud, Keycloak, PingIdentity, OneLogin, ...) by adding `providers.oidc` to `eventcatalog.auth.js` with its `issuer`, `clientId` and `clientSecret`. Give it a `name` for the login button, and set `groupsClaim` and `rolesClaim` to say which claims hold the user's groups and roles, for access rules in your middleware. The authorize request sends a `state` parameter as well as PKCE by default, so strict identity providers such as JumpCloud accept it; set `checks` to use a different set. New catalogs include a commented-out example.

## 4.6.2

### Patch Changes

- 2e32d22: feat(core): add links to the header, like a docs site, with `navigation.header` in eventcatalog.config.js. A link can go to a catalog page or another site, and an entry with `items` is a dropdown, with optional icons, descriptions and labelled sections. The link for the section you're in is highlighted. When the header is too narrow for its links, they move into the menu. New catalogs created from the default template come with header links, and their config sets `colorMode` (dark, with the toggle) so it is easy to change.

  The sidebar's vertical navigation now treats links the same way: a `//host` link opens in a new tab, a link with a query or hash keeps its trailing slash in the right place, and an item whose href uses another scheme (such as `javascript:`) is left out.

## 4.6.1

### Patch Changes

- 8d28ba2: fix(create-eventcatalog): new catalogs no longer ship a `pages/homepage.astro`, so they get EventCatalog's search-first homepage

## 4.6.0

### Minor Changes

- 687d896: feat(create-eventcatalog): new catalogs get a GitHub Actions workflow that runs the linter, fitness functions and build on every pull request. Pass `--no-github-actions` to leave it out. It's skipped when the catalog is created in a subfolder of an existing repository, because GitHub wouldn't run it from there.

  Fixes the team pages in the AsyncAPI, OpenAPI and GraphQL templates, which failed the linter.

## 4.5.0

### Minor Changes

- 20f3ed3: feat: architecture fitness functions. Write your architecture rules as `*.fitness.ts` files in a `fitness/` folder (or next to a domain, system, service, message or data store), and run them with `npx eventcatalog fitness check` (or `npx @eventcatalog/cli fitness check`). Each function gets the resource it sits alongside and read-only access to the catalog through the SDK, returns the violations it finds, and the check prints the results, writes them to `.eventcatalog/fitness/results.json` and exits with 1 when a rule fails, so it can gate pull requests. New catalogs come with two starter fitness functions and an `npm run fitness` script.

## 4.4.1

### Patch Changes

- 9bd631c: New catalogs include a commented-out `exports.html` option in `eventcatalog.config.js`, so the architecture reference written on build is easy to find and turn off.

## 4.4.0

### Minor Changes

- eb79ef0: Anonymous telemetry stays on by default and can be turned off. Set `EVENTCATALOG_TELEMETRY_DISABLED` or `DO_NOT_TRACK` to `1` or `true`, or set `telemetry: false` in `eventcatalog.config.js`. When telemetry is off, EventCatalog skips collecting and hashing catalog content and does not send the build or create event. Telemetry requests time out after 2 seconds so a slow analytics host cannot stall `eventcatalog dev`, `eventcatalog build`, or `create-eventcatalog`.

### Patch Changes

- eb79ef0: Every feature is now included in EventCatalog, with no plan or license key needed. Custom documentation, resource docs, custom pages, custom styles, the schema API and `schemas.txt`, Fields Explorer lineage, schema diffs, schema and directory sources, private remote files, analytics integrations, embedding, federation, the assistant, the MCP server, authentication and governance checks all work without `EVENTCATALOG_SCALE_LICENSE_KEY`, a Starter or Scale plan, or a Backstage license key. The assistant, MCP server and authentication still need server output (`output: 'server'`) and their configuration files.

  Breaking changes:

  - The billing settings page (`/settings/billing`) and the upgrade prompts are removed.
  - The EventCatalog branding (the Discord and GitHub links in the header and the footer) is always shown. `EVENTCATALOG_SHOW_BRANDING` is no longer used.
  - `EVENTCATALOG_STARTER`, `EVENTCATALOG_SCALE` and `ENABLE_EMBED` are no longer passed to the Astro runtime, and the plan helpers (`isEventCatalogStarterEnabled`, `isEventCatalogScaleEnabled` and the features gated on them) are removed from `@utils/feature`.
  - `@eventcatalog/core` and `@eventcatalog/cli` no longer depend on `@eventcatalog/license`.
  - Custom pages are served for every catalog, so a `pages/api` directory now requires `output: 'server'`: static builds fail with a message instead of skipping the routes.
  - The header shows the `repositoryUrl` link next to the EventCatalog links when it's set, rather than in place of them.

- eb79ef0: fix(create-eventcatalog): link the `eventcatalog.auth.js` template to the authentication docs at their new address (`/docs/development/authentication/introduction`), rather than a page that no longer exists
- eb79ef0: `@eventcatalog/core` 5.0.0 (including its pre-releases) and later is licensed under the Business Source License 1.1 (`BUSL-1.1`), replacing the MIT License and the separate EventCatalog Commercial License for the enterprise and federation code. Releases up to and including 4.x remain available under the MIT License, and their notice is kept in `NOTICE`.

  The ecosystem packages, including `@eventcatalog/create-eventcatalog`, stay MIT and now ship their own `LICENSE` file. New catalogs get a License section in their README that links to the Business Source License and notes that the catalog's own content belongs to its authors. `@eventcatalog/breaking-changes` moves from ISC to MIT.

- eb79ef0: Start the server in `Dockerfile.server` with the exec form (`CMD ["npm", "run", "start"]`), so `docker stop` and container shutdowns reach EventCatalog straight away instead of waiting for Docker's timeout.
- eb79ef0: feat(create-eventcatalog): new catalogs from the default template open on the catalog dashboard (counts and the architecture graph)

## 4.4.0-beta.3

### Patch Changes

- fc67125: fix(create-eventcatalog): link the `eventcatalog.auth.js` template to the authentication docs at their new address (`/docs/development/authentication/introduction`), rather than a page that no longer exists
- fc67125: feat(create-eventcatalog): new catalogs from the default template open on the catalog dashboard (counts and the architecture graph)

## 4.4.0-beta.2

### Patch Changes

- 1d6c716: Start the server in `Dockerfile.server` with the exec form (`CMD ["npm", "run", "start"]`), so `docker stop` and container shutdowns reach EventCatalog straight away instead of waiting for Docker's timeout.

## 4.4.0-beta.1

### Minor Changes

- 004e736: Anonymous telemetry stays on by default and can be turned off. Set `EVENTCATALOG_TELEMETRY_DISABLED` or `DO_NOT_TRACK` to `1` or `true`, or set `telemetry: false` in `eventcatalog.config.js`. When telemetry is off, EventCatalog skips collecting and hashing catalog content and does not send the build or create event. Telemetry requests time out after 2 seconds so a slow analytics host cannot stall `eventcatalog dev`, `eventcatalog build`, or `create-eventcatalog`.

## 4.3.14-beta.0

### Patch Changes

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

## 4.3.13

### Patch Changes

- 92829ed: feat(create-eventcatalog): add TypeScript, Python and Java usage examples to every message in the default template

## 4.3.12

### Patch Changes

- 5d91d02: feat(core): add `tsd` (trial start date) to `eventcatalog.config.js` on new catalogs and on dev/build for existing catalogs, and include it in create, dev and build analytics events
- 2c2cea7: Exclude generated `.astro/` caches from the Docker build context in all catalog templates.

## 4.3.12-beta.1

### Patch Changes

- 5d91d02: feat(core): add `tsd` (trial start date) to `eventcatalog.config.js` on new catalogs and on dev/build for existing catalogs, and include it in create, dev and build analytics events

## 4.3.12-beta.0

### Patch Changes

- Exclude generated `.astro/` caches from the Docker build context in all catalog templates.

## 4.3.11

### Patch Changes

- 790d5c8: Disable RSS by default in catalogs created using the default template.

## 4.3.10

### Patch Changes

- 55c993d: Add build-time link validation for static catalogs and fix broken resource reference links
  - New `linkValidation` config option checks internal links and anchors in generated HTML after static builds (warns by default, can be set to `error` or `ignore`, supports `ignore` globs)
  - `<ResourceRef>` now links teams, users, and custom pages without a version segment, resolves owners to the correct users or teams page, and resolves messages to the collection they actually live in
  - Catalog discovery, schema loading, design discovery, and the linter scanner now exclude `node_modules` so dependency example catalogs are never loaded as catalog resources
  - Default template containers now declare owners

## 4.3.9

### Patch Changes

- 75cd12d: feat(core): new `<ArchitectureGraph/>` MDX component to embed the D3 architecture graph in resource and custom documentation pages, focused on the page's resource

## 4.3.8

### Patch Changes

- c6cfda5: Add a federate script and ignore generated federation files in new catalogs.

## 4.3.7

### Patch Changes

- 3395e8c: fix: bump vulnerable dependencies flagged by npm audit (hono, mermaid, react-syntax-highlighter, uuid)

## 4.3.6

### Patch Changes

- d78b40e: chore(cli): updated logos for new catalogs
- 20f51e0: Default template now enables the visualiser and architecture graph, adds top-level diagrams to the navigation, and drops the duplicate component map from the Catalog domain page.

## 4.3.5

### Patch Changes

- c769012: feat(create-eventcatalog): optionally install EventCatalog Skills when scaffolding a new project, and surface the skills repo in the CLI banner

## 4.3.4

### Patch Changes

- bea8571: Rebuild the create-eventcatalog default template with a new e-commerce catalog (domains, systems, services, messages) and fix the collapsed vertical nav brand link alignment.

## 4.3.4-beta.0

### Patch Changes

- bea8571: Rebuild the create-eventcatalog default template with a new e-commerce catalog (domains, systems, services, messages) and fix the collapsed vertical nav brand link alignment.

## 4.3.3

### Patch Changes

- 1c080f5: Refresh README templates and CLI completion output, and add `editor` npm script that runs `@eventcatalog/editor`.

## 4.3.2

### Patch Changes

- cf1647c: Set `theme: 'sunset'` as the default theme across all project templates.

## 4.3.1

### Patch Changes

- 9cf2a80: Polish search result highlight styling and refresh default template branding.

## 4.3.0

### Minor Changes

- 61853ef: Add opt-in indexed full-content search powered by Pagefind. Enable by setting `search: { type: 'indexed' }` in `eventcatalog.config.js` to index markdown content across resources, custom docs, resource docs and changelogs. Resource search remains the default.

## 4.2.8

### Patch Changes

- c6a2625: Simplify E-Commerce domain template by removing target architecture section

## 4.2.7

### Patch Changes

- 5874143: Bundle EventCatalog docs into `@eventcatalog/core` so coding agents can read the source-of-truth documentation locally, and scaffold `AGENTS.md` / `CLAUDE.md` into new projects so agents are pointed at those bundled docs before making changes.

## 4.2.6

### Patch Changes

- b732d09: Refresh logo.png across all project templates to use the new EventCatalog logo.

## 4.2.5

### Patch Changes

- 141b7c1: Add `eventcatalog export` CLI command to export catalog as JSON using dumpCatalog SDK function

## 4.2.4

### Patch Changes

- cb40037: Improve generated README with getting started guide, AI tools, integrations, and learning resources

## 4.2.3

### Patch Changes

- 7a23aa2: add usage examples to all events with schemas in the default template

## 4.2.2

### Patch Changes

- 58fdcf2: fix dark mode for embedded Flow border and footer text by using theme CSS variables instead of hardcoded colors

## 4.2.1

### Patch Changes

- b058439: remove unused got and tar dependencies, bump cross-spawn to 6.0.6

## 4.2.0

### Minor Changes

- 19696f3: migrate sdk and create-eventcatalog packages into monorepo

## 4.2.0-beta.0

### Minor Changes

- 19696f3: migrate sdk and create-eventcatalog packages into monorepo

## 4.1.2

### Patch Changes

- 21b7e86: updated default catalog and added linter

## 4.1.1

### Patch Changes

- 3a15829: Remove default index page from template

## 4.1.0

### Minor Changes

- 2260af7: feat(cli): improve CLI UX with cleaner output

## 4.0.0

### Major Changes

- 1a1e50e: chore(sdk): updated default catalog config files for v3

## 3.1.3

### Patch Changes

- 23b4ad6: chore(cli): added onboarding call option

## 3.1.2

### Patch Changes

- 8a3531c: feat(core): added new channel 2.0 support for new catalogs

## 3.1.1

### Patch Changes

- 788651e: feat(core): added new channel 2.0 support for new catalogs
- 6470f31: feat(core): added new channel 2.0 support for new catalogs

## 3.1.0

### Minor Changes

- fcc8232: feat(core): added new channel 2.0 support for new catalogs

## 3.0.13

### Patch Changes

- 923aee9: fix(code): fixed graphql template

## 3.0.12

### Patch Changes

- 6d9b43e: feat(code): added new starter template for graphql

## 3.0.11

### Patch Changes

- ef28ab9: chore(core): updated default catalog to include entities

## 3.0.10

### Patch Changes

- d3aa09b: chore(cli): added output to catalog configs

## 3.0.9

### Patch Changes

- c22f0b4: chore(core): updated logs

## 3.0.8

### Patch Changes

- aa1c580: chore(core): updated astro versions
- e162579: feat(cli): llms txt is now enabled by default on new catalogs

## 3.0.7

### Patch Changes

- 975ba61: chore(cli): added apigateway template for create-catalog
- 25047cc: chore(cli): added eventbridge template to create-catalog-cli

## 3.0.6

### Patch Changes

- 2cb81d9: feat(cli): added confluent template

## 3.0.5

### Patch Changes

- f46e524: chore(sdk): added docker file for a server catalog

## 3.0.4

### Patch Changes

- ede050c: chore(cli): added .env files to all templates

## 3.0.3

### Patch Changes

- 518bf81: chore(cli): added env files to git ignore

## 3.0.2

### Patch Changes

- f50df4b: Added subdomain to template

## 3.0.1

### Patch Changes

- 7dc0541: chore(cli): adding new flow example

## 3.0.0

### Major Changes

- 7533525: chore(cli): moving to mdx files for catalogs

## 2.2.7

### Patch Changes

- e4fc580: chore(cli): updated default nav bar
- 1af508d: chore(core): updated the default app for users

## 2.2.6

### Patch Changes

- 27527ad: chore(core): updated the default app for users

## 2.2.5

### Patch Changes

- 9b9dfc0: feat(cli): default sidebar is now tree view

## 2.2.4

### Patch Changes

- 2a0e5b7: feat(core): added rss feed for all templates

## 2.2.3

### Patch Changes

- 5bef981: feat(cli): added users and teams to templates

## 2.2.2

### Patch Changes

- 39a318f: feat(cli): added openapi and asyncapi templates

## 2.2.1

### Patch Changes

- c2a57f6: chore(cli): added npmrc file to new projects

## 2.2.0

### Minor Changes

- e06496b: feat(cli): added ability to create empty project

## 2.1.1

### Patch Changes

- 7ab834c: feat(core): added ubiquitous language support

## 2.1.0

### Minor Changes

- 1ba28b3: chore(cli): updated the demo app that is installed

## 2.0.22

### Patch Changes

- 2c25837: feat(cli): added ability to set org name through CLI command

## 2.0.21

### Patch Changes

- 6ab5d28: chore(cli): added core as a required dep

## 2.0.20

### Patch Changes

- 321a2a0: chore(cli): removing dev deps no longer required

## 2.0.19

### Patch Changes

- 37469aa: fix(cli): fixed broken version of service in the catalog

## 2.0.18

### Patch Changes

- d0eb215: feat(cli): added tiles to the default template

## 2.0.17

### Patch Changes

- d0cc42a: chore(cli): added timestamps

## 2.0.16

### Patch Changes

- 26595e1: fix(cli): added missing dev dependency for diff

## 2.0.15

### Patch Changes

- 0b18c9f: feat(cli): adding analytics support

## 2.0.14

### Patch Changes

- f8aee0d: feat(cli): adding analytics support

## 2.0.13

### Patch Changes

- 3d5af84: chore(cli): removed the OpenAPI MDX component

## 2.0.12

### Patch Changes

- 4280606: Fix small spelling error

## 2.0.11

### Patch Changes

- c538ec7: fix(cli): fixed incorrect example version of inventory service

## 2.0.10

### Patch Changes

- 1c7e0db: fix(cli): fixed docker template for default example

## 2.0.9

### Patch Changes

- 6e392ce: fix(cli): adding missing types

## 2.0.8

### Patch Changes

- 27cd83e: feat(cli): adding flows to default example

## 2.0.7

### Patch Changes

- 64c8b0f: feat(cli): added changelog examples to default template

## 2.0.6

### Patch Changes

- f607f82: fix(cli): adding cross-env to devDeps
- c5a5117: feat(core):added ability to customize the landing page

## 2.0.5

### Patch Changes

- ad0c7b2: feat(cli): added generators
- e2e89a5: fix(cli): small fix to config file

## 2.0.4

### Patch Changes

- be82704: feat(cli): adding SchemaViewer component to default catalog on install.
- 536b6fc: feat(cli): added public folder on new catalog

## 2.0.3

### Patch Changes

- 84b76b4: feat(cli): added types to all config files that are created

## 2.0.2

### Patch Changes

- 11c24d3: feat(cli): adding preview and start commands

## 2.0.1

### Patch Changes

- aa79d69: chore(test): New version of the package
