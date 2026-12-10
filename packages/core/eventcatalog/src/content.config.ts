import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import { glob as globPackage } from 'glob';
import { v4 as uuidv4 } from 'uuid';
import { badge, ownerReference } from './content.config-shared-collections';
import { ADR_STATUS_VALUES } from './utils/collections/adr-constants';
import { PROPOSAL_STATUS_VALUES } from './utils/collections/proposal-constants';
import fs from 'fs';
import path from 'path';
import { userTeamDirectoryLoader } from './features/directory/user-team-directory';
import config from '@config';
import { schemaLoader } from './utils/collections/schema-loader';
import { globWithSafeWatcher, withFederatedContent, withIgnoredBuildArtifacts } from './utils/collections/glob-loader';
import { withExtensionProperties } from './utils/collections/extension-properties';
import { flowAnnotationSchema, flowStepSchema } from './utils/collections/flow-step-schema';
import { pointer } from './utils/collections/pointer-schema';

// Custom pages and resource docs collections
import { customPagesSchema, resourceDocsSchema, resourceDocCategoriesSchema } from './features/collections';

// Astro's root is the user's catalog. Keep loader paths relative to that root,
// independently of where generated metadata or the installed package lives.
export const catalogRoot = '.';
const projectDirectory = path.resolve(process.env.PROJECT_DIR || process.cwd());

const pages = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/pages/*.(md|mdx)']),
    base: catalogRoot,
  }),
  schema: z
    .object({
      id: z.string(),
    })
    .optional(),
});

const detailPanelPropertySchema = z.object({
  visible: z.boolean().optional(),
});

const channelPointer = z
  .object({
    parameters: z.record(z.string(), z.string()).optional(),
  })
  .extend(pointer.shape);

const schemaPointer = z.object({
  id: z.string().optional(),
  ref: z.string().optional(),
  file: z.string().optional(),
  path: z.string().optional(),
  name: z.string().optional(),
  format: z.string().optional(),
  environments: z.array(z.string()).optional(),
  default: z.boolean().optional(),
});

// How a relationship's edge is drawn in diagrams: its `label` (in place of EventCatalog's wording, e.g.
// "publishes event") and a `description`, shown when the label is hovered
const edgeSchema = z.object({
  label: z.string().optional(),
  description: z.string().optional(),
});

const sendsPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  fields: z.array(z.string()).optional(),
  group: z.string().optional(),
  edge: edgeSchema.optional(),
  to: z
    .array(
      z.object({
        ...channelPointer.shape,
        delivery_mode: z.enum(['push', 'pull', 'push-pull']).optional().default('push'),
      })
    )
    .optional(),
});

const triggersPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  condition: z.string().optional(),
});

const receivesPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  fields: z.array(z.string()).optional(),
  group: z.string().optional(),
  edge: edgeSchema.optional(),
  triggers: z.array(triggersPointer).optional(),
  from: z
    .array(
      z.object({
        ...channelPointer.shape,
        delivery_mode: z.enum(['push', 'pull', 'push-pull']).optional().default('push'),
      })
    )
    .optional(),
});

const resourcePointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  type: z.enum(['agent', 'service', 'event', 'command', 'query', 'flow', 'channel', 'domain', 'user', 'team', 'container']),
});

const directoryEntrySource = z.object({
  provider: z.string(),
  id: z.string().optional(),
  url: z.string().optional(),
});

const changelogs = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/changelog.(md|mdx)']),
    base: catalogRoot,
  }),
  schema: z.object({
    createdAt: z.date().optional(),
    badges: z.array(badge).optional(),
    // Used by eventcatalog
    version: z.string().optional(),
    versions: z.array(z.string()).optional(),
    latestVersion: z.string().optional(),
    catalog: z
      .object({
        path: z.string(),
        filePath: z.string(),
        publicPath: z.string(),
        type: z.string(),
      })
      .optional(),
  }),
});

const baseSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string().optional(),
  // version: z.union([z.string(), z.number()]),
  version: z.string(),
  draft: z.union([z.boolean(), z.object({ title: z.string().optional(), message: z.string() })]).optional(),
  badges: z.array(badge).optional(),
  owners: z.array(ownerReference).optional(),
  schemaPath: z.string().optional(),
  specifications: z
    .union([
      z.object({
        openapiPath: z.string().optional(),
        asyncapiPath: z.string().optional(),
        graphqlPath: z.string().optional(),
      }),
      z.array(
        z.object({
          type: z.enum(['openapi', 'asyncapi', 'graphql', 'generic']),
          path: z.string(),
          name: z.string().optional(),
          // Used by generic specifications only
          icon: z.string().optional(),
          headers: z.record(z.string(), z.string()).optional(),
        })
      ),
    ])
    .optional(),
  sidebar: z
    .object({
      label: z.string().optional(),
      badge: z.string().optional(),
      color: z.string().optional(),
      backgroundColor: z.string().optional(),
    })
    .optional(),
  repository: z
    .object({
      language: z.string().optional(),
      url: z.string().optional(),
    })
    .optional(),
  editUrl: z.string().optional(),
  resourceGroups: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().optional(),
        items: z.array(resourcePointer),
        limit: z.number().optional().default(10),
        sidebar: z.boolean().optional().default(true),
      })
    )
    .optional(),
  styles: z
    .object({
      icon: z.string().optional(),
      node: z
        .object({
          color: z.string().optional(),
          label: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  deprecated: z
    .union([
      z.object({
        message: z.string().optional(),
        date: z.union([z.string(), z.date()]).optional(),
      }),
      z.boolean().optional(),
    ])
    .optional(),
  visualiser: z.boolean().optional(),
  attachments: z
    .array(
      z.union([
        z.string().url(), // simple case
        z.object({
          url: z.string().url(),
          title: z.string().optional(),
          type: z.string().optional(), // e.g. "architecture-record", "diagram"
          description: z.string().optional(),
          icon: z.string().optional(),
        }),
      ])
    )
    .optional(),
  diagrams: z.array(pointer).optional(),
  // Used by eventcatalog
  versions: z.array(z.string()).optional(),
  latestVersion: z.string().optional(),
  catalog: z
    .object({
      path: z.string(),
      filePath: z.string(),
      publicPath: z.string(),
      type: z.string(),
    })
    .optional(),
});

const agentBaseSchema = baseSchema.omit({ specifications: true });

const flows = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/flows/**/index.(md|mdx)', '**/flows/**/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        detailsPanel: z
          .object({
            owners: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
          })
          .optional(),
        steps: z.array(flowStepSchema),
        annotations: z.array(flowAnnotationSchema).optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const operationSchema = z
  .object({
    method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'QUERY']).optional(),
    path: z.string().optional(),
    statusCodes: z.array(z.string()).optional(),
  })
  .optional();

