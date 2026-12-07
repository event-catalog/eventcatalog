import { describe, expect, it } from 'vitest';
import type { z } from 'astro/zod';
import { catalogChatTools } from '../chat-tools';

const inputSchemaOf = (toolName: keyof typeof catalogChatTools) =>
  catalogChatTools[toolName].inputSchema as unknown as z.ZodObject<z.ZodRawShape>;

describe('catalogChatTools', () => {
  it.each([
    ['getResource', { collection: 'services', id: 'OrdersService' }],
    ['getMessagesProducedOrConsumedByResource', { resourceId: 'OrdersService', resourceCollection: 'services' }],
    ['getSchemaForResource', { resourceId: 'OrderPlaced', resourceCollection: 'events' }],
    ['getDataProductInputs', { dataProductId: 'OrderAnalytics' }],
    ['getDataProductOutputs', { dataProductId: 'OrderAnalytics' }],
    ['getArchitectureDiagramAsMermaid', { resourceId: 'OrdersService', resourceCollection: 'services' }],
  ] as const)(
    'when the model calls %s without a version, the call is accepted (the latest version is used)',
    (toolName, input) => {
      const result = inputSchemaOf(toolName).safeParse(input);

      expect(result.success).toBe(true);
    }
  );

  it('every version field of every built-in tool is optional, so the model never has to guess one', () => {
    const requiredVersionFields = Object.entries(catalogChatTools).flatMap(([toolName, definition]) => {
      const shape = (definition.inputSchema as unknown as z.ZodObject<z.ZodRawShape>).shape;
      return Object.entries(shape)
        .filter(([field, schema]) => /version$/i.test(field) && !(schema as z.ZodType).isOptional())
        .map(([field]) => `${toolName}.${field}`);
    });

    expect(requiredVersionFields).toEqual([]);
  });
});
