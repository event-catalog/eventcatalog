import { describe, it, expect } from 'vitest';
import { getClientNavigationData } from '../client-data';
import type { NavigationData } from '../state';

const item = (title: string, pages?: NavigationData['nodes'][string][]) =>
  ({ type: 'item', title, ...(pages ? { pages } : {}) }) as const;

describe('getClientNavigationData', () => {
  it('leaves out previous versions of resources that nothing links to', () => {
    const data: NavigationData = {
      roots: ['list:services'],
      nodes: {
        'list:services': { type: 'item', title: 'Services', pages: ['service:Orders'] },
        'service:Orders': 'service:Orders:2.0.0',
        'service:Orders:2.0.0': item('Orders'),
        'service:Orders:1.0.0': item('Orders (legacy)'),
        'domain:Sales:1.0.0': item('Sales'),
      },
    };

    expect(Object.keys(getClientNavigationData(data).nodes)).toEqual([
      'list:services',
      'service:Orders',
      'service:Orders:2.0.0',
      'domain:Sales:1.0.0',
    ]);
  });

  it('keeps a previous version that a current resource links to, and what that version links to', () => {
    const data: NavigationData = {
      roots: [],
      nodes: {
        'event:OrderPlaced': 'event:OrderPlaced:2.0.0',
        'event:OrderPlaced:2.0.0': item('Order Placed', [{ type: 'group', title: 'Consumers', pages: ['service:Orders:1.0.0'] }]),
        'event:OrderPlaced:1.0.0': item('Order Placed'),
        'service:Orders': 'service:Orders:2.0.0',
        'service:Orders:2.0.0': item('Orders'),
        'service:Orders:1.0.0': item('Orders (legacy)', [
          { type: 'group', title: 'Inbound', pages: ['event:OrderPlaced:1.0.0'] },
        ]),
      },
    };

    expect(Object.keys(getClientNavigationData(data).nodes).sort()).toEqual(Object.keys(data.nodes).sort());
  });

  it('returns the same data when nothing is left out', () => {
    const data: NavigationData = {
      roots: [],
      nodes: { 'service:Orders': 'service:Orders:1.0.0', 'service:Orders:1.0.0': item('Orders') },
    };

    expect(getClientNavigationData(data)).toBe(data);
  });
});
