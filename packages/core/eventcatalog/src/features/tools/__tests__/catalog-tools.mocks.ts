/**
 * Mock data for catalog-tools tests
 * Follows the Astro content collection structure
 */

// ============================================
// Mock Events
// ============================================
export const mockEvents = [
  {
    id: 'OrderCreated-1.0.0',
    slug: 'events/OrderCreated',
    collection: 'events',
    body: 'Order created event description',
    data: {
      id: 'OrderCreated',
      name: 'Order Created',
      version: '1.0.0',
      summary: 'Fired when an order is created',
      owners: ['order-team', { id: 'user-jane' }],
    },
  },
  {
    id: 'OrderCreated-2.0.0',
    slug: 'events/OrderCreated',
    collection: 'events',
    body: 'Order created event v2 description',
    data: {
      id: 'OrderCreated',
      name: 'Order Created V2',
      version: '2.0.0',
      summary: 'Updated order created event',
      owners: ['order-team'],
    },
  },
  {
    id: 'PaymentProcessed-1.0.0',
    slug: 'events/PaymentProcessed',
    collection: 'events',
    body: 'Payment processed event description',
    data: {
      id: 'PaymentProcessed',
      name: 'Payment Processed',
      version: '1.0.0',
      summary: 'Fired when a payment is processed',
      owners: ['payment-team'],
    },
  },
  {
    id: 'InventoryUpdated-1.0.0',
    slug: 'events/InventoryUpdated',
    collection: 'events',
    body: 'Inventory updated event description',
    data: {
      id: 'InventoryUpdated',
      name: 'Inventory Updated',
      version: '1.0.0',
      summary: 'Fired when inventory is updated',
      owners: [{ id: 'inventory-team' }],
    },
  },
];

// ============================================
// Mock Services
// ============================================
export const mockServices = [
  {
    id: 'OrderService-1.0.0',
    slug: 'services/OrderService',
    collection: 'services',
    body: 'Order service description',
    data: {
      id: 'OrderService',
      name: 'Order Service',
      version: '1.0.0',
      summary: 'Handles order processing',
      owners: ['order-team'],
      sends: [{ id: 'OrderCreated', version: '1.0.0' }],
      receives: [{ id: 'PaymentProcessed', version: '1.0.0' }],
      flows: [{ id: 'OrderFlow' }],
    },
  },
  {
    id: 'PaymentService-1.0.0',
    slug: 'services/PaymentService',
    collection: 'services',
    body: 'Payment service description',
    data: {
      id: 'PaymentService',
      name: 'Payment Service',
      version: '1.0.0',
      summary: 'Handles payment processing',
      owners: ['payment-team', { id: 'user-bob' }],
      sends: [{ id: 'PaymentProcessed', version: 'latest' }],
      receives: [{ id: 'OrderCreated' }], // No version = all versions
    },
  },
  {
    id: 'InventoryService-1.0.0',
    slug: 'services/InventoryService',
    collection: 'services',
    body: 'Inventory service description',
    data: {
      id: 'InventoryService',
      name: 'Inventory Service',
      version: '1.0.0',
      summary: 'Handles inventory management',
      owners: [{ id: 'inventory-team' }],
      sends: [{ id: 'InventoryUpdated', version: '1.0.0' }],
      receives: [{ id: 'OrderCreated', version: '1.0.0' }],
    },
  },
  {
    id: 'NotificationService-1.0.0',
    slug: 'services/NotificationService',
    collection: 'services',
    body: 'Notification service description',
    data: {
      id: 'NotificationService',
      name: 'Notification Service',
      version: '1.0.0',
      summary: 'Sends notifications',
      owners: [],
      receives: [{ id: 'OrderCreated', version: '2.0.0' }],
    },
  },
];

// ============================================
// Mock Systems
// ============================================
export const mockSystems = [
  {
    id: 'CoreSystem-1.0.0',
    slug: 'systems/CoreSystem',
    collection: 'systems',
    body: 'Core system description',
    data: {
      id: 'CoreSystem',
      name: 'Core System',
      version: '1.0.0',
      summary: 'Groups core order services',
      owners: ['order-team'],
      services: [{ id: 'OrderService', version: '1.0.0' }],
    },
  },
];