const messageDetailsPanelPropertySchema = z.object({
  producers: detailPanelPropertySchema.optional(),
  consumers: detailPanelPropertySchema.optional(),
  triggers: detailPanelPropertySchema.optional(),
  triggeredBy: detailPanelPropertySchema.optional(),
  channels: detailPanelPropertySchema.optional(),
  versions: detailPanelPropertySchema.optional(),
  repository: detailPanelPropertySchema.optional(),
  owners: detailPanelPropertySchema.optional(),
  changelog: detailPanelPropertySchema.optional(),
  attachments: detailPanelPropertySchema.optional(),
});

const events = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/events/*/index.(md|mdx)', '**/events/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data, ...rest }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        // Used by users
        operation: operationSchema,
        // Used by eventcatalog
        producers: z.array(reference('services')).optional(),
        consumers: z.array(reference('services')).optional(),
        channels: z.array(channelPointer).optional(),
        schemas: z.array(schemaPointer).optional(),
        messageChannels: z.array(reference('channels')).optional(),
        detailsPanel: messageDetailsPanelPropertySchema.optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const commands = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/commands/*/index.(md|mdx)', '**/commands/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        // Used by users
        operation: operationSchema,
        // Used by eventcatalog
        producers: z.array(reference('services')).optional(),
        consumers: z.array(reference('services')).optional(),
        channels: z.array(channelPointer).optional(),
        schemas: z.array(schemaPointer).optional(),
        detailsPanel: messageDetailsPanelPropertySchema.optional(),
        messageChannels: z.array(reference('channels')).optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const queries = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/queries/*/index.(md|mdx)', '**/queries/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        // Used by users
        operation: operationSchema,
        // Used by eventcatalog
        producers: z.array(reference('services')).optional(),
        consumers: z.array(reference('services')).optional(),
        channels: z.array(channelPointer).optional(),
        schemas: z.array(schemaPointer).optional(),
        detailsPanel: messageDetailsPanelPropertySchema.optional(),
        messageChannels: z.array(reference('channels')).optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const dataProductOutputPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  contract: z
    .object({
      path: z.string(),
      name: z.string(),
      type: z.string().optional(),
    })
    .optional(),
});

