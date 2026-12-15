# @eventcatalog/fitness

## 0.1.8

### Patch Changes

- Updated dependencies [438a904]
  - @eventcatalog/sdk@2.35.0

## 0.1.7

### Patch Changes

- Updated dependencies [0ef2884]
- Updated dependencies [547f6f5]
  - @eventcatalog/sdk@2.34.0

## 0.1.6

### Patch Changes

- Updated dependencies [b50344d]
  - @eventcatalog/sdk@2.33.2

## 0.1.5

### Patch Changes

- Updated dependencies [908bd74]
  - @eventcatalog/sdk@2.33.1

## 0.1.4

### Patch Changes

- Updated dependencies [e6aa9f4]
- Updated dependencies [e6aa9f4]
  - @eventcatalog/sdk@2.33.0

## 0.1.3

### Patch Changes

- Updated dependencies [c8b2e85]
  - @eventcatalog/sdk@2.32.2

## 0.1.2

### Patch Changes

- Updated dependencies [adfd873]
  - @eventcatalog/sdk@2.32.1

## 0.1.1

### Patch Changes

- Updated dependencies [de4a87a]
  - @eventcatalog/sdk@2.32.0

## 0.1.0

### Minor Changes

- 20f3ed3: feat: architecture fitness functions. Write your architecture rules as `*.fitness.ts` files in a `fitness/` folder (or next to a domain, system, service, message or data store), and run them with `npx eventcatalog fitness check` (or `npx @eventcatalog/cli fitness check`). Each function gets the resource it sits alongside and read-only access to the catalog through the SDK, returns the violations it finds, and the check prints the results, writes them to `.eventcatalog/fitness/results.json` and exits with 1 when a rule fails, so it can gate pull requests. New catalogs come with two starter fitness functions and an `npm run fitness` script.

### Patch Changes

- Updated dependencies [20f3ed3]
  - @eventcatalog/sdk@2.31.2
