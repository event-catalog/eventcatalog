import type { CollectionEntry, CollectionKey } from 'astro:content';
import { expect, describe, it, vi } from 'vitest';
import { mockCommands, mockEvents, mockQueries, mockServices, mockChannels, mockDataProducts } from './mocks';
import { getMessages, hydrateProducersAndConsumers } from '@utils/collections/messages';

// Containers that send and receive messages themselves (change data capture, a sink connector)
const mockContainers = [
  {
    id: 'payments-table',
    collection: 'containers',
    data: {
      id: 'payments-table',
      name: 'Payments table',
      version: '1.0.0',
      container_type: 'database',
      sends: [{ id: 'PaymentProcessed', version: '0.0.1' }],
    },
  },
  {
    id: 'analytics-warehouse',
    collection: 'containers',
    data: {
      id: 'analytics-warehouse',
      name: 'Analytics warehouse',
      version: '1.0.0',
      container_type: 'database',
      receives: [{ id: 'PaymentProcessed', version: '0.0.1' }],
    },
  },
];

vi.mock('astro:content', async (importOriginal) => {
  return {
    ...(await importOriginal<typeof import('astro:content')>()),
    async getCollection<T extends CollectionKey>(key: T, filterFn: (entry: CollectionEntry<T>) => boolean = () => true) {
      switch (key) {
        case 'services':
          return mockServices.filter(filterFn as any);
        case 'events':
          return mockEvents.filter(filterFn as any);
        case 'commands':
          return mockCommands.filter(filterFn as any);
        case 'channels':
          return mockChannels.filter(filterFn as any);
        case 'queries':
          return mockQueries.filter(filterFn);
        case 'containers':
          return mockContainers.filter(filterFn as any);
      }
    },
  };
});

describe('getMessages', () => {
  it('should return all versions of messages', async () => {
    await expect(getMessages({ getAllVersions: true })).resolves.toEqual(
      expect.objectContaining({
        events: expect.arrayContaining([
          expect.objectContaining({
            collection: 'events',
            data: expect.objectContaining({
              id: 'PaymentProcessed',
              version: '0.0.1',
            }),
          }),
          expect.objectContaining({
            collection: 'events',
            data: expect.objectContaining({
              id: 'PaymentProcessed',
              version: '0.0.2',
            }),
          }),
          expect.objectContaining({
            collection: 'events',
            data: expect.objectContaining({
              id: 'PaymentProcessed',
              version: '0.1.0',
            }),
          }),
        ]),
      })
    );
  });

  it('should return current versions of messages', async () => {
    await expect(getMessages({ getAllVersions: false })).resolves.toEqual(
      expect.objectContaining({
        commands: expect.arrayContaining([
          expect.objectContaining({
            collection: 'commands',
            data: expect.objectContaining({
              id: 'ProcessPayment',
              version: '0.1.0',
            }),
          }),
        ]),
        events: expect.arrayContaining([
          expect.objectContaining({
            collection: 'events',
            data: expect.objectContaining({
              id: 'PaymentProcessed',
              version: '0.1.0',
            }),
          }),
        ]),
      })
    );
  });

  it('should return current versions even if the first call is to get all versions', async () => {
    await getMessages({ getAllVersions: true });

    const messages = await getMessages({ getAllVersions: false });

    expect(messages).toEqual(
      expect.objectContaining({
        queries: [],
        commands: expect.arrayContaining([
          expect.objectContaining({
            collection: 'commands',
            data: expect.objectContaining({
              id: 'ProcessPayment',
              version: '0.1.0',
            }),
          }),
        ]),
        events: expect.arrayContaining([
          expect.objectContaining({
            collection: 'events',
            data: expect.objectContaining({
              id: 'PaymentProcessed',
              version: '0.1.0',
            }),
          }),
        ]),
      })
    );
  });

  it('should return all version even if the first call is to get current versions', async () => {
    await getMessages({ getAllVersions: false });

    const messages = await getMessages({ getAllVersions: true });

    expect(messages).toEqual(
      expect.objectContaining({
        commands: expect.arrayContaining([
          expect.objectContaining({
            collection: 'commands',
            data: expect.objectContaining({
              id: 'ProcessPayment',
              version: '0.0.1',
            }),
          }),
          expect.objectContaining({
            collection: 'commands',
            data: expect.objectContaining({
              id: 'ProcessPayment',
              version: '0.0.2',
            }),
          }),
          expect.objectContaining({
            collection: 'commands',
            data: expect.objectContaining({
              id: 'ProcessPayment',
              version: '0.1.0',
            }),
          }),
        ]),
      })
    );
  });
});