const dataProducts = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/data-products/*/index.(md|mdx)', '**/data-products/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        inputs: z.array(pointer).optional(),
        outputs: z.array(dataProductOutputPointer).optional(),
        detailsPanel: z
          .object({
            domains: detailPanelPropertySchema.optional(),
            inputs: detailPanelPropertySchema.optional(),
            outputs: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            flows: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const services = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent([
        'domains/*/services/*/index.(md|mdx)',
        'domains/*/services/*/versioned/*/index.(md|mdx)',

        // Capture subdomain folders
        'domains/*/subdomains/*/services/*/index.(md|mdx)',
        'domains/*/subdomains/*/services/*/versioned/*/index.(md|mdx)',

        // Capture services inside systems
        'systems/*/services/*/index.(md|mdx)',
        'systems/*/services/*/versioned/*/index.(md|mdx)',
        'domains/*/systems/*/services/*/index.(md|mdx)',
        'domains/*/systems/*/services/*/versioned/*/index.(md|mdx)',
        'domains/*/subdomains/*/systems/*/services/*/index.(md|mdx)',
        'domains/*/subdomains/*/systems/*/services/*/versioned/*/index.(md|mdx)',

        // Capture services in the root
        'services/*/index.(md|mdx)', // ✅ Capture only services markdown files
        'services/*/versioned/*/index.(md|mdx)', // ✅ Capture versioned files inside services
      ])
    ),
    base: catalogRoot,
    generateId: ({ data, ...rest }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        sends: z.array(sendsPointer).optional(),
        receives: z.array(receivesPointer).optional(),
        entities: z.array(pointer).optional(),
        writesTo: z.array(pointer).optional(),
        readsFrom: z.array(pointer).optional(),
        flows: z.array(pointer).optional(),
        externalSystem: z.boolean().optional(),
        detailsPanel: z
          .object({
            domains: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            specifications: detailPanelPropertySchema.optional(),
            entities: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            containers: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const agentTool = z.object({
  name: z.string(),
  type: z.string(),
  icon: z.string().optional(),
  url: z.string().optional(),
  description: z.string().optional(),
});

const agentModel = z.object({
  provider: z.string().optional(),
  name: z.string().optional(),
  version: z.string().optional(),
});

const agents = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/agents/*/index.(md|mdx)', '**/agents/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        sends: z.array(sendsPointer).optional(),
        receives: z.array(receivesPointer).optional(),
        writesTo: z.array(pointer).optional(),
        readsFrom: z.array(pointer).optional(),
        flows: z.array(pointer).optional(),
        model: agentModel.optional(),
        tools: z.array(agentTool).optional(),
        specifications: z.undefined().optional(),
        detailsPanel: z
          .object({
            domains: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            containers: detailPanelPropertySchema.optional(),
            tools: detailPanelPropertySchema.optional(),
            model: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

// ADRs need a status and a date, and say so when they're missing or invalid. Astro's own message for
// a missing or unreadable date was "Expected type date, received object", with the field name garbled.
const adrStatus = z.enum(ADR_STATUS_VALUES, {
  error: (issue) =>
    issue.input === undefined ? `Required: one of ${ADR_STATUS_VALUES.map((value) => `"${value}"`).join(', ')}` : undefined,
});
const adrDate = z.preprocess(
  // Converted to a date only when it's set: a missing date coerced first became an invalid date
  (value) => (value == null ? value : new Date(value as string | number | Date)),
  z.date({
    error: (issue) =>
      issue.input === undefined
        ? 'Required: a date, e.g. 2026-06-01'
        : issue.input instanceof Date
          ? 'Invalid date: use a date, e.g. 2026-06-01'
          : undefined,
  })
);

const adrPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
});

const adrResourcePointer = adrPointer.extend({
  type: z.enum([
    'agent',
    'service',
    'event',
    'command',
    'query',
    'flow',
    'channel',
    'domain',
    'system',
    'user',
    'team',
    'container',
    'entity',
    'diagram',
    'data-product',
  ]),
});

const adrs = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/adrs/*/index.(md|mdx)', '**/adrs/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => `${data.id}-${data.version}`,
  }),
  schema: withExtensionProperties(
    z
      .object({
        status: adrStatus,
        date: adrDate,
        decisionMakers: z.array(ownerReference).optional(),
        appliesTo: z.array(adrResourcePointer).optional(),
        supersedes: z.array(adrPointer).optional(),
        supersededBy: z.array(adrPointer).optional(),
        amends: z.array(adrPointer).optional(),
        amendedBy: z.array(adrPointer).optional(),
        related: z.array(adrPointer).optional(),
        detailsPanel: z
          .object({
            status: detailPanelPropertySchema.optional(),
            date: detailPanelPropertySchema.optional(),
            decisionMakers: detailPanelPropertySchema.optional(),
            appliesTo: detailPanelPropertySchema.optional(),
            relationships: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

// Proposals are ideas and designs that haven't been decided or built yet. They point at the
// resources they could impact and the decision records that came out of them.
const proposalStatus = z.enum(PROPOSAL_STATUS_VALUES, {
  error: (issue) =>
    issue.input === undefined ? `Required: one of ${PROPOSAL_STATUS_VALUES.map((value) => `"${value}"`).join(', ')}` : undefined,
});

const proposals = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/proposals/*/index.(md|mdx)', '**/proposals/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => `${data.id}-${data.version}`,
  }),
  schema: withExtensionProperties(
    z
      .object({
        status: proposalStatus,
        date: adrDate.optional(),
        authors: z.array(ownerReference).optional(),
        impacts: z.array(adrResourcePointer).optional(),
        decisions: z.array(adrPointer).optional(),
        // The proposals this one replaces, and the ones that replace it, so the history can be followed
        supersedes: z.array(adrPointer).optional(),
        supersededBy: z.array(adrPointer).optional(),
        detailsPanel: z
          .object({
            status: detailPanelPropertySchema.optional(),
            date: detailPanelPropertySchema.optional(),
            authors: detailPanelPropertySchema.optional(),
            impacts: detailPanelPropertySchema.optional(),
            decisions: detailPanelPropertySchema.optional(),
            diagrams: detailPanelPropertySchema.optional(),
            relationships: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

// 1) Put this near your other enums/utilities
const containerTypeEnum = z.enum([
  // Core
  'database',
  'cache',
  'objectStore',
  'searchIndex',
  'dataWarehouse',
  'dataLake',
  'externalSaaS',
  // Fallback
  'other',
]);

const accessModeEnum = z.enum(['read', 'write', 'readWrite', 'appendOnly']);
const dataClassificationEnum = z.enum(['public', 'internal', 'confidential', 'regulated']);

const containers = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/containers/**/index.(md|mdx)', '**/containers/**/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        container_type: containerTypeEnum, // <— the important discriminator inside DataContainer
        technology: z.string().optional(), // e.g. "postgres@14", "kafka", "s3"
        purpose: z.string().optional(),
        authoritative: z.boolean().optional().default(false),
        access_mode: accessModeEnum.optional(), // read/write/readWrite/appendOnly
        classification: dataClassificationEnum.optional(),
        residency: z.string().optional(),
        retention: z.string().optional(),
        // Messages the container sends or receives itself, with no service doing it: e.g. change data capture
        // (a DynamoDB stream, Debezium), storage notifications (S3 events) or sink connectors (a topic into Snowflake)
        sends: z.array(sendsPointer).optional(),
        receives: z.array(receivesPointer).optional(),
        // details panel toggles (aligns with your pattern)
        detailsPanel: z
          .object({
            versions: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            attachments: detailPanelPropertySchema.optional(),
            services: detailPanelPropertySchema.optional(),
            flows: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
          })
          .optional(),
        services: z.array(reference('services')).optional(),

        servicesThatWriteToContainer: z.array(reference('services')).optional(),
        servicesThatReadFromContainer: z.array(reference('services')).optional(),
        dataProductsThatWriteToContainer: z.array(reference('data-products')).optional(),
        dataProductsThatReadFromContainer: z.array(reference('data-products')).optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const customPages = defineCollection({
  loader: globWithSafeWatcher({
    // any number of child folders
    pattern: withIgnoredBuildArtifacts(['docs/*.(md|mdx)', 'docs/**/*.@(md|mdx)']),
    base: catalogRoot,
  }),
  schema: customPagesSchema,
});

const resourceDocs = defineCollection({
  loader: globWithSafeWatcher({
    // Resource-level docs are restricted to known resource paths.
    // This avoids scanning external docs such as node_modules/**/docs.
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent([
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/docs/**/*.@(md|mdx)',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/docs/*.@(md|mdx)',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/versioned/*/docs/**/*.@(md|mdx)',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/versioned/*/docs/*.@(md|mdx)',
        'domains/**/docs/**/*.@(md|mdx)',
        'domains/**/docs/*.@(md|mdx)',
      ])
    ),
    base: catalogRoot,
  }),
  schema: resourceDocsSchema,
});

const resourceDocCategories = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent([
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/docs/**/category.json',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/docs/**/_category_.json',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/versioned/*/docs/**/category.json',
        '{agents,events,commands,queries,services,flows,containers,channels,entities,data-products,systems}/**/versioned/*/docs/**/_category_.json',
        'domains/**/docs/**/category.json',
        'domains/**/docs/**/_category_.json',
        'domains/**/docs/category.json',
        'domains/**/docs/_category_.json',
      ])
    ),
    base: catalogRoot,
  }),
  schema: resourceDocCategoriesSchema,
});

const domains = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent([
        // ✅ Strictly include only index.md at the expected levels
        'domains/*/index.(md|mdx)',
        'domains/*/versioned/*/index.(md|mdx)',

        // Capture subdomain folders
        'domains/*/subdomains/*/index.(md|mdx)',
        'domains/*/subdomains/*/versioned/*/index.(md|mdx)',
      ])
    ),
    base: catalogRoot,
    generateId: ({ data, ...rest }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        services: z.array(pointer).optional(),
        agents: z.array(pointer).optional(),
        domains: z.array(pointer).optional(),
        systems: z.array(pointer).optional(),
        entities: z.array(pointer).optional(),
        'data-products': z.array(pointer).optional(),
        flows: z.array(pointer).optional(),
        // Proposals that belong to this domain, listed on its Proposals page
        proposals: z.array(pointer).optional(),
        sends: z.array(sendsPointer).optional(),
        receives: z.array(receivesPointer).optional(),
        detailsPanel: z
          .object({
            parentDomains: detailPanelPropertySchema.optional(),
            subdomains: detailPanelPropertySchema.optional(),
            systems: detailPanelPropertySchema.optional(),
            services: detailPanelPropertySchema.optional(),
            entities: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
            ubiquitousLanguage: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            attachments: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

// A relationship from one system to another, used by the System Diagram.
// Source-declared and one-directional. Its edge's words are `edge.label`, or (as before `edge`) `label`; a
// relationship without either is treated as having no edge (it is skipped when drawing the diagram).
const systemRelationshipPointer = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  label: z.string().optional(),
  edge: edgeSchema.optional(),
});

// An actor (a person/role) that interacts with a system on the Context Diagram.
// Actors are inline (not a collection) — `id` is the actor's node id, used to
// de-duplicate the same actor referenced from multiple systems.
// `direction` controls the edge arrow: `inbound` = actor -> system (e.g. "logs into"),
// `outbound` = system -> actor (e.g. "sends email to"). Defaults to inbound.
const systemActorRelationship = z.object({
  id: z.string(),
  name: z.string().optional(),
  // Its edge's words: `edge.label`, or (as before `edge`) `label`
  label: z.string().optional(),
  edge: edgeSchema.optional(),
  direction: z.enum(['inbound', 'outbound']).optional().default('inbound'),
});

const systems = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts([
      '**/systems/**/index.(md|mdx)',
      '**/systems/**/versioned/*/index.(md|mdx)',
      // Systems can contain nested resource folders (containers, diagrams, services, etc.).
      // Those nested resources are loaded by their own collections — exclude their index files
      // here so they are not mistaken for systems. Nested `systems/` folders are still allowed.
      '!**/systems/**/agents/**',
      '!**/systems/**/services/**',
      '!**/systems/**/events/**',
      '!**/systems/**/commands/**',
      '!**/systems/**/queries/**',
      '!**/systems/**/flows/**',
      '!**/systems/**/channels/**',
      '!**/systems/**/entities/**',
      '!**/systems/**/containers/**',
      '!**/systems/**/diagrams/**',
      '!**/systems/**/data-products/**',
      '!**/systems/**/adrs/**',
      '!**/systems/**/proposals/**',
      '!**/systems/**/docs/**',
    ]),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        // Whether the system belongs to your organisation (`internal`) or is a
        // third-party/SaaS system you integrate with (`external`, e.g. "Resend",
        // "Stripe"). External systems are shaded in the node-graph. Defaults to internal.
        scope: z.enum(['internal', 'external']).optional().default('internal'),
        services: z.array(pointer).optional(),
        flows: z.array(pointer).optional(),
        // Proposals that belong to this system, listed on its Proposals page
        proposals: z.array(pointer).optional(),
        entities: z.array(pointer).optional(),
        containers: z.array(pointer).optional(),
        relationships: z.array(systemRelationshipPointer).optional(),
        actors: z.array(systemActorRelationship).optional(),
        detailsPanel: z
          .object({
            versions: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            attachments: detailPanelPropertySchema.optional(),
            services: detailPanelPropertySchema.optional(),
            flows: detailPanelPropertySchema.optional(),
            entities: detailPanelPropertySchema.optional(),
            containers: detailPanelPropertySchema.optional(),
            diagrams: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const channels = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/channels/**/index.(md|mdx)', '**/channels/**/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        channels: z.array(channelPointer).optional(),
        address: z.string().optional(),
        protocols: z.array(z.string()).optional(),
        deliveryGuarantee: z.enum(['at-most-once', 'at-least-once', 'exactly-once']).optional(),
        routes: z.array(channelPointer).optional(),
        // Where messages go when they can't be delivered or processed (e.g. an SQS redrive policy, a RabbitMQ
        // dead letter exchange). The channel it points to is shown as a dead letter channel.
        deadLetterChannel: channelPointer.optional(),
        // How it delivers messages: a queue gives each message to one consumer, a topic gives every subscription
        // its own copy, and a stream is an ordered log consumers read at their own offset (e.g. a Kafka topic)
        type: z.enum(['queue', 'topic', 'stream']).optional(),
        parameters: z
          .record(
            z.string(),
            z.object({
              enum: z.array(z.string()).optional(),
              default: z.string().optional(),
              examples: z.array(z.string()).optional(),
              description: z.string().optional(),
            })
          )
          .optional(),
        messages: z.array(z.object({ collection: z.string(), name: z.string(), ...pointer.shape })).optional(),
        detailsPanel: z
          .object({
            producers: detailPanelPropertySchema.optional(),
            consumers: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
            protocols: detailPanelPropertySchema.optional(),
            parameters: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            repository: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            attachments: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const ubiquitousLanguages = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent(['domains/*/ubiquitous-language.(md|mdx)', 'domains/*/subdomains/*/ubiquitous-language.(md|mdx)'])
    ),
    base: catalogRoot,
    generateId: ({ data }) => {
      // File has no id, so we need to generate one
      return uuidv4();
    },
  }),
  schema: z.object({
    editUrl: z.string().optional(),
    dictionary: z
      .array(
        z.object({
          id: z.string(),
          name: z.string(),
          summary: z.string().optional(),
          description: z.string().optional(),
          icon: z.string().optional(),
          editUrl: z.string().optional(),
        })
      )
      .optional(),
  }),
});

interface EntityPropertySchema {
  name: string;
  type: string;
  required?: boolean;
  description?: string;
  references?: string;
  referencesIdentifier?: string;
  referenceTarget?: 'entity';
  relationType?: string;
  enum?: string[];
  properties?: EntityPropertySchema[];
  items?: {
    type: string;
    properties?: EntityPropertySchema[];
  };
}

const entityPropertySchema: z.ZodType<EntityPropertySchema> = z.lazy(() =>
  z.object({
    name: z.string(),
    type: z.string(),
    required: z.boolean().optional(),
    description: z.string().optional(),
    references: z.string().optional(),
    referencesIdentifier: z.string().optional(),
    referenceTarget: z.literal('entity').optional(),
    relationType: z.string().optional(),
    enum: z.array(z.string()).optional(),
    properties: z.array(entityPropertySchema).optional(),
    items: z
      .object({
        type: z.string(),
        properties: z.array(entityPropertySchema).optional(),
      })
      .optional(),
  })
);

const entities = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/entities/*/index.(md|mdx)', '**/entities/*/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data, ...rest }) => {
      return `${data.id}-${data.version}`;
    },
  }),
  schema: withExtensionProperties(
    z
      .object({
        aggregateRoot: z.boolean().optional(),
        identifier: z.string().optional(),
        properties: z.array(entityPropertySchema).optional(),
        services: z.array(reference('services')).optional(),
        domains: z.array(reference('domains')).optional(),
        detailsPanel: z
          .object({
            domains: detailPanelPropertySchema.optional(),
            services: detailPanelPropertySchema.optional(),
            messages: detailPanelPropertySchema.optional(),
            versions: detailPanelPropertySchema.optional(),
            owners: detailPanelPropertySchema.optional(),
            changelog: detailPanelPropertySchema.optional(),
            attachments: detailPanelPropertySchema.optional(),
          })
          .optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const users = defineCollection({
  loader: userTeamDirectoryLoader({
    collection: 'users',
    storePath: path.join(projectDirectory, '.eventcatalog/store/directory.json'),
    sources: config.directory?.sources,
    conflictStrategy: config.directory?.conflictStrategy,
    local: {
      pattern: withIgnoredBuildArtifacts(withFederatedContent('users/*.(md|mdx)')),
      base: catalogRoot,
      generateId: ({ data }) => data.id as string,
    },
  }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    avatarUrl: z.string().optional(),
    role: z.string().optional(),
    source: directoryEntrySource.optional(),
    readOnly: z.boolean().optional(),
    email: z.string().optional(),
    slackDirectMessageUrl: z.string().optional(),
    msTeamsDirectMessageUrl: z.string().optional(),
    ownedAgents: z.array(reference('agents')).optional(),
    ownedDomains: z.array(reference('domains')).optional(),
    ownedServices: z.array(reference('services')).optional(),
    ownedEvents: z.array(reference('events')).optional(),
    ownedCommands: z.array(reference('commands')).optional(),
    ownedQueries: z.array(reference('queries')).optional(),
    associatedTeams: z.array(reference('teams')).optional(),
  }),
});

const teams = defineCollection({
  loader: userTeamDirectoryLoader({
    collection: 'teams',
    storePath: path.join(projectDirectory, '.eventcatalog/store/directory.json'),
    sources: config.directory?.sources,
    conflictStrategy: config.directory?.conflictStrategy,
    local: {
      pattern: withIgnoredBuildArtifacts(withFederatedContent('teams/*.(md|mdx)')),
      base: catalogRoot,
      generateId: ({ data }) => data.id as string,
    },
  }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    summary: z.string().optional(),
    email: z.string().optional(),
    source: directoryEntrySource.optional(),
    readOnly: z.boolean().optional(),
    slackDirectMessageUrl: z.string().optional(),
    msTeamsDirectMessageUrl: z.string().optional(),
    members: z.array(reference('users')).optional(),
    ownedAgents: z.array(reference('agents')).optional(),
    ownedCommands: z.array(reference('commands')).optional(),
    ownedQueries: z.array(reference('queries')).optional(),
    ownedDomains: z.array(reference('domains')).optional(),
    ownedServices: z.array(reference('services')).optional(),
    ownedEvents: z.array(reference('events')).optional(),
  }),
});

const designs = defineCollection({
  loader: async () => {
    const data = await globPackage('**/**/*.ecstudio', { cwd: projectDirectory, ignore: ['dist/**', '**/node_modules/**'] });
    // File all the files in the designs folder
    // Limit 3 designs community edition?
    const files = data.reduce<{ id: string; name: string }[]>((acc, filePath) => {
      try {
        const data = fs.readFileSync(path.join(projectDirectory, filePath), 'utf-8');
        const json = JSON.parse(data);
        return [...acc, { ...json }];
      } catch (error) {
        console.error('Error loading design', error);
        return acc;
      }
    }, []);
    return files;
  },
  schema: z.object({
    id: z.string(),
    name: z.string(),
    creationDate: z.string(),
    source: z.string(),
    nodes: z.any(),
    edges: z.any(),
    viewport: z.any(),
    version: z.string(),
  }),
});

const diagrams = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts(['**/diagrams/**/index.(md|mdx)', '**/diagrams/**/versioned/*/index.(md|mdx)']),
    base: catalogRoot,
    generateId: ({ data }) => `${data.id}-${data.version}`,
  }),
  schema: withExtensionProperties(
    z
      .object({
        id: z.string(),
        name: z.string(),
        version: z.string(),
        summary: z.string().optional(),
      })
      .extend(baseSchema.shape)
  ),
});

const schemas = defineCollection({
  loader: schemaLoader({
    messages: {
      pattern: withIgnoredBuildArtifacts([
        '**/events/*/index.{md,mdx}',
        '**/events/*/versioned/*/index.{md,mdx}',
        '**/commands/*/index.{md,mdx}',
        '**/commands/*/versioned/*/index.{md,mdx}',
        '**/queries/*/index.{md,mdx}',
        '**/queries/*/versioned/*/index.{md,mdx}',
      ]) as string[],
      base: projectDirectory,
    },
    sources: config.schemas?.sources ?? [],
  }),
  schema: z
    .object({
      format: z.string(),
      schemaId: z.string().optional(),
      ref: z.string().optional(),
      content: z.string().optional(),
      file: z.string().optional(),
      filePath: z.string().optional(),
      environments: z.array(z.string()).optional(),
      default: z.boolean().optional(),
      latest: z.boolean().optional(),
      message: z.object({
        collectionName: z.enum(['events', 'commands', 'queries']),
        id: z.string(),
        name: z.string().optional(),
        version: z.string(),
        summary: z.string().optional(),
        owners: z.array(z.string()).optional(),
      }),
      source: z.object({
        provider: z.string(),
        id: z.string().optional(),
        path: z.string().optional(),
        url: z.string().optional(),
        ref: z.string().optional(),
        branch: z.string().optional(),
        repository: z.string().optional(),
        commit: z.string().optional(),
        createdAt: z.string().optional(),
        updatedAt: z.string().optional(),
      }),
      readOnly: z.boolean().optional(),
    })
    .extend(baseSchema.shape),
});

