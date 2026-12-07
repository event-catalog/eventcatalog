import { tool } from 'ai';
import { z } from 'astro/zod';
import {
  getResources as getResourcesImpl,
  getResource as getResourceImpl,
  getMessagesProducedOrConsumedByResource as getMessagesImpl,
  getProducersOfMessage as getProducersOfMessageImpl,
  getConsumersOfMessage as getConsumersOfMessageImpl,
  findResourcesByOwner as findResourcesByOwnerImpl,
  getTeam as getTeamImpl,
  analyzeChangeImpact as analyzeChangeImpactImpl,
  explainUbiquitousLanguageTerms as explainUbiquitousLanguageTermsImpl,
  getSchemaForResource as getSchemaImpl,
  getDataProductInputs as getDataProductInputsImpl,
  getDataProductOutputs as getDataProductOutputsImpl,
  getArchitectureDiagramAsMermaid as getArchitectureDiagramImpl,
  getCustomDocs as getCustomDocsImpl,
  searchCustomDocs as searchCustomDocsImpl,
  getCustomDoc as getCustomDocImpl,
  collectionSchema,
  resourceCollectionSchema,
  messageCollectionSchema,
  visualiserCollectionSchema,
  architectureDiagramDetailSchema,
  toolDescriptions,
} from '@features/tools/catalog-tools';

