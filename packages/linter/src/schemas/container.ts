import { z } from 'zod';
import { baseSchema, detailPanelPropertySchema, receivesPointerSchema, sendsPointerSchema } from './common';

export const containerSchema = z
  .object({
    container_type: z.enum([
      'database',
      'cache',
      'objectStore',
      'searchIndex',
      'dataWarehouse',
      'dataLake',
      'externalSaaS',
      'other',
    ]),
    technology: z.string().optional(),
    purpose: z.string().optional(),
    authoritative: z.boolean().optional().default(false),
    access_mode: z.enum(['read', 'write', 'readWrite', 'appendOnly']).optional(),
    classification: z.enum(['public', 'internal', 'confidential', 'regulated']).optional(),
    residency: z.string().optional(),
    retention: z.string().optional(),
    // Messages the container sends or receives itself, with no service doing it: e.g. change data capture (a DynamoDB
    // stream, Debezium), storage notifications (S3 events) or sink connectors (a topic loaded into a warehouse)
    sends: z.array(sendsPointerSchema).optional(),
    receives: z.array(receivesPointerSchema).optional(),
    detailsPanel: z
      .object({
        versions: detailPanelPropertySchema,
        repository: detailPanelPropertySchema,
        owners: detailPanelPropertySchema,
        changelog: detailPanelPropertySchema,
        attachments: detailPanelPropertySchema,
        services: detailPanelPropertySchema,
        flows: detailPanelPropertySchema,
        messages: detailPanelPropertySchema,
      })
      .optional(),
    services: z.array(z.any()).optional(),
    servicesThatWriteToContainer: z.array(z.any()).optional(),
    servicesThatReadFromContainer: z.array(z.any()).optional(),
    dataProductsThatWriteToContainer: z.array(z.any()).optional(),
    dataProductsThatReadFromContainer: z.array(z.any()).optional(),
  })
  .merge(baseSchema);
