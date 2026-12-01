import { z } from 'zod';
import { baseSchema, detailPanelPropertySchema, pointerSchema, resourcePointerSchema } from './common';

export const proposalSchema = z
  .object({
    status: z.enum(['draft', 'in-review', 'accepted', 'rejected']),
    // Converted to a date only when it's set, as for decision records. A proposal's date is optional.
    date: z.preprocess((value) => (value == null ? value : new Date(value as string | number | Date)), z.date()).optional(),
    authors: z.array(z.any()).optional(),
    impacts: z.array(resourcePointerSchema).optional(),
    decisions: z.array(pointerSchema).optional(),
    supersedes: z.array(pointerSchema).optional(),
    supersededBy: z.array(pointerSchema).optional(),
    detailsPanel: z
      .object({
        status: detailPanelPropertySchema,
        date: detailPanelPropertySchema,
        authors: detailPanelPropertySchema,
        impacts: detailPanelPropertySchema,
        decisions: detailPanelPropertySchema,
        diagrams: detailPanelPropertySchema,
        relationships: detailPanelPropertySchema,
        owners: detailPanelPropertySchema,
        repository: detailPanelPropertySchema,
        changelog: detailPanelPropertySchema,
      })
      .optional(),
  })
  .merge(baseSchema);
