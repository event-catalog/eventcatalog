import { describe, expect, it } from 'vitest';
import { getSearchIndexNodeEntries } from '../search-index';
import type { NavigationData } from '../state';

describe('getSearchIndexNodeEntries', () => {
  it('keeps only the current version of each versioned resource', () => {
    const nodes: NavigationData['nodes'] = {
      'event:PaymentProcessed': 'event:PaymentProcessed:3.1.0',
      'event:PaymentProcessed:2.18.0': { type: 'item', title: 'Payment Processed' },
      'event:PaymentProcessed:3.1.0': { type: 'item', title: 'Payment Processed' },
      'service:PaymentService': 'service:PaymentService:2.0.0',
      'service:PaymentService:1.0.0': { type: 'item', title: 'Payment Service' },
      'service:PaymentService:2.0.0': { type: 'item', title: 'Payment Service' },
      'domain:Payments': 'domain:Payments:1.0.0',
      'domain:Payments:0.9.0': { type: 'item', title: 'Payments' },
      'domain:Payments:1.0.0': { type: 'item', title: 'Payments' },
      'flow:Checkout': 'flow:Checkout:2.0.0',
      'flow:Checkout:1.0.0': { type: 'item', title: 'Checkout' },
      'flow:Checkout:2.0.0': { type: 'item', title: 'Checkout' },
      'team:payments': { type: 'item', title: 'Payments team' },
    };

    expect(getSearchIndexNodeEntries(nodes).map(([key]) => key)).toEqual([
      'event:PaymentProcessed',
      'event:PaymentProcessed:3.1.0',
      'service:PaymentService',
      'service:PaymentService:2.0.0',
      'domain:Payments',
      'domain:Payments:1.0.0',
      'flow:Checkout',
      'flow:Checkout:2.0.0',
      'team:payments',
    ]);
  });
});
