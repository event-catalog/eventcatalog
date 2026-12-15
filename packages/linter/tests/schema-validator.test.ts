import { describe, it, expect } from 'vitest';
import { validateSchema } from '../src/validators/schema-validator';
import { ParsedFile } from '../src/parser';
import { CatalogFile } from '../src/scanner';

const createParsedFile = (resourceType: any, frontmatter: any, resourceId = 'test-resource'): ParsedFile => {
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

describe('validateSchema', () => {
  describe('domain validation', () => {
    it('should pass with valid domain frontmatter', () => {
      const parsedFile = createParsedFile('domain', {
        id: 'sales',
        name: 'Sales Domain',
        version: '1.0.0',
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should fail with missing required fields', () => {
      const parsedFile = createParsedFile('domain', {
        id: 'sales',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].type).toBe('schema');
    });

    it('should fail with invalid version format', () => {
      const parsedFile = createParsedFile('domain', {
        id: 'sales',
        name: 'Sales Domain',
        version: 'invalid-version',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].message).toContain('semantic version');
    });
  });

  describe('service validation', () => {
    it('should pass with valid service frontmatter', () => {
      const parsedFile = createParsedFile('service', {
        id: 'user-service',
        name: 'User Service',
        version: '2.1.0',
        sends: [{ id: 'user-created' }],
        receives: [{ id: 'create-user', version: '1.0.0' }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with generic specifications and a custom icon', () => {
      const parsedFile = createParsedFile('service', {
        id: 'carrier-adapter',
        name: 'Carrier Adapter',
        version: '1.0.0',
        specifications: [
          { type: 'generic', path: 'specs/carrier.wsdl', name: 'Carrier WSDL', icon: '/icons/soap.svg' },
          { type: 'generic', path: 'specs/shipment.xsd' },
        ],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with deprecated field', () => {
      const parsedFile = createParsedFile('service', {
        id: 'user-service',
        name: 'User Service',
        version: '2.1.0',
        deprecated: {
          date: '2024-01-01',
          message: 'Use new-user-service instead',
        },
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });
  });

  describe('event validation', () => {
    it('should pass with valid event frontmatter', () => {
      const parsedFile = createParsedFile('event', {
        id: 'user-created',
        name: 'User Created',
        version: '1.0.0',
        draft: true,
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with draft object', () => {
      const parsedFile = createParsedFile('event', {
        id: 'user-created',
        name: 'User Created',
        version: '1.0.0',
        draft: {
          title: 'Work in Progress',
          message: 'This event is still being designed',
        },
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });
  });

  describe('query validation', () => {
    it.each(['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'QUERY'])(
      'accepts the HTTP %s method on an operation',
      (method) => {
        const parsedFile = createParsedFile('query', {
          id: 'list-books',
          name: 'List Books',
          version: '1.0.0',
          operation: { method, path: '/api/v1/books', statusCodes: ['200', '400'] },
        });

        expect(validateSchema(parsedFile)).toHaveLength(0);
      }
    );

    it('rejects an operation method that is not an HTTP method', () => {
      const parsedFile = createParsedFile('query', {
        id: 'list-books',
        name: 'List Books',
        version: '1.0.0',
        operation: { method: 'FETCH', path: '/api/v1/books' },
      });

      expect(validateSchema(parsedFile).length).toBeGreaterThan(0);
    });
  });

  describe('flow validation', () => {
    it('should pass with valid flow frontmatter', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'user-registration',
        name: 'User Registration Flow',
        version: '1.0.0',
        steps: [
          {
            id: 'step1',
            title: 'User submits form',
            actor: { name: 'User' },
            next_step: 'step2',
          },
          {
            id: 'step2',
            title: 'Service creates user',
            service: { id: 'user-service', version: '1.0.0' },
          },
        ],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with agent, container, and data product flow steps', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'refund-flow',
        name: 'Refund Flow',
        version: '1.0.0',
        steps: [
          {
            id: 'agent',
            type: 'agent',
            title: 'Refund Agent',
            agent: { id: 'refund-agent' },
            next_step: 'container',
          },
          {
            id: 'container',
            title: 'Payments DB',
            container: { id: 'payments-db' },
            next_step: 'data-product',
          },
          {
            id: 'data-product',
            title: 'Payment Analytics',
            dataProduct: { id: 'payment-analytics' },
          },
          {
            id: 'payments-system',
            title: 'Payments System',
            systems: { id: 'payments-system', version: '1.0.0' },
          },
          {
            id: 'billing-system',
            title: 'Billing System',
            system: { id: 'billing-system' },
          },
        ],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('passes with channel steps and steps without a title', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
        steps: [
          { id: 'checkout', service: { id: 'checkout-api' }, next_step: 'orders' },
          { id: 'orders', channel: { id: 'orders-topic', version: '1.0.0' }, next_step: 'done' },
          { id: 'done', title: 'Order placed', custom: { color: 'green' } },
        ],
      });

      expect(validateSchema(parsedFile)).toHaveLength(0);
    });

    it('explains which resources a step points at when it points at more than one', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
        steps: [{ id: 'checkout', title: 'Checkout', message: { id: 'PlaceOrder' }, service: { id: 'checkout-api' } }],
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual([
        'steps.0.service: Step "checkout" points at message and service. A step can only be one thing, so split it into two steps.',
      ]);
    });

    it('explains that a step uses next_step or next_steps, not both', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
        steps: [{ id: 'checkout', title: 'Checkout', next_step: 'a', next_steps: ['b'] }],
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual([
        'steps.0.next_steps: Step "checkout" has both next_step and next_steps. Use next_step for one next step, or next_steps for several.',
      ]);
    });

    it('should pass with annotations on steps, with or without a colour', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
        steps: [
          { id: 'checkout', title: 'Checkout' },
          { id: 2, title: 'Pay' },
        ],
        annotations: [
          { title: 'Fallback', description: 'Only when the gateway fails.', color: 'red', steps: ['checkout', 2] },
          { title: 'Legacy', steps: [2] },
        ],
      });

      expect(validateSchema(parsedFile)).toHaveLength(0);
    });

    it('should fail when an annotation has a colour that is not in the list, or no steps', () => {
      const parsedFile = createParsedFile('flow', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
        steps: [{ id: 'checkout', title: 'Checkout' }],
        annotations: [
          { title: 'Fallback', color: 'chartreuse', steps: ['checkout'] },
          { title: 'Legacy', steps: [] },
        ],
      });

      expect(validateSchema(parsedFile).map((error) => error.field)).toEqual(['annotations.0.color', 'annotations.1.steps']);
    });
  });

  describe('entity validation', () => {
    it('should pass with valid entity frontmatter', () => {
      const parsedFile = createParsedFile('entity', {
        id: 'user',
        name: 'User',
        version: '1.0.0',
        aggregateRoot: true,
        identifier: 'userId',
        properties: [
          {
            name: 'userId',
            type: 'string',
            required: true,
            description: 'Unique identifier',
          },
          {
            name: 'orders',
            type: 'Order[]',
            references: 'order',
            referenceTarget: 'entity',
            relationType: 'one-to-many',
          },
          {
            name: 'profile',
            type: 'object',
            properties: [
              {
                name: 'displayName',
                type: 'string',
              },
              {
                name: 'preferences',
                type: 'object',
                properties: [
                  {
                    name: 'locale',
                    type: 'string',
                  },
                ],
              },
            ],
          },
        ],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });
  });

  describe('user validation', () => {
    it('should pass with valid user frontmatter', () => {
      const parsedFile = createParsedFile('user', {
        id: 'john-doe',
        name: 'John Doe',
        email: 'john.doe@example.com',
        role: 'Developer',
        ownedSystems: [{ id: 'customer-management-system' }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with minimal user frontmatter', () => {
      const parsedFile = createParsedFile('user', {
        id: 'jane-doe',
        name: 'Jane Doe',
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should fail with invalid email format', () => {
      const parsedFile = createParsedFile('user', {
        id: 'john-doe',
        name: 'John Doe',
        email: 'invalid-email-format',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].type).toBe('schema');
      expect(errors[0].field).toBe('email');
      expect(errors[0].message).toContain('Invalid email');
    });

    it('should fail with empty email string', () => {
      const parsedFile = createParsedFile('user', {
        id: 'john-doe',
        name: 'John Doe',
        email: '',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].field).toBe('email');
    });
  });

  describe('team validation', () => {
    it('should pass with valid team frontmatter', () => {
      const parsedFile = createParsedFile('team', {
        id: 'platform-team',
        name: 'Platform Team',
        email: 'platform-team@example.com',
        summary: 'Handles platform infrastructure',
        members: ['john-doe', 'jane-doe'],
        ownedSystems: [{ id: 'customer-management-system' }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with minimal team frontmatter', () => {
      const parsedFile = createParsedFile('team', {
        id: 'platform-team',
        name: 'Platform Team',
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should fail with invalid email format', () => {
      const parsedFile = createParsedFile('team', {
        id: 'platform-team',
        name: 'Platform Team',
        email: 'not-an-email',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0].type).toBe('schema');
      expect(errors[0].field).toBe('email');
      expect(errors[0].message).toContain('Invalid email');
    });
  });

  describe('data store validation', () => {
    it('should pass with valid data store frontmatter', () => {
      const parsedFile = createParsedFile('dataStore', {
        id: 'user-data-store',
        name: 'User Data Store',
        version: '1.0.0',
        container_type: 'database',
        technology: 'PostgreSQL',
        authoritative: true,
        access_mode: 'readWrite',
        classification: 'public',
        residency: 'US',
        retention: '1 year',
      });
      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with messages the data store sends and receives itself, and a messages details panel toggle', () => {
      const parsedFile = createParsedFile('dataStore', {
        id: 'orders-db',
        name: 'Orders DB',
        version: '1.0.0',
        container_type: 'database',
        sends: [
          {
            id: 'order-row-changed',
            version: '1.0.0',
            to: [{ id: 'orders-db-cdc', delivery_mode: 'pull' }],
            edge: { label: 'streams changes', description: 'Every row change' },
          },
        ],
        receives: [{ id: 'order-placed', from: [{ id: 'orders' }], triggers: [{ id: 'order-row-changed' }] }],
        detailsPanel: { messages: { visible: false } },
      });
      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should fail with an invalid delivery mode on a channel the data store sends to', () => {
      const parsedFile = createParsedFile('dataStore', {
        id: 'orders-db',
        name: 'Orders DB',
        version: '1.0.0',
        container_type: 'database',
        sends: [{ id: 'order-row-changed', to: [{ id: 'orders-db-cdc', delivery_mode: 'stream' }] }],
      });
      const errors = validateSchema(parsedFile);
      expect(errors.map((error) => error.field)).toEqual(['sends.0.to.0.delivery_mode']);
    });

    it('should fail with invalid container type', () => {
      const parsedFile = createParsedFile('dataStore', {
        id: 'user-data-store',
        name: 'User Data Store',
        version: '1.0.0',
        container_type: 'invalid-container-type',
      });
      const errors = validateSchema(parsedFile);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('newer resource validation', () => {
    it('should pass with valid agent frontmatter', () => {
      const parsedFile = createParsedFile('agent', {
        id: 'refund-agent',
        name: 'Refund Agent',
        version: '1.0.0',
        receives: [{ id: 'RefundRequested' }],
        readsFrom: [{ id: 'payments-db' }],
        tools: [{ name: 'Payment lookup', type: 'mcp' }],
        model: { provider: 'OpenAI', name: 'gpt-4.1-mini' },
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with valid system frontmatter', () => {
      const parsedFile = createParsedFile('system', {
        id: 'customer-management-system',
        name: 'Customer Management System',
        version: '1.0.0',
        scope: 'internal',
        services: [{ id: 'customer-api' }],
        flows: [{ id: 'customer-registration' }],
        entities: [{ id: 'customer' }],
        containers: [{ id: 'customer-database' }],
        relationships: [{ id: 'identity-provider', label: 'delegates authentication to' }],
        actors: [{ id: 'customer', name: 'Customer', label: 'registers', direction: 'inbound' }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with valid container frontmatter', () => {
      const parsedFile = createParsedFile('container', {
        id: 'payments-db',
        name: 'Payments DB',
        version: '1.0.0',
        container_type: 'other',
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with valid data product frontmatter', () => {
      const parsedFile = createParsedFile('dataProduct', {
        id: 'payment-analytics',
        name: 'Payment Analytics',
        version: '1.0.0',
        inputs: [{ id: 'PaymentProcessed' }],
        outputs: [{ id: 'payments-db', contract: { path: 'contract.json', name: 'Payments Contract' } }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('should pass with valid adr frontmatter', () => {
      const parsedFile = createParsedFile('adr', {
        id: 'adr-001',
        name: 'Use events',
        version: '1.0.0',
        status: 'accepted',
        date: '2026-05-26',
        appliesTo: [{ type: 'service', id: 'OrderService' }],
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });

    it('accepts an adr date parsed from YAML as a Date', () => {
      const parsedFile = createParsedFile('adr', {
        id: 'adr-001',
        name: 'Use events',
        version: '1.0.0',
        status: 'accepted',
        date: new Date('2026-05-26'),
      });

      expect(validateSchema(parsedFile)).toHaveLength(0);
    });

    it('reports a missing adr status and date as missing', () => {
      const parsedFile = createParsedFile('adr', { id: 'adr-001', name: 'Use events', version: '1.0.0' });

      const errors = validateSchema(parsedFile);
      expect(errors.map((error) => error.message)).toEqual([
        "status: Expected 'proposed' | 'accepted' | 'rejected' | 'deprecated' | 'superseded', but received undefined",
        'date: Expected date, but received undefined',
      ]);
    });

    it('reports an adr date that is not a date as invalid', () => {
      const parsedFile = createParsedFile('adr', {
        id: 'adr-001',
        name: 'Use events',
        version: '1.0.0',
        status: 'accepted',
        date: 'not-a-date',
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual(['date: Invalid date']);
    });

    it('accepts a proposal with a status, and no date', () => {
      const parsedFile = createParsedFile('proposal', {
        id: 'split-orders',
        name: 'Split orders',
        version: '0.1.0',
        status: 'in-review',
        authors: ['dboyne'],
        impacts: [{ type: 'service', id: 'OrderService' }],
        decisions: [{ id: 'adr-001' }],
        supersedes: [{ id: 'single-warehouse-orders' }],
      });

      expect(validateSchema(parsedFile)).toHaveLength(0);
    });

    it('reports a proposal status that is not one of the proposal statuses', () => {
      const parsedFile = createParsedFile('proposal', {
        id: 'split-orders',
        name: 'Split orders',
        version: '0.1.0',
        status: 'proposed',
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual([
        "status: Invalid enum value. Expected 'draft' | 'in-review' | 'accepted' | 'rejected', received 'proposed'",
      ]);
    });

    it('accepts proposals listed on a domain and on a system', () => {
      const domain = createParsedFile('domain', {
        id: 'Ordering',
        name: 'Ordering',
        version: '1.0.0',
        proposals: [{ id: 'split-orders' }],
      });
      const system = createParsedFile('system', {
        id: 'search',
        name: 'Search',
        version: '1.0.0',
        proposals: [{ id: 'real-time' }],
      });

      expect([...validateSchema(domain), ...validateSchema(system)]).toHaveLength(0);
    });

    it('accepts a channel type of queue, topic or stream, and nothing else', () => {
      for (const type of ['queue', 'topic', 'stream']) {
        expect(
          validateSchema(createParsedFile('channel', { id: 'orders', name: 'Orders', version: '1.0.0', type }))
        ).toHaveLength(0);
      }

      const errors = validateSchema(
        createParsedFile('channel', { id: 'orders', name: 'Orders', version: '1.0.0', type: 'pipe' })
      );
      expect(errors).toHaveLength(1);
      expect(errors[0].field).toBe('type');
    });

    it('describes a key/value field given the wrong type as expecting an object', () => {
      const parsedFile = createParsedFile('channel', {
        id: 'orders',
        name: 'Orders',
        version: '1.0.0',
        parameters: ['env'],
      });

      const errors = validateSchema(parsedFile);
      expect(errors.map((error) => error.message)).toEqual(['parameters: Expected object, but received array']);
      expect(errors[0].rule).toBe('schema/valid-type');
    });

    it('reports an enum given a value of the wrong type as a type error', () => {
      const parsedFile = createParsedFile('adr', {
        id: 'adr-001',
        name: 'Use events',
        version: '1.0.0',
        status: 1,
        date: '2026-05-26',
      });

      const errors = validateSchema(parsedFile);
      expect(errors.map((error) => error.message)).toEqual([
        "status: Expected 'proposed' | 'accepted' | 'rejected' | 'deprecated' | 'superseded', but received number",
      ]);
      expect(errors[0].rule).toBe('schema/valid-type');
    });

    it('reports a value that does not match a literal', () => {
      const parsedFile = createParsedFile('entity', {
        id: 'order',
        name: 'Order',
        version: '1.0.0',
        properties: [{ name: 'customer', type: 'string', referenceTarget: 'service' }],
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual([
        'properties.0.referenceTarget: Invalid literal value, expected "entity"',
      ]);
    });

    it('reports a malformed url', () => {
      const parsedFile = createParsedFile('service', {
        id: 'user-service',
        name: 'User Service',
        version: '1.0.0',
        attachments: [{ url: 'not-a-url', title: 'Docs' }],
      });

      expect(validateSchema(parsedFile).map((error) => error.message)).toEqual(['attachments.0.url: Invalid url']);
    });

    describe('dates where an object is expected (an unquoted YAML date)', () => {
      const date = new Date('2026-10-14');
      const service = { id: 'user-service', name: 'User Service', version: '1.0.0' };

      it('reports a date given for an object field', () => {
        const errors = validateSchema(createParsedFile('service', { ...service, repository: date }));

        expect(errors.map((error) => error.message)).toEqual(['repository: Expected object, but received date']);
        expect(errors[0].rule).toBe('schema/valid-type');
      });

      it('reports a date in a list of objects, not the fields missing from it', () => {
        const errors = validateSchema(createParsedFile('service', { ...service, sends: [date] }));

        expect(errors.map((error) => error.message)).toEqual(['sends.0: Expected object, but received date']);
      });

      it('reports a date given for a field that is either a flag or an object', () => {
        const errors = validateSchema(createParsedFile('service', { ...service, draft: date }));

        expect(errors.map((error) => error.message)).toEqual(['draft: Invalid input']);
      });

      it('reports a date given as a value in a key/value field', () => {
        const parsedFile = createParsedFile('channel', {
          id: 'orders',
          name: 'Orders',
          version: '1.0.0',
          parameters: { env: date },
        });

        expect(validateSchema(parsedFile).map((error) => error.message)).toEqual([
          'parameters.env: Expected object, but received date',
        ]);
      });

      it('still accepts a date where a date is expected', () => {
        const parsedFile = createParsedFile('adr', {
          id: 'adr-001',
          name: 'Use events',
          version: '1.0.0',
          status: 'accepted',
          date,
        });

        expect(validateSchema(parsedFile)).toHaveLength(0);
      });
    });

    it('should pass with valid diagram frontmatter', () => {
      const parsedFile = createParsedFile('diagram', {
        id: 'order-flow',
        name: 'Order Flow',
        version: '1.0.0',
      });

      const errors = validateSchema(parsedFile);
      expect(errors).toHaveLength(0);
    });
  });
});