// Optional `sidebar.json` next to a resource's index.mdx. When present it fully
// replaces the generated sidebar for that resource (see stores/sidebar-store/custom-sidebar.ts).
const sidebarLinkSchema = z
  .object({
    title: z.string(),
    href: z.string(),
    icon: z.string().optional(),
  })
  .strict();

// { "title": "Runbooks", "icon": "Siren", "collapsed": true, "pages": [...] } (custom group).
// Groups nest: a page can itself be a group, rendered as a subsection.
type SidebarGroupInput = {
  title: string;
  icon?: string;
  collapsed?: boolean;
  pages: Array<string | z.input<typeof sidebarLinkSchema> | SidebarGroupInput>;
};
const sidebarGroupSchema: z.ZodType<SidebarGroupInput> = z.lazy(() =>
  z
    .object({
      title: z.string(),
      icon: z.string().optional(),
      collapsed: z.boolean().optional(),
      // "$quick-reference", "[[service|OrderService@1.0.0]]", "[[doc|guides/sla]]", { title, href } or a nested group
      pages: z.array(z.union([z.string(), sidebarLinkSchema, sidebarGroupSchema])),
    })
    .strict()
);

const sidebarSchema = z
  .object({
    $schema: z.string().optional(),
    sections: z.array(
      z.union([
        // "$quick-reference" (predefined section)
        z.string(),
        // { "section": "$owners", "title": "Team", "collapsed": false } (predefined section, adjusted)
        z
          .object({
            section: z.string(),
            title: z.string().optional(),
            icon: z.string().optional(),
            collapsed: z.boolean().optional(),
          })
          .strict(),
        sidebarGroupSchema,
      ])
    ),
  })
  .strict();