/** The assistant's built-in tools for reading the catalog. Versions are optional: leaving one out uses the latest. */
export const catalogChatTools = {
  getResources: tool({
    description: toolDescriptions.getResources,
    inputSchema: z.object({
      collection: collectionSchema
        .optional()
        .describe('The collection to list or search. Leave out to search every collection (a search term is then needed)'),
      search: z.string().optional().describe('Only resources whose id, name or summary matches this (case-insensitive)'),
      cursor: z.string().optional().describe('The nextCursor from the previous page, to get the next page'),
    }),
    execute: async ({ collection, search, cursor }) => {
      return await getResourcesImpl({ collection, search, cursor });
    },
  }),
  getResource: tool({
    description: toolDescriptions.getResource,
    inputSchema: z.object({
      collection: collectionSchema.describe('The collection to get the resource from'),
      id: z.string().describe('The id of the resource to get'),
      version: z.string().optional().describe('The version of the resource (omit for the latest)'),
    }),
    execute: async ({ collection, id, version }) => {
      return await getResourceImpl({ collection, id, version });
    },
  }),
  getMessagesProducedOrConsumedByResource: tool({
    description: toolDescriptions.getMessagesProducedOrConsumedByResource,
    inputSchema: z.object({
      resourceId: z.string().describe('The id of the resource to get the messages produced or consumed for'),
      resourceVersion: z.string().optional().describe('The version of the resource (omit for the latest)'),
      resourceCollection: resourceCollectionSchema
        .describe('The collection of the resource to get the messages produced or consumed for')
        .default('services'),
    }),
    execute: async ({ resourceId, resourceVersion, resourceCollection }) => {
      return await getMessagesImpl({ resourceId, resourceVersion, resourceCollection });
    },
  }),
  getProducersOfMessage: tool({
    description: toolDescriptions.getProducersOfMessage,
    inputSchema: z.object({
      messageId: z.string().describe('The id of the message to get the producers for'),
      messageVersion: z.string().optional().describe('The version of the message (omit for the latest)'),
      messageCollection: messageCollectionSchema.describe('The collection of the message').default('events'),
    }),
    execute: async ({ messageId, messageVersion, messageCollection }) => {
      return await getProducersOfMessageImpl({ messageId, messageVersion, messageCollection });
    },
  }),
  getConsumersOfMessage: tool({
    description: toolDescriptions.getConsumersOfMessage,
    inputSchema: z.object({
      messageId: z.string().describe('The id of the message to get the consumers for'),
      messageVersion: z.string().optional().describe('The version of the message (omit for the latest)'),
      messageCollection: messageCollectionSchema.describe('The collection of the message').default('events'),
    }),
    execute: async ({ messageId, messageVersion, messageCollection }) => {
      return await getConsumersOfMessageImpl({ messageId, messageVersion, messageCollection });
    },
  }),
  findResourcesByOwner: tool({
    description: toolDescriptions.findResourcesByOwner,
    inputSchema: z.object({
      ownerId: z.string().describe('The id of the owner (team or user) to find resources for'),
    }),
    execute: async ({ ownerId }) => {
      return await findResourcesByOwnerImpl({ ownerId });
    },
  }),
  getTeam: tool({
    description: toolDescriptions.getTeam,
    inputSchema: z.object({
      id: z.string().describe('The id of the team to get'),
    }),
    execute: async ({ id }) => {
      return await getTeamImpl({ id });
    },
  }),
  analyzeChangeImpact: tool({
    description: toolDescriptions.analyzeChangeImpact,
    inputSchema: z.object({
      messageId: z.string().describe('The id of the message to analyze impact for'),
      messageVersion: z.string().optional().describe('The version of the message (omit for the latest)'),
      messageCollection: messageCollectionSchema.describe('The collection of the message').default('events'),
    }),
    execute: async ({ messageId, messageVersion, messageCollection }) => {
      return await analyzeChangeImpactImpl({ messageId, messageVersion, messageCollection });
    },
  }),
  explainUbiquitousLanguageTerms: tool({
    description: toolDescriptions.explainUbiquitousLanguageTerms,
    inputSchema: z.object({
      domainId: z.string().optional().describe('The id of the domain to get terms for. Omit it to look across every domain.'),
      domainVersion: z.string().optional().describe('The version of the domain (omit for the latest)'),
      term: z.string().optional().describe('Only return terms whose name or id contains this text (case-insensitive)'),
      cursor: z.string().optional().describe('The nextCursor from the previous page, when looking across every domain'),
    }),
    execute: async (params) => {
      return await explainUbiquitousLanguageTermsImpl(params);
    },
  }),
  getSchemaForResource: tool({
    description: toolDescriptions.getSchemaForResource,
    inputSchema: z.object({
      resourceId: z.string().describe('The id of the resource to get the schema for'),
      resourceVersion: z.string().optional().describe('The version of the resource (omit for the latest)'),
      resourceCollection: resourceCollectionSchema
        .describe('The collection of the resource to get the schema for')
        .default('services'),
    }),
    execute: async ({ resourceId, resourceVersion, resourceCollection }) => {
      return await getSchemaImpl({ resourceId, resourceVersion, resourceCollection });
    },
  }),
  getDataProductInputs: tool({
    description: toolDescriptions.getDataProductInputs,
    inputSchema: z.object({
      dataProductId: z.string().describe('The id of the data product to get the inputs for'),
      dataProductVersion: z.string().optional().describe('The version of the data product (omit for the latest)'),
    }),
    execute: async ({ dataProductId, dataProductVersion }) => {
      return await getDataProductInputsImpl({ dataProductId, dataProductVersion });
    },
  }),
  getDataProductOutputs: tool({
    description: toolDescriptions.getDataProductOutputs,
    inputSchema: z.object({
      dataProductId: z.string().describe('The id of the data product to get the outputs for'),
      dataProductVersion: z.string().optional().describe('The version of the data product (omit for the latest)'),
    }),
    execute: async ({ dataProductId, dataProductVersion }) => {
      return await getDataProductOutputsImpl({ dataProductId, dataProductVersion });
    },
  }),
  getArchitectureDiagramAsMermaid: tool({
    description: toolDescriptions.getArchitectureDiagramAsMermaid,
    inputSchema: z.object({
      resourceId: z.string().describe('The id of the resource to get the architecture diagram for'),
      resourceVersion: z.string().optional().describe('The version of the resource (omit for the latest)'),
      resourceCollection: visualiserCollectionSchema
        .describe(
          'The collection of the resource (events, commands, queries, services, domains, systems, flows, containers, data-products)'
        )
        .default('services'),
      detail: architectureDiagramDetailSchema.optional(),
    }),
    execute: async ({ resourceId, resourceVersion, resourceCollection, detail }) => {
      return await getArchitectureDiagramImpl({ resourceId, resourceVersion, resourceCollection, detail });
    },
  }),
  getCustomDocs: tool({
    description: toolDescriptions.getCustomDocs,
    inputSchema: z.object({
      cursor: z.string().optional().describe('Pagination cursor from previous response'),
      search: z.string().optional().describe('Search term to filter docs by title, id, or summary (case-insensitive)'),
    }),
    execute: async ({ cursor, search }) => {
      return await getCustomDocsImpl({ cursor, search });
    },
  }),
  searchCustomDocs: tool({
    description: toolDescriptions.searchCustomDocs,
    inputSchema: z.object({
      query: z.string().describe('Full-text search query, e.g. keywords describing the topic to find'),
      limit: z.number().optional().describe('Maximum number of results to return (default 10)'),
    }),
    execute: async ({ query, limit }) => {
      return await searchCustomDocsImpl({ query, limit });
    },
  }),
  getCustomDoc: tool({
    description: toolDescriptions.getCustomDoc,
    inputSchema: z.object({
      id: z.string().describe('The id or slug of the custom documentation page'),
      section: z.string().optional().describe('Optional section heading to return only that section of the page'),
    }),
    execute: async ({ id, section }) => {
      return await getCustomDocImpl({ id, section });
    },
  }),
};