describe('getMessages with containers', () => {
  it('a container that sends a message is one of its producers, and a container that receives it is one of its consumers', async () => {
    const { events } = await getMessages({ getAllVersions: true });
    const event = events.find((e) => e.data.id === 'PaymentProcessed' && e.data.version === '0.0.1');

    expect(event?.data.producers?.map((p: any) => `${p.collection}/${p.data.id}`)).toContain('containers/payments-table');
    expect(event?.data.consumers?.map((c: any) => `${c.collection}/${c.data.id}`)).toContain('containers/analytics-warehouse');
  });
});

describe('hydrateProducersAndConsumers', () => {
  describe('container producers and consumers', () => {
    it('a container that sends a message is a producer, and one that receives it is a consumer', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: [],
        containers: mockContainers as any,
      });

      expect(producers.map((p: any) => p.data.id)).toEqual(['payments-table']);
      expect(consumers.map((c: any) => c.data.id)).toEqual(['analytics-warehouse']);
    });

    it('a container is not a producer or consumer of a version of the message it does not point at', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.1.0', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: [],
        containers: mockContainers as any,
      });

      expect(producers).toEqual([]);
      expect(consumers).toEqual([]);
    });
  });

  describe('service producers', () => {
    it('should find services that send a message', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: [],
      });

      expect(producers).toHaveLength(2);
      expect(producers.map((p: any) => p.data.id)).toContain('ServiceThatProducesMessages');
      expect(producers.map((p: any) => p.data.id)).toContain('ServiceThatProducesMessagesOverManyChannels');
    });
  });

  describe('service consumers', () => {
    it('should find services that receive a message', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { consumers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: [],
      });

      expect(consumers).toHaveLength(2);
      expect(consumers.map((c: any) => c.data.id)).toContain('OrdersService');
      expect(consumers.map((c: any) => c.data.id)).toContain('ServiceThatReceivesMessagesFromAChannel');
    });
  });

  describe('data product producers', () => {
    it('should find data products that output a message', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: mockDataProducts as any,
      });

      expect(producers).toHaveLength(1);
      expect(producers[0]).toMatchObject({
        data: { id: 'OrderDataPipeline' },
      });
    });
  });

  describe('data product consumers', () => {
    it('should find data products that input a message', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: mockDataProducts as any,
      });

      expect(consumers).toHaveLength(1);
      expect(consumers[0]).toMatchObject({
        data: { id: 'PaymentAnalytics' },
      });
    });
  });

  describe('combined services and data products', () => {
    it('should find both services and data products as producers and consumers', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: mockDataProducts as any,
      });

      // 2 services + 1 data product = 3 producers
      expect(producers).toHaveLength(3);

      // 2 services + 1 data product = 3 consumers
      expect(consumers).toHaveLength(3);
    });
  });

  describe('version matching', () => {
    it('should match "latest" version pointer to the latest version of the message', () => {
      // The message IS the latest version (0.1.0)
      const message = { data: { id: 'PaymentProcessed', version: '0.1.0', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: mockDataProducts as any,
      });

      // DataProductWithLatestVersion should match since it points to 'latest'
      expect(producers.map((p: any) => p.data.id)).toContain('DataProductWithLatestVersion');
      expect(consumers.map((c: any) => c.data.id)).toContain('DataProductWithLatestVersion');
    });

    it('should not match "latest" version pointer to non-latest versions', () => {
      // The message is NOT the latest version
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: mockDataProducts as any,
      });

      // DataProductWithLatestVersion should NOT match since 0.0.1 is not latest
      expect(producers.map((p: any) => p.data.id)).not.toContain('DataProductWithLatestVersion');
      expect(consumers.map((c: any) => c.data.id)).not.toContain('DataProductWithLatestVersion');
    });
  });

  describe('hydration', () => {
    it('should return full objects when hydrate is true (default)', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: [],
        hydrate: true,
      });

      // Should have full service object with all properties
      expect(producers[0]).toHaveProperty('collection');
      expect(producers[0]).toHaveProperty('data.pathToFile');
    });

    it('should return minimal objects when hydrate is false', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: [],
        hydrate: false,
      });

      // Compact references retain the collection so IDs shared by different resource types stay unambiguous.
      expect(producers[0]).toEqual({ id: 'ServiceThatProducesMessages', version: '1.0.0', collection: 'services' });
    });
  });

  describe('empty collections', () => {
    it('should return empty arrays when no services or data products are provided', () => {
      const message = { data: { id: 'PaymentProcessed', version: '0.0.1', latestVersion: '0.1.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: [],
        dataProducts: [],
      });

      expect(producers).toEqual([]);
      expect(consumers).toEqual([]);
    });

    it('should return empty arrays when message has no matching producers or consumers', () => {
      const message = { data: { id: 'NonExistentMessage', version: '1.0.0', latestVersion: '1.0.0' } };

      const { producers, consumers } = hydrateProducersAndConsumers({
        message,
        services: mockServices as any,
        dataProducts: mockDataProducts as any,
      });

      expect(producers).toEqual([]);
      expect(consumers).toEqual([]);
    });
  });
});
