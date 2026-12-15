import { describe, it, expect } from 'vitest';
import { buildResourceIndex, validateReferences } from '../src/validators/reference-validator';
import { ParsedFile } from '../src/parser';
import { CatalogFile } from '../src/scanner';

const createParsedFile = (resourceType: any, resourceId: string, frontmatter: any): ParsedFile => {
  const file: CatalogFile = {
    path: `/test/${resourceType}s/${resourceId}/index.mdx`,
    relativePath: `${resourceType}s/${resourceId}/index.mdx`,
    resourceType,
    resourceId,
  };

  return {
    file,
    frontmatter,
    content: '',
    raw: '',
  };
};

describe('buildResourceIndex', () => {
  it('should build index with resources and versions', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', { id: 'user-service', version: '1.0.0' }),
      createParsedFile('service', 'user-service', { id: 'user-service', version: '2.0.0' }),
      createParsedFile('event', 'user-created', { id: 'user-created', version: '1.0.0' }),
      createParsedFile('user', 'john-doe', {}),
    ];

    const index = buildResourceIndex(parsedFiles);

    expect(index.service['user-service']).toBeDefined();
    expect(index.service['user-service'].has('1.0.0')).toBe(true);
    expect(index.service['user-service'].has('2.0.0')).toBe(true);
    expect(index.event['user-created'].has('1.0.0')).toBe(true);
    expect(index.user['john-doe']).toBeDefined();
  });

  it('should fall back to file.resourceId when frontmatter.id is not defined', () => {
    const parsedFiles: ParsedFile[] = [
      // No frontmatter.id, should use file.resourceId from path
      createParsedFile('service', 'user-service', { version: '1.0.0' }),
      createParsedFile('event', 'order-created', { version: '2.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    // Should use file.resourceId when frontmatter.id is not present
    expect(index.service['user-service']).toBeDefined();
    expect(index.service['user-service'].has('1.0.0')).toBe(true);
    expect(index.event['order-created']).toBeDefined();
    expect(index.event['order-created'].has('2.0.0')).toBe(true);
  });

  it('should use frontmatter.id for services/events/channels when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      // file.resourceId from path is 'UserService' (SentenceCase), but frontmatter.id is 'user-service' (kebab-case)
      createParsedFile('service', 'UserService', { id: 'user-service', version: '1.0.0' }),
      // file.resourceId from path is 'UserCreated' (SentenceCase), but frontmatter.id is 'user-created' (kebab-case)
      createParsedFile('event', 'UserCreated', { id: 'user-created', version: '1.0.0' }),
      // file.resourceId from path is 'OrderCreatedChannel' (SentenceCase), but frontmatter.id is 'order-created-channel' (kebab-case)
      createParsedFile('channel', 'OrderCreatedChannel', { id: 'order-created-channel', version: '1.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    // Should use frontmatter.id, not file.resourceId
    expect(index.service['user-service']).toBeDefined();
    expect(index.service['user-service'].has('1.0.0')).toBe(true);
    expect(index.event['user-created']).toBeDefined();
    expect(index.event['user-created'].has('1.0.0')).toBe(true);
    expect(index.channel['order-created-channel']).toBeDefined();
    expect(index.channel['order-created-channel'].has('1.0.0')).toBe(true);

    // Should NOT have entries for the path-based IDs
    expect(index.service['UserService']).toBeUndefined();
    expect(index.event['UserCreated']).toBeUndefined();
    expect(index.channel['OrderCreatedChannel']).toBeUndefined();
  });

  it('should use frontmatter.id for commands/queries when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      // file.resourceId from path is 'CreateUser' (SentenceCase), but frontmatter.id is 'create-user' (kebab-case)
      createParsedFile('command', 'CreateUser', { id: 'create-user', version: '1.0.0' }),
      // file.resourceId from path is 'GetUserProfile' (SentenceCase), but frontmatter.id is 'get-user-profile' (kebab-case)
      createParsedFile('query', 'GetUserProfile', { id: 'get-user-profile', version: '1.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    // Should use frontmatter.id, not file.resourceId
    expect(index.command['create-user']).toBeDefined();
    expect(index.command['create-user'].has('1.0.0')).toBe(true);
    expect(index.query['get-user-profile']).toBeDefined();
    expect(index.query['get-user-profile'].has('1.0.0')).toBe(true);

    // Should NOT have entries for the path-based IDs
    expect(index.command['CreateUser']).toBeUndefined();
    expect(index.query['GetUserProfile']).toBeUndefined();
  });

  it('should use frontmatter.id for entities when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      // file.resourceId from path is 'UserEntity' (SentenceCase), but frontmatter.id is 'user-entity' (kebab-case)
      createParsedFile('entity', 'UserEntity', { id: 'user-entity', version: '1.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    // Should use frontmatter.id, not file.resourceId
    expect(index.entity['user-entity']).toBeDefined();
    expect(index.entity['user-entity'].has('1.0.0')).toBe(true);

    // Should NOT have entries for the path-based IDs
    expect(index.entity['UserEntity']).toBeUndefined();
  });

  it('should use frontmatter.id for flows when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      // file.resourceId from path is 'OrderFlow' (SentenceCase), but frontmatter.id is 'order-flow' (kebab-case)
      createParsedFile('flow', 'OrderFlow', { id: 'order-flow', version: '1.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    // Should use frontmatter.id, not file.resourceId
    expect(index.flow['order-flow']).toBeDefined();
    expect(index.flow['order-flow'].has('1.0.0')).toBe(true);

    // Should NOT have entries for the path-based IDs
    expect(index.flow['OrderFlow']).toBeUndefined();
  });

  it('should build index for newer resource types', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('agent', 'RefundAgent', { id: 'refund-agent', version: '1.0.0' }),
      createParsedFile('system', 'CustomerManagementSystem', { id: 'customer-management-system', version: '1.0.0' }),
      createParsedFile('container', 'PaymentsDb', { id: 'payments-db', version: '1.0.0' }),
      createParsedFile('dataProduct', 'PaymentAnalytics', { id: 'payment-analytics', version: '1.0.0' }),
      createParsedFile('diagram', 'OrderFlow', { id: 'order-flow', version: '1.0.0' }),
      createParsedFile('adr', 'ADR001', { id: 'adr-001', version: '1.0.0' }),
    ];

    const index = buildResourceIndex(parsedFiles);

    expect(index.agent['refund-agent']).toBeDefined();
    expect(index.system['customer-management-system']).toBeDefined();
    expect(index.container['payments-db']).toBeDefined();
    expect(index.dataProduct['payment-analytics']).toBeDefined();
    expect(index.diagram['order-flow']).toBeDefined();
    expect(index.adr['adr-001']).toBeDefined();
  });
});

describe('validateReferences', () => {
  it('should not report errors for valid references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        services: [{ id: 'order-service' }],
        entities: [{ id: 'order', version: '1.0.0' }],
      }),
      createParsedFile('service', 'order-service', { id: 'order-service', version: '1.0.0' }),
      createParsedFile('entity', 'order', { id: 'order', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should use frontmatter.id for service references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        services: [{ id: 'order-service' }], // References frontmatter.id (kebab-case)
      }),
      // file.resourceId is 'OrderService' (SentenceCase), but frontmatter.id is 'order-service' (kebab-case)
      createParsedFile('service', 'OrderService', { id: 'order-service', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should use frontmatter.id for entity references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        entities: [{ id: 'order-entity', version: '1.0.0' }], // References frontmatter.id (kebab-case)
      }),
      // file.resourceId is 'OrderEntity' (SentenceCase), but frontmatter.id is 'order-entity' (kebab-case)
      createParsedFile('entity', 'OrderEntity', { id: 'order-entity', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should use frontmatter.id for entity property references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('entity', 'user-entity', {
        id: 'user-entity',
        version: '1.0.0',
        properties: [
          {
            name: 'address',
            references: 'address-entity', // References frontmatter.id (kebab-case)
          },
        ],
      }),
      // file.resourceId is 'AddressEntity' (SentenceCase), but frontmatter.id is 'address-entity' (kebab-case)
      createParsedFile('entity', 'AddressEntity', { id: 'address-entity', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should report errors for missing references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        services: [{ id: 'missing-service' }],
      }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe('reference');
    expect(errors[0].message).toContain('missing-service');
  });

  it('should report errors for wrong version references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        id: 'user-service',
        version: '1.0.0',
        sends: [{ id: 'user-created', version: '2.0.0' }],
      }),
      createParsedFile('event', 'user-created', { id: 'user-created', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('does not have a version matching "2.0.0"');
    expect(errors[0].message).toContain('Available versions: 1.0.0');
  });

  it('should check message references in multiple types', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        id: 'user-service',
        version: '1.0.0',
        sends: [{ id: 'user-updated' }],
      }),
      createParsedFile('event', 'user-updated', { id: 'user-updated', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should validate message references nested under receives triggers', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'order-service', {
        id: 'order-service',
        version: '1.0.0',
        receives: [
          {
            id: 'create-order',
            triggers: [{ id: 'order-created', version: '2.0.0' }, { id: 'missing-event' }],
          },
        ],
      }),
      createParsedFile('command', 'create-order', { id: 'create-order', version: '1.0.0' }),
      createParsedFile('event', 'order-created', { id: 'order-created', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);

    expect(errors).toHaveLength(2);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'receives[0].triggers[0]',
          rule: 'refs/valid-version-range',
          message: expect.stringContaining('does not have a version matching "2.0.0"'),
        }),
        expect.objectContaining({
          field: 'receives[0].triggers[1]',
          rule: 'refs/resource-exists',
          message: expect.stringContaining('missing-event'),
        }),
      ])
    );
  });

  // Containers (data stores) send and receive messages themselves, e.g. change data capture or a sink connector
  describe.each(['container', 'dataStore'])('a %s that sends and receives messages itself', (resourceType) => {
    it('passes when its messages, channels and triggers exist', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile(resourceType, 'orders-db', {
          id: 'orders-db',
          version: '1.0.0',
          sends: [{ id: 'order-row-changed', version: '1.0.0', to: [{ id: 'orders-db-cdc', delivery_mode: 'pull' }] }],
          receives: [{ id: 'order-placed', from: [{ id: 'orders' }], triggers: [{ id: 'order-row-changed' }] }],
        }),
        createParsedFile('event', 'order-row-changed', { id: 'order-row-changed', version: '1.0.0' }),
        createParsedFile('event', 'order-placed', { id: 'order-placed', version: '1.0.0' }),
        createParsedFile('channel', 'orders-db-cdc', { id: 'orders-db-cdc', version: '1.0.0' }),
        createParsedFile('channel', 'orders', { id: 'orders', version: '1.0.0' }),
      ];

      expect(validateReferences(parsedFiles)).toHaveLength(0);
    });

    it('reports messages, channels and triggers that do not exist', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile(resourceType, 'orders-db', {
          id: 'orders-db',
          version: '1.0.0',
          sends: [{ id: 'missing-event', to: [{ id: 'missing-stream' }] }],
          receives: [
            { id: 'order-placed', version: '2.0.0', from: [{ id: 'missing-topic' }], triggers: [{ id: 'missing-trigger' }] },
          ],
        }),
        createParsedFile('event', 'order-placed', { id: 'order-placed', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);

      expect(errors.map((error) => [error.field, error.rule])).toEqual([
        ['sends[0]', 'refs/resource-exists'],
        ['receives[0]', 'refs/valid-version-range'],
        ['receives[0].triggers[0]', 'refs/resource-exists'],
        ['sends[0].to[0]', 'refs/channel-exists'],
        ['receives[0].from[0]', 'refs/channel-exists'],
      ]);
    });
  });

  it('should validate domain references to agents, systems, data products, and flows', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        agents: [{ id: 'refund-agent' }],
        systems: [{ id: 'order-management-system' }],
        'data-products': [{ id: 'payment-analytics' }],
        flows: [{ id: 'refund-flow' }],
      }),
      createParsedFile('agent', 'refund-agent', { id: 'refund-agent', version: '1.0.0' }),
      createParsedFile('system', 'order-management-system', { id: 'order-management-system', version: '1.0.0' }),
      createParsedFile('dataProduct', 'payment-analytics', { id: 'payment-analytics', version: '1.0.0' }),
      createParsedFile('flow', 'refund-flow', { id: 'refund-flow', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should report missing domain references to agents, systems, and data products', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('domain', 'sales', {
        version: '1.0.0',
        agents: [{ id: 'missing-agent' }],
        systems: [{ id: 'missing-system' }],
        'data-products': [{ id: 'missing-product' }],
      }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(3);
    expect(errors.map((error) => error.message)).toEqual(
      expect.arrayContaining([
        expect.stringContaining('missing-agent'),
        expect.stringContaining('missing-system'),
        expect.stringContaining('missing-product'),
      ])
    );
  });

  it('should validate system references to resources and relationships', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('system', 'customer-management-system', {
        id: 'customer-management-system',
        version: '1.0.0',
        services: [{ id: 'customer-api' }],
        flows: [{ id: 'customer-registration' }],
        entities: [{ id: 'customer' }],
        containers: [{ id: 'customer-db' }],
        relationships: [{ id: 'identity-provider', version: '1.0.0', label: 'delegates authentication to' }],
      }),
      createParsedFile('service', 'customer-api', { id: 'customer-api', version: '1.0.0' }),
      createParsedFile('flow', 'customer-registration', { id: 'customer-registration', version: '1.0.0' }),
      createParsedFile('entity', 'customer', { id: 'customer', version: '1.0.0' }),
      createParsedFile('container', 'customer-db', { id: 'customer-db', version: '1.0.0' }),
      createParsedFile('system', 'identity-provider', { id: 'identity-provider', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should report missing system resource references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('system', 'customer-management-system', {
        id: 'customer-management-system',
        version: '1.0.0',
        services: [{ id: 'missing-service' }],
        flows: [{ id: 'missing-flow' }],
        entities: [{ id: 'missing-entity' }],
        containers: [{ id: 'missing-container' }],
        relationships: [{ id: 'missing-system', label: 'depends on' }],
      }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(5);
    expect(errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['services[0]', 'flows[0]', 'entities[0]', 'containers[0]', 'relationships[0]'])
    );
  });

  it('should validate data product input and output references across resource types', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('dataProduct', 'order-metrics', {
        id: 'order-metrics',
        version: '1.0.0',
        inputs: [{ id: 'OrderConfirmed' }, { id: 'order-service' }, { id: 'orders-db' }],
        outputs: [{ id: 'metrics-channel' }],
      }),
      createParsedFile('event', 'OrderConfirmed', { id: 'OrderConfirmed', version: '1.0.0' }),
      createParsedFile('service', 'order-service', { id: 'order-service', version: '1.0.0' }),
      createParsedFile('container', 'orders-db', { id: 'orders-db', version: '1.0.0' }),
      createParsedFile('channel', 'metrics-channel', { id: 'metrics-channel', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should use frontmatter.id for command references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        id: 'user-service',
        version: '1.0.0',
        receives: [{ id: 'create-user' }], // References frontmatter.id (kebab-case)
      }),
      // file.resourceId is 'CreateUser' (SentenceCase), but frontmatter.id is 'create-user' (kebab-case)
      createParsedFile('command', 'CreateUser', { id: 'create-user', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should use frontmatter.id for query references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        id: 'user-service',
        version: '1.0.0',
        receives: [{ id: 'get-user-profile' }], // References frontmatter.id (kebab-case)
      }),
      // file.resourceId is 'GetUserProfile' (SentenceCase), but frontmatter.id is 'get-user-profile' (kebab-case)
      createParsedFile('query', 'GetUserProfile', { id: 'get-user-profile', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should validate flow step references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'user-registration', {
        version: '1.0.0',
        steps: [
          {
            id: 'step1',
            title: 'Send command',
            message: { id: 'create-user', version: '1.0.0' },
          },
          {
            id: 'step2',
            title: 'Process in service',
            service: { id: 'missing-service', version: '1.0.0' },
          },
        ],
      }),
      createParsedFile('command', 'create-user', { id: 'create-user', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toContain('steps[1].service');
  });

  it('should use frontmatter.id for flow step message references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'order-flow', {
        id: 'order-flow',
        version: '1.0.0',
        steps: [
          {
            id: 'step1',
            title: 'Create order',
            message: { id: 'order-created', version: '1.0.0' }, // References frontmatter.id (kebab-case)
          },
        ],
      }),
      // file.resourceId is 'OrderCreated' (SentenceCase), but frontmatter.id is 'order-created' (kebab-case)
      createParsedFile('event', 'OrderCreated', { id: 'order-created', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should validate flow step references to systems', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'assessment-flow', {
        id: 'assessment-flow',
        version: '1.0.0',
        steps: [
          { id: 'thrivemap', title: 'Thrivemap System', systems: { id: 'thrivemap', version: '0.0.1' } },
          { id: 'missing', title: 'Missing System', system: { id: 'missing-system' } },
        ],
      }),
      createParsedFile('system', 'thrivemap', { id: 'thrivemap', version: '0.0.1' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toContain('steps[1].system');
  });

  it('should validate flow step references to agents, containers, and data products', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'refund-flow', {
        id: 'refund-flow',
        version: '1.0.0',
        steps: [
          { id: 'agent', title: 'Refund Agent', agent: { id: 'refund-agent' } },
          { id: 'container', title: 'Payments DB', container: { id: 'payments-db' } },
          { id: 'data-product', title: 'Payment Analytics', dataProduct: { id: 'payment-analytics' } },
        ],
      }),
      createParsedFile('agent', 'refund-agent', { id: 'refund-agent', version: '1.0.0' }),
      createParsedFile('container', 'payments-db', { id: 'payments-db', version: '1.0.0' }),
      createParsedFile('dataProduct', 'payment-analytics', { id: 'payment-analytics', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should report missing flow step references to agents, containers, and data products', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'refund-flow', {
        id: 'refund-flow',
        version: '1.0.0',
        steps: [
          { id: 'agent', title: 'Refund Agent', agent: { id: 'missing-agent' } },
          { id: 'container', title: 'Payments DB', container: { id: 'missing-db' } },
          { id: 'data-product', title: 'Payment Analytics', dataProduct: { id: 'missing-product' } },
        ],
      }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(3);
    expect(errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['steps[0].agent', 'steps[1].container', 'steps[2].dataProduct'])
    );
  });

  it('should use frontmatter.id for flow step service references when different from file path', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('flow', 'order-flow', {
        id: 'order-flow',
        version: '1.0.0',
        steps: [
          {
            id: 'step1',
            title: 'Process order',
            service: { id: 'order-service', version: '1.0.0' }, // References frontmatter.id (kebab-case)
          },
        ],
      }),
      // file.resourceId is 'OrderService' (SentenceCase), but frontmatter.id is 'order-service' (kebab-case)
      createParsedFile('service', 'OrderService', { id: 'order-service', version: '1.0.0' }),
    ];

    const errors = validateReferences(parsedFiles);
    // Should pass because frontmatter.id matches the reference
    expect(errors).toHaveLength(0);
  });

  it('should validate owner references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        id: 'user-service',
        version: '1.0.0',
        owners: ['john-doe', 'platform-team'],
      }),
      createParsedFile('user', 'john-doe', {}),
      createParsedFile('team', 'platform-team', {}),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should validate owner object references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'order-service', {
        id: 'order-service',
        version: '1.0.0',
        owners: [{ id: 'platform-team', collection: 'teams' }],
      }),
      createParsedFile('team', 'platform-team', { id: 'platform-team' }),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0);
  });

  it('should validate team member references', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('team', 'platform-team', {
        members: ['john-doe', 'jane-doe'],
      }),
      createParsedFile('user', 'john-doe', {}),
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('jane-doe');
  });

  it('should use frontmatter id for user and team references instead of filename', () => {
    const parsedFiles: ParsedFile[] = [
      createParsedFile('service', 'user-service', {
        version: '1.0.0',
        owners: ['asmith', 'msmith'], // lowercase refs
      }),
      createParsedFile('team', 'platform-team', {
        members: ['asmith'], // lowercase ref
      }),
      // User files with filename mismatch - filename has capital letters, frontmatter has lowercase
      {
        ...createParsedFile('user', 'aSmith', { id: 'asmith' }), // filename: aSmith, frontmatter: asmith
        file: {
          ...createParsedFile('user', 'aSmith', {}).file,
          path: '/test/users/aSmith.mdx',
          relativePath: 'users/aSmith.mdx',
        },
      },
      {
        ...createParsedFile('user', 'mSmith', { id: 'msmith' }), // filename: mSmith, frontmatter: msmith
        file: {
          ...createParsedFile('user', 'mSmith', {}).file,
          path: '/test/users/mSmith.mdx',
          relativePath: 'users/mSmith.mdx',
        },
      },
    ];

    const errors = validateReferences(parsedFiles);
    expect(errors).toHaveLength(0); // Should not report any errors
  });

  describe('semver version matching', () => {
    it('should support "latest" version references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'inventory-service', {
          id: 'inventory-service',
          version: '1.0.0',
          sends: [{ id: 'OutOfStock', version: 'latest' }],
        }),
        createParsedFile('event', 'OutOfStock', { id: 'OutOfStock', version: '2.0.0' }),
        createParsedFile('event', 'OutOfStock', { id: 'OutOfStock', version: '1.5.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should validate channel routes', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('channel', 'domain-bus', {
          id: 'domain-bus',
          version: '1.0.0',
          routes: [{ id: 'orders-channel' }],
        }),
        createParsedFile('channel', 'orders-channel', { id: 'orders-channel', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should validate a channel dead letter channel', () => {
      const valid = validateReferences([
        createParsedFile('channel', 'orders-queue', {
          id: 'orders-queue',
          version: '1.0.0',
          deadLetterChannel: { id: 'orders-dlq' },
        }),
        createParsedFile('channel', 'orders-dlq', { id: 'orders-dlq', version: '1.0.0' }),
      ]);
      expect(valid).toHaveLength(0);

      const missing = validateReferences([
        createParsedFile('channel', 'orders-queue', {
          id: 'orders-queue',
          version: '1.0.0',
          deadLetterChannel: { id: 'orders-dlq' },
        }),
      ]);
      expect(missing).toHaveLength(1);
      expect(missing[0].field).toBe('deadLetterChannel');
    });

    it('should validate ADR typed resource references and relationships', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('adr', 'adr-002', {
          id: 'adr-002',
          version: '1.0.0',
          appliesTo: [
            { type: 'service', id: 'order-service' },
            { type: 'system', id: 'order-management-system' },
            { type: 'data-product', id: 'order-metrics' },
          ],
          supersedes: [{ id: 'adr-001' }],
        }),
        createParsedFile('adr', 'adr-001', { id: 'adr-001', version: '1.0.0' }),
        createParsedFile('service', 'order-service', { id: 'order-service', version: '1.0.0' }),
        createParsedFile('system', 'order-management-system', { id: 'order-management-system', version: '1.0.0' }),
        createParsedFile('dataProduct', 'order-metrics', { id: 'order-metrics', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('validates the resources, decision records and proposals a proposal links to, and the proposals on a domain', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('proposal', 'split-orders', {
          id: 'split-orders',
          version: '0.1.0',
          authors: ['dboyne'],
          impacts: [{ type: 'service', id: 'order-service' }],
          decisions: [{ id: 'adr-001' }],
          supersedes: [{ id: 'single-warehouse-orders' }],
        }),
        createParsedFile('proposal', 'single-warehouse-orders', { id: 'single-warehouse-orders', version: '1.0.0' }),
        createParsedFile('domain', 'ordering', { id: 'ordering', version: '1.0.0', proposals: [{ id: 'split-orders' }] }),
        createParsedFile('adr', 'adr-001', { id: 'adr-001', version: '1.0.0' }),
        createParsedFile('service', 'order-service', { id: 'order-service', version: '1.0.0' }),
        createParsedFile('user', 'dboyne', { id: 'dboyne' }),
      ];

      expect(validateReferences(parsedFiles)).toHaveLength(0);
    });

    it('reports a proposal that a domain lists but is not in the catalog, and a missing proposal a proposal supersedes', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('proposal', 'split-orders', {
          id: 'split-orders',
          version: '0.1.0',
          supersedes: [{ id: 'missing-proposal' }],
        }),
        createParsedFile('domain', 'ordering', {
          id: 'ordering',
          version: '1.0.0',
          proposals: [{ id: 'another-missing-proposal' }],
        }),
      ];

      expect(
        validateReferences(parsedFiles)
          .map((error) => error.field)
          .sort()
      ).toEqual(['proposals[0]', 'supersedes[0]']);
    });

    it('should validate user and team owned agent and system references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('user', 'dboyne', {
          id: 'dboyne',
          ownedAgents: [{ id: 'support-agent' }],
          ownedSystems: [{ id: 'customer-management-system' }],
        }),
        createParsedFile('team', 'platform', {
          id: 'platform',
          ownedAgents: [{ id: 'support-agent' }],
          ownedSystems: [{ id: 'customer-management-system' }],
        }),
        createParsedFile('agent', 'support-agent', { id: 'support-agent', version: '1.0.0' }),
        createParsedFile('system', 'customer-management-system', { id: 'customer-management-system', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should support x-pattern version matching like "0.0.x"', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'inventory-service', {
          id: 'inventory-service',
          version: '1.0.0',
          sends: [{ id: 'GetInventoryList', version: '0.0.x' }],
        }),
        createParsedFile('command', 'GetInventoryList', { id: 'GetInventoryList', version: '0.0.1' }),
        createParsedFile('command', 'GetInventoryList', { id: 'GetInventoryList', version: '0.0.5' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should support semver range patterns like "^1.0.0"', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'user-service', {
          id: 'user-service',
          version: '1.0.0',
          sends: [{ id: 'UserCreated', version: '^1.0.0' }],
        }),
        createParsedFile('event', 'UserCreated', { id: 'UserCreated', version: '1.2.0' }),
        createParsedFile('event', 'UserCreated', { id: 'UserCreated', version: '1.0.5' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should support tilde range patterns like "~1.2.0"', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'user-service', {
          id: 'user-service',
          version: '1.0.0',
          sends: [{ id: 'UserUpdated', version: '~1.2.0' }],
        }),
        createParsedFile('event', 'UserUpdated', { id: 'UserUpdated', version: '1.2.3' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should reject invalid version patterns', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'inventory-service', {
          id: 'inventory-service',
          version: '1.0.0',
          sends: [{ id: 'GetInventoryList', version: '0.1.x' }], // No 0.1.x available
        }),
        createParsedFile('command', 'GetInventoryList', { id: 'GetInventoryList', version: '0.0.1' }),
        createParsedFile('command', 'GetInventoryList', { id: 'GetInventoryList', version: '0.2.1' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(1);
      expect(errors[0].message).toContain('does not have a version matching "0.1.x"');
      expect(errors[0].message).toContain('Available versions: 0.2.1, 0.0.1');
    });

    it('should reject semver patterns that do not match any available versions', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'user-service', {
          id: 'user-service',
          version: '1.0.0',
          sends: [{ id: 'UserCreated', version: '^2.0.0' }], // No 2.x versions available
        }),
        createParsedFile('event', 'UserCreated', { id: 'UserCreated', version: '1.2.0' }),
        createParsedFile('event', 'UserCreated', { id: 'UserCreated', version: '1.5.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(1);
      expect(errors[0].message).toContain('does not have a version matching "^2.0.0"');
      expect(errors[0].message).toContain('Available versions: 1.5.0, 1.2.0');
    });

    it('should handle resources with "latest" version when requested with patterns', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'inventory-service', {
          id: 'inventory-service',
          version: '1.0.0',
          sends: [{ id: 'StockUpdate', version: '^1.0.0' }],
        }),
        createParsedFile('event', 'StockUpdate', { id: 'StockUpdate' }), // No version specified, defaults to 'latest'
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(1); // Should fail because 'latest' doesn't match semver pattern
    });

    it('should allow exact version matches even when semver patterns fail', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'inventory-service', {
          id: 'inventory-service',
          version: '1.0.0',
          sends: [{ id: 'OutOfStock', version: '1.0.0' }], // Exact match
        }),
        createParsedFile('event', 'OutOfStock', { id: 'OutOfStock', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });
  });

  describe('domain-to-domain references', () => {
    it('should not report errors for valid domain references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          version: '1.0.0',
          domains: [
            { id: 'orders', version: '1.0.0' },
            { id: 'payments' }, // No version specified, should use latest
          ],
          services: [{ id: 'user-service' }],
        }),
        createParsedFile('domain', 'orders', { version: '1.0.0' }),
        createParsedFile('domain', 'payments', { version: '2.0.0' }),
        createParsedFile('service', 'user-service', { id: 'user-service', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should report errors for missing domain references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          version: '1.0.0',
          domains: [
            { id: 'orders' },
            { id: 'missing-domain' }, // This domain doesn't exist
          ],
        }),
        createParsedFile('domain', 'orders', { version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(1);
      expect(errors[0].type).toBe('reference');
      expect(errors[0].field).toBe('domains[1]');
      expect(errors[0].message).toContain('missing-domain');
      expect(errors[0].message).toContain('does not exist');
    });

    it('should report errors for domain references with wrong versions', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          version: '1.0.0',
          domains: [
            { id: 'orders', version: '2.0.0' }, // Version 2.0.0 doesn't exist
          ],
        }),
        createParsedFile('domain', 'orders', { version: '1.0.0' }), // Only 1.0.0 exists
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(1);
      expect(errors[0].type).toBe('reference');
      expect(errors[0].field).toBe('domains[0]');
      expect(errors[0].message).toContain('orders');
      expect(errors[0].message).toContain('does not have a version matching "2.0.0"');
    });

    it('should support semver patterns in domain references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'parent-domain', {
          version: '1.0.0',
          domains: [
            { id: 'child-domain', version: '^1.0.0' }, // Should match 1.2.0
          ],
        }),
        createParsedFile('domain', 'child-domain', { version: '1.2.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should validate complex domain hierarchies', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'enterprise', {
          version: '1.0.0',
          domains: [{ id: 'e-commerce' }, { id: 'analytics' }],
        }),
        createParsedFile('domain', 'e-commerce', {
          version: '1.0.0',
          domains: [{ id: 'orders' }, { id: 'payments' }],
          services: [{ id: 'user-service' }],
        }),
        createParsedFile('domain', 'analytics', { version: '1.0.0' }),
        createParsedFile('domain', 'orders', { version: '1.0.0' }),
        createParsedFile('domain', 'payments', { version: '1.0.0' }),
        createParsedFile('service', 'user-service', { id: 'user-service', version: '1.0.0' }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should catch circular domain references', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'domain-a', {
          version: '1.0.0',
          domains: [{ id: 'domain-b' }],
        }),
        createParsedFile('domain', 'domain-b', {
          version: '1.0.0',
          domains: [{ id: 'domain-a' }], // Circular reference
        }),
      ];

      // The validator doesn't prevent circular references, it just validates they exist
      // This should pass because both domains exist
      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0);
    });

    it('should resolve domain references without versions to latest', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          id: 'E-Commerce', // Different case from directory name
          version: '1.0.0',
          domains: [
            { id: 'Orders' }, // No version specified - should resolve to latest
            { id: 'Payments' }, // No version specified - should resolve to latest
          ],
        }),
        createParsedFile('domain', 'orders', {
          id: 'Orders', // Different case from directory name
          version: '2.0.0',
        }),
        createParsedFile('domain', 'payments', {
          id: 'Payments', // Different case from directory name
          version: '1.5.0',
        }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0); // Should pass - latest versions found
    });

    it('should handle case sensitivity between directory names and frontmatter IDs', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          id: 'E-Commerce', // Uppercase ID in lowercase directory
          version: '1.0.0',
          domains: [
            { id: 'Order-Management', version: '1.0.0' }, // Reference with specific version
          ],
        }),
        createParsedFile('domain', 'order-management', {
          id: 'Order-Management', // Different case from directory name
          version: '1.0.0',
        }),
      ];

      const errors = validateReferences(parsedFiles);
      expect(errors).toHaveLength(0); // Should pass - IDs match frontmatter, not directory names
    });
  });

  describe('eventcatalog.config.js dependencies', () => {
    it('should not report errors for references that exist in dependencies', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'order-service', {
          id: 'order-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced' }],
          receives: [{ id: 'CreateOrder' }],
        }),
      ];

      const dependencies = {
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
        command: [{ id: 'CreateOrder' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(0);
    });

    it('should still report errors for references not in dependencies or parsed files', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'order-service', {
          id: 'order-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced' }, { id: 'NonExistentEvent' }],
        }),
      ];

      const dependencies = {
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(1);
      expect(errors[0].message).toContain('NonExistentEvent');
    });

    it('should resolve version-specific references from dependencies', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'order-service', {
          id: 'order-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced', version: '1.0.0' }],
        }),
      ];

      const dependencies = {
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(0);
    });

    it('should report errors when dependency version does not match reference version', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'order-service', {
          id: 'order-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced', version: '2.0.0' }],
        }),
      ];

      const dependencies = {
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(1);
      expect(errors[0].message).toContain('does not have a version matching "2.0.0"');
      expect(errors[0].message).toContain('Available versions: 1.0.0');
    });

    it('should handle dependencies without version as latest', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('service', 'order-service', {
          id: 'order-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced' }],
        }),
      ];

      const dependencies = {
        event: [{ id: 'OrderPlaced' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(0);
    });

    it('should support all dependency resource types', () => {
      const parsedFiles: ParsedFile[] = [
        createParsedFile('domain', 'e-commerce', {
          version: '1.0.0',
          services: [{ id: 'PaymentService' }],
          domains: [{ id: 'Order' }],
          entities: [{ id: 'OrderEntity' }],
        }),
        createParsedFile('service', 'my-service', {
          id: 'my-service',
          version: '1.0.0',
          sends: [{ id: 'OrderPlaced' }],
          receives: [{ id: 'GetOrder' }],
        }),
      ];

      const dependencies = {
        service: [{ id: 'PaymentService', version: '1.0.0' }],
        domain: [{ id: 'Order', version: '1.0.0' }],
        entity: [{ id: 'OrderEntity', version: '1.0.0' }],
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
        query: [{ id: 'GetOrder' }],
      };

      const errors = validateReferences(parsedFiles, dependencies);
      expect(errors).toHaveLength(0);
    });

    it('should add dependency index entries to buildResourceIndex', () => {
      const parsedFiles: ParsedFile[] = [];
      const dependencies = {
        event: [{ id: 'OrderPlaced', version: '1.0.0' }],
        service: [{ id: 'PaymentService' }],
      };

      const index = buildResourceIndex(parsedFiles, dependencies);

      expect(index.event['OrderPlaced']).toBeDefined();
      expect(index.event['OrderPlaced'].has('1.0.0')).toBe(true);
      expect(index.service['PaymentService']).toBeDefined();
      expect(index.service['PaymentService'].has('latest')).toBe(true);
    });
  });
});
