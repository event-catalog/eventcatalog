import type { CollectionKey } from 'astro:content';
import { expect, describe, it, vi } from 'vitest';
import { getNodesAndEdges } from '@utils/node-graphs/services-node-graph';
import { getNodesAndEdgesForEvents } from '@utils/node-graphs/message-node-graph';

const service = (id: string, version: string, filePath: string, data: Record<string, unknown>) => ({
  id: filePath,
  collection: 'services',
  filePath,
  data: { id, version, ...data },
});

const mockServices = [
  service('OrderService', '1.0.0', 'services/OrderService/index.mdx', {
    sends: [{ id: 'OrderPlaced' }],
    receives: [{ id: 'PaymentTaken' }],
  }),
  service('PaymentService', '2.0.0', 'services/PaymentService/index.mdx', {
    receives: [{ id: 'OrderPlaced' }],
    sends: [{ id: 'PaymentTaken' }],
  }),
  service('PaymentService', '1.0.0', 'services/PaymentService/versioned/1.0.0/index.mdx', {
    receives: [{ id: 'OrderPlaced' }],
    sends: [{ id: 'PaymentTaken' }],
  }),
  service('ShippingService', '3.0.0', 'services/ShippingService/index.mdx', { receives: [{ id: 'OrderPlaced' }] }),
  service('ShippingService', '2.0.0', 'services/ShippingService/versioned/2.0.0/index.mdx', {
    receives: [{ id: 'OrderPlaced' }],
  }),
  // A current service whose folder name contains "versioned" but is not an archived version
  service('AuditService', '1.0.0', 'services/UnversionedAuditService/index.mdx', { receives: [{ id: 'OrderPlaced' }] }),
];

const mockEvents = ['OrderPlaced', 'PaymentTaken'].map((id) => ({
  id: `events/${id}/index.mdx`,
  collection: 'events',
  filePath: `events/${id}/index.mdx`,
  data: { id, version: '1.0.0' },
}));

vi.mock('astro:content', async (importOriginal) => {
  return {
    ...(await importOriginal<typeof import('astro:content')>()),
    getCollection: (key: CollectionKey) => {
      switch (key) {
        case 'services':
          return Promise.resolve(mockServices);
        case 'events':
          return Promise.resolve(mockEvents);
        default:
          return Promise.resolve([]);
      }
    },
  };
});

const serviceNodeIds = (nodes: any[]) =>
  nodes
    .filter((node) => node.type === 'services')
    .map((node) => node.id)
    .sort();

describe('Services NodeGraph with archived versions of other services', () => {
  it('draws the services a message reaches once, at their current version, not once per archived version', async () => {
    // @ts-ignore
    const { nodes } = await getNodesAndEdges({ id: 'OrderService', version: '1.0.0', renderAllEdges: true });

    expect(serviceNodeIds(nodes)).toEqual([
      'AuditService-1.0.0',
      'OrderService-1.0.0',
      'PaymentService-2.0.0',
      'ShippingService-3.0.0',
    ]);
  });

  it('draws a current service whose folder name contains "versioned", as it is not an archived version', async () => {
    // @ts-ignore
    const { nodes } = await getNodesAndEdges({ id: 'OrderService', version: '1.0.0', renderAllEdges: true });

    expect(serviceNodeIds(nodes)).toContain('AuditService-1.0.0');
  });

  it('still draws an archived version of a service when that version is the one being viewed', async () => {
    // @ts-ignore
    const { nodes } = await getNodesAndEdges({ id: 'PaymentService', version: '1.0.0' });

    expect(serviceNodeIds(nodes)).toContain('PaymentService-1.0.0');
    expect(serviceNodeIds(nodes)).not.toContain('PaymentService-2.0.0');
  });
});

describe('Message NodeGraph with archived versions of services', () => {
  it('draws the producers and consumers of a message once, at their current version, not once per archived version', async () => {
    // @ts-ignore
    const { nodes } = await getNodesAndEdgesForEvents({ id: 'OrderPlaced', version: '1.0.0' });

    expect(serviceNodeIds(nodes)).toEqual([
      'AuditService-1.0.0',
      'OrderService-1.0.0',
      'PaymentService-2.0.0',
      'ShippingService-3.0.0',
    ]);
  });
});