// ============================================
// Mock Agents
// ============================================
export const mockAgents = [
  {
    id: 'FraudReviewAgent-1.0.0',
    slug: 'agents/FraudReviewAgent',
    collection: 'agents',
    body: 'Fraud review agent description',
    data: {
      id: 'FraudReviewAgent',
      name: 'Fraud Review Agent',
      version: '1.0.0',
      summary: 'Reviews risky payments',
      owners: ['risk-team'],
      receives: [{ id: 'PaymentProcessed', version: '1.0.0' }],
      sends: [{ id: 'InventoryUpdated', version: '1.0.0' }],
      flows: [{ id: 'OrderFlow' }],
      model: {
        provider: 'OpenAI',
        name: 'gpt-4.1',
        version: '2025-04-14',
      },
    },
  },
];

// ============================================
// Mock Commands
// ============================================
export const mockCommands = [
  {
    id: 'CreateOrder-1.0.0',
    slug: 'commands/CreateOrder',
    collection: 'commands',
    body: 'Create order command description',
    data: {
      id: 'CreateOrder',
      name: 'Create Order',
      version: '1.0.0',
      summary: 'Command to create an order',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock Queries
// ============================================
export const mockQueries = [
  {
    id: 'GetOrder-1.0.0',
    slug: 'queries/GetOrder',
    collection: 'queries',
    body: 'Get order query description',
    data: {
      id: 'GetOrder',
      name: 'Get Order',
      version: '1.0.0',
      summary: 'Query to get an order',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock Flows
// ============================================
export const mockFlows = [
  {
    id: 'OrderFlow-1.0.0',
    slug: 'flows/OrderFlow',
    collection: 'flows',
    body: '# Order Processing Flow\n\nDetailed flow description in markdown.',
    data: {
      id: 'OrderFlow',
      name: 'Order Processing Flow',
      version: '1.0.0',
      summary: 'End-to-end order processing workflow',
      owners: ['order-team'],
      steps: [
        { id: 1, title: 'Order Placed', next_step: 2 },
        { id: 2, title: 'Payment Processing', message: { id: 'PaymentProcessed', version: '1.0.0' }, next_step: 3 },
        { id: 3, title: 'Order Confirmed' },
      ],
      mermaid: 'graph TD; A[Order Placed]-->B[Payment Processing]; B-->C[Order Confirmed];',
    },
  },
  {
    id: 'PaymentFlow-1.0.0',
    slug: 'flows/PaymentFlow',
    collection: 'flows',
    body: 'Payment flow description',
    data: {
      id: 'PaymentFlow',
      name: 'Payment Flow',
      version: '1.0.0',
      summary: 'Payment processing workflow',
      owners: ['payment-team'],
      steps: [],
    },
  },
];

// ============================================
// Mock Domains (with subdomains for ubiquitous language testing)
// ============================================
export const mockDomains = [
  {
    id: 'OrderDomain-1.0.0',
    slug: 'domains/OrderDomain',
    collection: 'domains',
    filePath: '/domains/OrderDomain/index.mdx',
    body: 'Order domain description',
    data: {
      id: 'OrderDomain',
      name: 'Order Domain',
      version: '1.0.0',
      summary: 'Order management domain',
      owners: ['order-team'],
      // Subdomains reference
      domains: [
        {
          data: {
            id: 'FulfillmentSubdomain',
            name: 'Fulfillment Subdomain',
            version: '1.0.0',
          },
          filePath: '/domains/OrderDomain/FulfillmentSubdomain/index.mdx',
        },
      ],
    },
  },
  {
    id: 'FulfillmentSubdomain-1.0.0',
    slug: 'domains/FulfillmentSubdomain',
    collection: 'domains',
    filePath: '/domains/OrderDomain/FulfillmentSubdomain/index.mdx',
    body: 'Fulfillment subdomain description',
    data: {
      id: 'FulfillmentSubdomain',
      name: 'Fulfillment Subdomain',
      version: '1.0.0',
      summary: 'Handles order fulfillment',
      owners: ['order-team'],
    },
  },
  {
    id: 'EmptyDomain-1.0.0',
    slug: 'domains/EmptyDomain',
    collection: 'domains',
    filePath: '/domains/EmptyDomain/index.mdx',
    body: 'Empty domain description',
    data: {
      id: 'EmptyDomain',
      name: 'Empty Domain',
      version: '1.0.0',
      summary: 'Domain with no ubiquitous language',
      owners: [],
    },
  },
];

// ============================================
// Mock Ubiquitous Languages
// ============================================
export const mockUbiquitousLanguages = [
  {
    id: 'OrderDomain-language',
    slug: 'ubiquitousLanguages/OrderDomain',
    collection: 'ubiquitousLanguages',
    filePath: '/domains/OrderDomain/language.mdx',
    body: 'Order domain ubiquitous language',
    data: {
      dictionary: [
        {
          id: 'order',
          name: 'Order',
          summary: 'A request to purchase goods or services',
          icon: 'ShoppingCart',
        },
        {
          id: 'line-item',
          name: 'Line Item',
          summary: 'An individual product or service within an order',
          icon: 'Package',
        },
        {
          id: 'customer',
          name: 'Customer',
          summary: 'A person or entity placing an order',
        },
      ],
    },
  },
  {
    id: 'FulfillmentSubdomain-language',
    slug: 'ubiquitousLanguages/FulfillmentSubdomain',
    collection: 'ubiquitousLanguages',
    filePath: '/domains/OrderDomain/FulfillmentSubdomain/language.mdx',
    body: 'Fulfillment subdomain ubiquitous language',
    data: {
      dictionary: [
        {
          id: 'shipment',
          name: 'Shipment',
          summary: 'A package sent to fulfill an order',
          icon: 'Truck',
        },
        {
          id: 'customer',
          name: 'Customer',
          summary: 'Duplicate term - recipient of a shipment',
        },
      ],
    },
  },
];

// ============================================
// Mock Channels
// ============================================
export const mockChannels = [
  {
    id: 'OrderChannel-1.0.0',
    slug: 'channels/OrderChannel',
    collection: 'channels',
    body: 'Order channel description',
    data: {
      id: 'OrderChannel',
      name: 'Order Channel',
      version: '1.0.0',
      summary: 'Channel for order events',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock Entities
// ============================================
export const mockEntities = [
  {
    id: 'Order-1.0.0',
    slug: 'entities/Order',
    collection: 'entities',
    body: 'Order entity description',
    data: {
      id: 'Order',
      name: 'Order',
      version: '1.0.0',
      summary: 'Order entity',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock Teams
// ============================================
export const mockTeams = [
  {
    id: 'order-team',
    slug: 'teams/order-team',
    collection: 'teams',
    body: 'The order team handles all order-related services.',
    data: {
      id: 'order-team',
      name: 'Order Team',
      email: 'order-team@company.com',
      slackDirectMessageUrl: 'https://slack.com/dm/order-team',
      members: ['user-jane', 'user-john'],
      summary: 'Handles order processing',
    },
  },
  {
    id: 'payment-team',
    slug: 'teams/payment-team',
    collection: 'teams',
    body: 'The payment team handles all payment-related services.',
    data: {
      id: 'payment-team',
      name: 'Payment Team',
      email: 'payment-team@company.com',
      slackDirectMessageUrl: 'https://slack.com/dm/payment-team',
      members: ['user-bob'],
      summary: 'Handles payment processing',
    },
  },
  {
    id: 'inventory-team',
    slug: 'teams/inventory-team',
    collection: 'teams',
    body: 'The inventory team handles all inventory-related services.',
    data: {
      id: 'inventory-team',
      name: 'Inventory Team',
      email: 'inventory-team@company.com',
      members: [],
      summary: 'Handles inventory management',
    },
  },
];

// ============================================
// Mock Users
// ============================================
export const mockUsers = [
  {
    id: 'user-jane',
    slug: 'users/user-jane',
    collection: 'users',
    body: 'Jane is the lead engineer on the order team.',
    data: {
      id: 'user-jane',
      name: 'Jane Doe',
      email: 'jane@company.com',
      role: 'Lead Engineer',
      slackDirectMessageUrl: 'https://slack.com/dm/jane',
      summary: 'Lead engineer on order team',
    },
  },
  {
    id: 'user-john',
    slug: 'users/user-john',
    collection: 'users',
    body: 'John is a senior engineer on the order team.',
    data: {
      id: 'user-john',
      name: 'John Smith',
      email: 'john@company.com',
      role: 'Senior Engineer',
      slackDirectMessageUrl: 'https://slack.com/dm/john',
      summary: 'Senior engineer on order team',
    },
  },
  {
    id: 'user-bob',
    slug: 'users/user-bob',
    collection: 'users',
    body: 'Bob is the lead engineer on the payment team.',
    data: {
      id: 'user-bob',
      name: 'Bob Johnson',
      email: 'bob@company.com',
      role: 'Lead Engineer',
      summary: 'Lead engineer on payment team',
    },
  },
];

// ============================================
// Mock Containers (for completeness)
// ============================================
export const mockContainers = [
  {
    id: 'OrderDatabase-1.0.0',
    slug: 'containers/OrderDatabase',
    collection: 'containers',
    body: 'Order database description',
    data: {
      id: 'OrderDatabase',
      name: 'Order Database',
      version: '1.0.0',
      summary: 'Order data storage',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock Diagrams (for completeness)
// ============================================
export const mockDiagrams = [
  {
    id: 'SystemOverview-1.0.0',
    slug: 'diagrams/SystemOverview',
    collection: 'diagrams',
    body: 'System overview diagram',
    data: {
      id: 'SystemOverview',
      name: 'System Overview',
      version: '1.0.0',
      summary: 'High-level system diagram',
      owners: ['order-team'],
    },
  },
];

// ============================================
// Mock ADRs
// ============================================
export const mockAdrs = [
  {
    id: 'adr-001-1.0.0',
    slug: 'adrs/adr-001',
    collection: 'adrs',
    body: 'ADR description',
    data: {
      id: 'adr-001',
      name: 'Choose event-driven orders',
      version: '1.0.0',
      summary: 'Decision to use events for order workflows',
      owners: ['order-team'],
      status: 'accepted',
      date: new Date('2025-01-01'),
    },
  },
];

// ============================================
// Mock Schemas
// ============================================
export const mockSchemas = [
  {
    id: 'file://schemas/OrderCreated.schema.json',
    collection: 'schemas',
    body: '{"type":"object","title":"OrderCreated"}',
    data: {
      id: 'file://schemas/OrderCreated.schema.json',
      ref: 'file://schemas/OrderCreated.schema.json',
      name: 'OrderCreated.schema.json',
      format: 'jsonschema',
      content: '{"type":"object","title":"OrderCreated"}',
      source: {
        provider: 'file',
        path: 'schemas/OrderCreated.schema.json',
      },
      message: {
        collectionName: 'events',
        id: 'OrderCreated',
        name: 'Order Created',
        version: '1.0.0',
        summary: 'Fired when an order is created',
        owners: ['order-team'],
      },
      latest: true,
    },
  },
];

// ============================================
// Mock Custom Pages (custom documentation)
// ============================================
export const mockCustomPages = [
  {
    id: 'docs/payments/runbook',
    collection: 'customPages',
    body: [
      'Intro to operating payments.',
      '',
      '## Refund failures',
      'When a refund fails, retry the refund three times.',
      '',
      '## Chargeback handling',
      'Chargebacks are disputed via the acquirer portal.',
    ].join('\n'),
    data: {
      title: 'Payment Runbook',
      summary: 'How we operate payments',
      owners: ['payment-team'],
    },
  },
  {
    id: 'docs/onboarding',
    collection: 'customPages',
    body: 'Welcome to the team. Ask the order team for repository access.',
    data: {
      title: 'Onboarding Guide',
      summary: 'Getting started as a new engineer',
      slug: 'getting-started',
    },
  },
];

// ============================================
// Mock proposals
// ============================================
export const mockProposals = [
  {
    id: 'split-orders-0.1.0',
    slug: 'proposals/split-orders',
    collection: 'proposals',
    body: 'Split an order into shipments',
    data: {
      id: 'split-orders',
      name: 'Split orders across warehouses',
      version: '0.1.0',
      summary: 'Fulfil one order from more than one warehouse',
      owners: ['order-team'],
      status: 'in-review',
      impacts: [{ type: 'service', id: 'OrderService' }],
    },
  },
];

// ============================================
// Helper to get all mocks by collection
// ============================================
export const mockCollections: Record<string, any[]> = {
  events: mockEvents,
  agents: mockAgents,
  systems: mockSystems,
  services: mockServices,
  commands: mockCommands,
  queries: mockQueries,
  flows: mockFlows,
  domains: mockDomains,
  channels: mockChannels,
  entities: mockEntities,
  adrs: mockAdrs,
  proposals: mockProposals,
  containers: mockContainers,
  diagrams: mockDiagrams,
  schemas: mockSchemas,
  teams: mockTeams,
  users: mockUsers,
  ubiquitousLanguages: mockUbiquitousLanguages,
  customPages: mockCustomPages,
};
