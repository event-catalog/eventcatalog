import { z } from 'zod';
import { isValidVersionReference } from '../utils/versions';

export const badgeSchema = z.object({
  content: z.string(),
  backgroundColor: z.string(),
  textColor: z.string(),
  icon: z.string().optional(),
  url: z.string().optional(),
});

export const ownerReferenceSchema = z
  .union([
    // The ID of the user or team
    z.string(),
    // The full object with the ID and collection (keep compatibility with `reference`)
    z.object({
      id: z.string(),
      collection: z.enum(['users', 'teams']),
    }),
  ])
  .transform(
    // This transformation is needed to keep compatibility with `reference`.
    // The utilities `getTeams` and `getUsers` rely on this transformation.
    (lookup) => ({ id: typeof lookup === 'string' ? lookup : lookup.id })
  );

export const specificationSchema = z.union([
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
      icon: z.string().optional(),
      headers: z.record(z.string(), z.string()).optional(),
    })
  ),
]);

export const repositorySchema = z.object({
  language: z.string().optional(),
  url: z.string().optional(),
});

export const draftSchema = z.union([
  z.boolean(),
  z.object({
    title: z.string().optional(),
    message: z.string(),
  }),
]);

export const deprecatedSchema = z.union([
  z.object({
    message: z.string().optional(),
    date: z.union([z.string(), z.date()]).optional(),
  }),
  z.boolean().optional(),
]);

export const pointerSchema = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
});

export const resourcePointerSchema = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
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
    'adr',
  ]),
});

export const channelPointerSchema = z
  .object({
    parameters: z.record(z.string(), z.string()).optional(),
  })
  .merge(pointerSchema);

export const detailPanelPropertySchema = z
  .object({
    visible: z.boolean().optional(),
  })
  .optional();

// How a relationship's edge is drawn in diagrams: its words (in place of EventCatalog's) and a description
export const edgeSchema = z.object({
  label: z.string().optional(),
  description: z.string().optional(),
});

export const sendsPointerSchema = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  fields: z.array(z.string()).optional(),
  group: z.string().optional(),
  edge: edgeSchema.optional(),
  to: z
    .array(
      channelPointerSchema.extend({
        delivery_mode: z.enum(['push', 'pull', 'push-pull']).optional().default('push'),
      })
    )
    .optional(),
});

export const triggersPointerSchema = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  condition: z.string().optional(),
});

export const receivesPointerSchema = z.object({
  id: z.string(),
  version: z.string().optional().default('latest'),
  fields: z.array(z.string()).optional(),
  group: z.string().optional(),
  edge: edgeSchema.optional(),
  triggers: z.array(triggersPointerSchema).optional(),
  from: z
    .array(
      channelPointerSchema.extend({
        delivery_mode: z.enum(['push', 'pull', 'push-pull']).optional().default('push'),
      })
    )
    .optional(),
});

export const resourceReferenceSchema = pointerSchema;

/**
 * Accepts every version format EventCatalog core understands: strict semver (`1.2.3`),
 * number-like versions (`1`, `1.2`, `v1`, `V2.1`), `latest`, and semver ranges
 * (`^1.0.0`, `~1.2.0`, `1.x`, `0.0.x`).
 */
export const semverSchema = z
  .string()
  .refine((version) => version.trim() !== '' && isValidVersionReference(version), 'Invalid semantic version format');

export const sidebarSchema = z
  .object({
    label: z.string().optional(),
    badge: z.string().optional(),
    color: z.string().optional(),
    backgroundColor: z.string().optional(),
  })
  .optional();

export const stylesSchema = z
  .object({
    icon: z.string().optional(),
    node: z
      .object({
        color: z.string().optional(),
        label: z.string().optional(),
      })
      .optional(),
  })
  .optional();

export const resourceGroupSchema = z
  .array(
    z.object({
      id: z.string().optional(),
      title: z.string().optional(),
      items: z.array(resourcePointerSchema),
      limit: z.number().optional().default(10),
      sidebar: z.boolean().optional().default(true),
    })
  )
  .optional();

export const catalogMetadataSchema = z
  .object({
    path: z.string(),
    filePath: z.string(),
    astroContentFilePath: z.string(),
    publicPath: z.string(),
    type: z.string(),
  })
  .optional();

export const baseSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string().optional(),
  version: semverSchema,
  draft: z.union([z.boolean(), z.object({ title: z.string().optional(), message: z.string() })]).optional(),
  badges: z.array(badgeSchema).optional(),
  owners: z.array(ownerReferenceSchema).optional(),
  schemaPath: z.string().optional(),
  sidebar: sidebarSchema,
  repository: repositorySchema.optional(),
  specifications: specificationSchema.optional(),
  editUrl: z.string().optional(),
  resourceGroups: resourceGroupSchema,
  styles: stylesSchema,
  deprecated: deprecatedSchema.optional(),
  visualiser: z.boolean().optional(),
  attachments: z
    .array(
      z.union([
        z.string().url(),
        z.object({
          url: z.string().url(),
          title: z.string().optional(),
          type: z.string().optional(),
          description: z.string().optional(),
          icon: z.string().optional(),
        }),
      ])
    )
    .optional(),
  diagrams: z.array(pointerSchema).optional(),
  versions: z.array(z.string()).optional(),
  latestVersion: z.string().optional(),
  catalog: catalogMetadataSchema,
});
