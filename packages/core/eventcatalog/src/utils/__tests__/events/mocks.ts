export const mockServices = [
  {
    id: 'OrderService',
    slug: 'OrderService',
    collection: 'services',
    data: {
      id: 'OrderService',
      version: '0.0.1',
      sends: [
        {
          id: 'OrderCreatedEvent',
          version: '0.0.1',
          to: [
            {
              id: 'EmailChannel',
              version: '1.0.0',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'PaymentService',
    slug: 'PaymentService',
    collection: 'services',
    data: {
      id: 'PaymentService',
      version: '0.0.1',
      receives: [
        {
          id: 'OrderCreatedEvent',
          version: '0.0.1',
        },
      ],
    },
  },
  {
    id: 'InventoryService',
    slug: 'InventoryService',
    collection: 'services',
    data: {
      id: 'InventoryService',
      version: '0.0.1',
      sends: [
        {
          id: 'InventoryAdjusted',
          version: '>1.2.0',
        },
        {
          id: 'ProductOutOfStock',
        },
        {
          id: 'ProductDiscontinued',
          version: 'latest',
        },
      ],
    },
  },
  {
    id: 'CatalogService',
    slug: 'CatalogService',
    collection: 'services',
    data: {
      id: 'CatalogService',
      version: '0.0.1',
      receives: [
        {
          id: 'InventoryAdjusted',
        },
        {
          id: 'ProductDiscontinued',
          version: '*',
        },
      ],
    },
  },
  {
    id: 'NotificationsService',
    slug: 'NotificationsService',
    collection: 'services',
    data: {
      id: 'NotificationsService',
      version: '0.0.1',
      receives: [
        {
          id: 'EmailSent',
          from: [
            {
              id: 'EmailChannel',
              version: '1.0.0',
            },
          ],
        },
      ],
      sends: [
        {
          id: 'EmailSent',
        },
        {
          id: 'EmailVerified',
        },
      ],
    },
  },
  {
    id: 'AllocationService',
    slug: 'AllocationService',
    collection: 'services',
    data: {
      id: 'AllocationService',
      version: '1.0.0',
      sends: [
        {
          id: 'DanglingChannelEvent',
          version: '1.0.0',
          to: [
            {
              id: 'MissingProducerChannel',
              version: '1.0.0',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'WdpsService',
    slug: 'WdpsService',
    collection: 'services',
    data: {
      id: 'WdpsService',
      version: '1.0.0',
      receives: [
        {
          id: 'DanglingChannelEvent',
          version: '1.0.0',
          from: [
            {
              id: 'EmailChannel',
              version: '1.0.0',
            },
            {
              id: 'MissingConsumerChannel',
              version: '1.0.0',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'OrderEnrichmentService',
    slug: 'OrderEnrichmentService',
    collection: 'services',
    data: {
      id: 'OrderEnrichmentService',
      version: '1.0.0',
      sends: [{ id: 'OrderUpdated', version: '1.0.0', to: [{ id: 'OrderUpdatedTopic' }] }],
      receives: [{ id: 'OrderUpdated', version: '1.0.0', from: [{ id: 'OrderEnrichmentQueue' }] }],
    },
  },
];

export const mockChannels = [
  {
    id: 'EmailChannel',
    slug: 'EmailChannel',
    collection: 'channels',
    data: {
      id: 'EmailChannel',
      version: '1.0.0',
    },
  },
  {
    id: 'OrderUpdatedTopic',
    slug: 'OrderUpdatedTopic',
    collection: 'channels',
    data: {
      id: 'OrderUpdatedTopic',
      version: '1.0.0',
      routes: [{ id: 'OrderEnrichmentQueue' }],
    },
  },
  {
    id: 'OrderEnrichmentQueue',
    slug: 'OrderEnrichmentQueue',
    collection: 'channels',
    data: {
      id: 'OrderEnrichmentQueue',
      version: '1.0.0',
    },
  },
];

export const mockEvents = [
  {
    id: 'OrderCreatedEvent',
    slug: 'OrderCreatedEvent',
    collection: 'events',
    data: {
      id: 'OrderCreatedEvent',
      version: '0.0.1',
    },
  },
  {
    id: 'InventoryAdjusted',
    slug: 'InventoryAdjusted',
    collection: 'events',
    data: {
      id: 'InventoryAdjusted',
      version: '1.5.1',
    },
  },
  {
    id: 'ProductOutOfStock',
    slug: 'ProductOutOfStock',
    collection: 'events',
    data: {
      id: 'ProductOutOfStock',
      version: '1.0.0',
    },
  },
  {
    id: 'ProductDiscontinued',
    slug: 'ProductDiscontinued',
    collection: 'events',
    data: {
      id: 'ProductDiscontinued',
      version: '0.0.1',
    },
  },
  {
    id: 'ProductDiscontinued',
    slug: 'ProductDiscontinued',
    collection: 'events',
    data: {
      id: 'ProductDiscontinued',
      version: '1.0.0',
    },
  },
  {
    id: 'EmailSent',
    slug: 'EmailSent',
    collection: 'events',
    data: {
      id: 'EmailSent',
      version: '1.0.0',
    },
  },
  {
    id: 'EmailVerified',
    slug: 'EmailVerified',
    collection: 'events',
    data: {
      id: 'EmailVerified',
      version: '1.0.0',
    },
  },
  {
    id: 'DataProductEvent',
    slug: 'DataProductEvent',
    collection: 'events',
    data: {
      id: 'DataProductEvent',
      version: '1.0.0',
    },
  },
  {
    id: 'DanglingChannelEvent',
    slug: 'DanglingChannelEvent',
    collection: 'events',
    data: {
      id: 'DanglingChannelEvent',
      version: '1.0.0',
    },
  },
  {
    id: 'OrderUpdated',
    slug: 'OrderUpdated',
    collection: 'events',
    data: {
      id: 'OrderUpdated',
      version: '1.0.0',
    },
  },
];

export const mockDataProducts = [
  {
    id: 'OrderAnalytics-1.0.0',
    slug: 'OrderAnalytics',
    collection: 'data-products',
    data: {
      id: 'OrderAnalytics',
      name: 'Order Analytics',
      version: '1.0.0',
      inputs: [{ id: 'OrderCreatedEvent', version: '0.0.1' }],
      outputs: [],
    },
  },
  {
    id: 'OrderDataPipeline-1.0.0',
    slug: 'OrderDataPipeline',
    collection: 'data-products',
    data: {
      id: 'OrderDataPipeline',
      name: 'Order Data Pipeline',
      version: '1.0.0',
      inputs: [],
      outputs: [{ id: 'OrderCreatedEvent', version: '0.0.1' }],
    },
  },
  {
    id: 'DataProductProducerConsumer-1.0.0',
    slug: 'DataProductProducerConsumer',
    collection: 'data-products',
    data: {
      id: 'DataProductProducerConsumer',
      name: 'Data Product Producer Consumer',
      version: '1.0.0',
      inputs: [{ id: 'DataProductEvent', version: '1.0.0' }],
      outputs: [{ id: 'DataProductEvent', version: '1.0.0' }],
    },
  },
];
