import { describe, expect, it } from 'vitest';
import { getSearchIndexNodeEntries } from '../search-index';
import type { NavigationData } from '../state';

describe('getSearchIndexNodeEntries', () => {
  it('keeps only current messages and services while preserving other versioned resources', () => {
    const nodes: NavigationData['nodes'] = {
      'event:PaymentProcessed': 'event:PaymentProcessed:3.1.0',
      'event:PaymentProcessed:2.18.0': { type: 'item', title: 'Payment Processed' },
      'event:PaymentProcessed:3.1.0': { type: 'item', title: 'Payment Processed' },
      'service:PaymentService': 'service:PaymentService:2.0.0',
      'service:PaymentService:1.0.0': { type: 'item', title: 'Payment Service' },
      'service:PaymentService:2.0.0': { type: 'item', title: 'Payment Service' },
      'domain:Payments:1.0.0': { type: 'item', title: 'Payments' },
    };

    expect(getSearchIndexNodeEntries(nodes).map(([key]) => key)).toEqual([
      'event:PaymentProcessed:3.1.0',
      'service:PaymentService:2.0.0',
      'domain:Payments:1.0.0',
    ]);
  });
});