const sidebars = defineCollection({
  loader: globWithSafeWatcher({
    // Anchored to the resource roots (like resourceDocCategories) so an unrelated
    // sidebar.json elsewhere in the project — or the public/generated mirror — is ignored.
    pattern: withIgnoredBuildArtifacts(
      withFederatedContent([
        '{services,events,commands,queries,flows,containers,channels,entities,data-products,systems,agents,adrs,proposals}/**/sidebar.json',
        'domains/**/sidebar.json',
      ])
    ),
    base: catalogRoot,
  }),
  schema: sidebarSchema,
});

/**
 * Usage examples: Markdown or MDX files inside a message's `examples/` folder. Loaded as a
 * collection so they render through the MDX pipeline with EventCatalog's custom components.
 */
const examples = defineCollection({
  loader: globWithSafeWatcher({
    pattern: withIgnoredBuildArtifacts([
      '**/events/*/examples/**/*.(md|mdx)',
      '**/events/*/versioned/*/examples/**/*.(md|mdx)',
      '**/commands/*/examples/**/*.(md|mdx)',
      '**/commands/*/versioned/*/examples/**/*.(md|mdx)',
      '**/queries/*/examples/**/*.(md|mdx)',
      '**/queries/*/versioned/*/examples/**/*.(md|mdx)',
    ]),
    base: catalogRoot,
    generateId: ({ entry }) => entry,
  }),
  schema: z.object({
    title: z.string().optional(),
    summary: z.string().optional(),
  }),
});

export const collections = {
  events,
  commands,
  queries,
  examples,
  services,
  agents,
  adrs,
  proposals,
  channels,
  users,
  teams,
  domains,
  systems,
  flows,
  pages,
  changelogs,
  containers,

  // Data Product Collections
  'data-products': dataProducts,

  // DDD Collections
  ubiquitousLanguages,
  entities,

  // Documentation Collections
  customPages,
  resourceDocs,
  resourceDocCategories,

  // EventCatalog Studio Collections
  designs,

  // Diagrams Collection
  diagrams,

  // Generated from message schema references
  schemas,

  // Optional per-resource sidebar overrides (sidebar.json)
  sidebars,
};
