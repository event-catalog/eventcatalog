import { expect, describe, it, vi, beforeEach } from 'vitest';
import type { CollectionKey } from 'astro:content';

const mockChannels = [
  {
    id: 'EventBus-1.0.0',
    slug: 'EventBus',
    collection: 'channels',
    data: {
      id: 'EventBus',
      name: 'Event Bus',
      version: '1.0.0',
      routes: [{ id: 'DownstreamQueue', version: '1.0.0' }],
    },
  },
  {
    id: 'DownstreamQueue-1.0.0',
    slug: 'DownstreamQueue',
    collection: 'channels',
    data: {
      id: 'DownstreamQueue',
      name: 'Downstream Queue',
      version: '1.0.0',
      routes: [{ id: 'FinalQueue', version: '1.0.0' }],
    },
  },
  {
    id: 'FinalQueue-1.0.0',
    slug: 'FinalQueue',
    collection: 'channels',
    data: {
      id: 'FinalQueue',
      name: 'Final Queue',
      version: '1.0.0',
      deadLetterChannel: { id: 'FinalQueueDLQ' },
    },
  },
  {
    id: 'FinalQueueDLQ-1.0.0',
    slug: 'FinalQueueDLQ',
    collection: 'channels',
    data: {
      id: 'FinalQueueDLQ',
      name: 'Final Queue DLQ',
      version: '1.0.0',
      // What getChannels (mocked below) works out
      isDeadLetterChannel: true,
      deadLetterFor: [{ id: 'FinalQueue', version: '1.0.0', name: 'Final Queue' }],
    },
  },
  {
    id: 'UnrelatedChannel-1.0.0',
    slug: 'UnrelatedChannel',
    collection: 'channels',
    data: {
      id: 'UnrelatedChannel',
      name: 'Unrelated Channel',
      version: '1.0.0',
    },
  },
  // A saga's queue, fed by two topics
  {
    id: 'SagaTopicA-1.0.0',
    slug: 'SagaTopicA',
    collection: 'channels',
    data: { id: 'SagaTopicA', name: 'Saga Topic A', version: '1.0.0', routes: [{ id: 'SagaQueue' }] },
  },
  {
    id: 'SagaTopicB-1.0.0',
    slug: 'SagaTopicB',
    collection: 'channels',
    data: { id: 'SagaTopicB', name: 'Saga Topic B', version: '1.0.0', routes: [{ id: 'SagaQueue' }] },
  },
  {
    id: 'SagaQueue-1.0.0',
    slug: 'SagaQueue',
    collection: 'channels',
    data: { id: 'SagaQueue', name: 'Saga Queue', version: '1.0.0' },
  },
];

const mockEvents = [
  {
    id: 'OrderCreated-1.0.0',
    slug: 'OrderCreated',
    collection: 'events',
    data: { id: 'OrderCreated', name: 'Order Created', version: '1.0.0' },
  },
  {
    id: 'OrderUpdated-1.0.0',
    slug: 'OrderUpdated',
    collection: 'events',
    data: { id: 'OrderUpdated', name: 'Order Updated', version: '1.0.0' },
  },
  {
    id: 'MessageWithChannelOnItself-1.0.0',
    slug: 'MessageWithChannelOnItself',
    collection: 'events',
    data: {
      id: 'MessageWithChannelOnItself',
      name: 'Message With Channel On Itself',
      version: '1.0.0',
      channels: [{ id: 'EventBus', version: '1.0.0' }],
    },
  },
  {
    id: 'MessageOnAnotherChannel-1.0.0',
    slug: 'MessageOnAnotherChannel',
    collection: 'events',
    data: {
      id: 'MessageOnAnotherChannel',
      name: 'Message On Another Channel',
      version: '1.0.0',
      channels: [{ id: 'UnrelatedChannel', version: '1.0.0' }],
    },
  },
  {
    id: 'SagaMessageA-1.0.0',
    slug: 'SagaMessageA',
    collection: 'events',
    data: { id: 'SagaMessageA', name: 'Saga Message A', version: '1.0.0' },
  },
  {
    id: 'SagaMessageB-1.0.0',
    slug: 'SagaMessageB',
    collection: 'events',
    data: { id: 'SagaMessageB', name: 'Saga Message B', version: '1.0.0' },
  },
  {
    id: 'MessageNothingSends-1.0.0',
    slug: 'MessageNothingSends',
    collection: 'events',
    data: { id: 'MessageNothingSends', name: 'Message Nothing Sends', version: '1.0.0' },
  },
];

const mockServices = [
  {
    id: 'OrderService-1.0.0',
    slug: 'OrderService',
    collection: 'services',
    data: {
      id: 'OrderService',
      name: 'Order Service',
      version: '1.0.0',
      sends: [
        { id: 'OrderCreated', version: '1.0.0', to: [{ id: 'EventBus', version: '1.0.0' }] },
        { id: 'OrderUpdated', version: '1.0.0', to: [{ id: 'EventBus', version: '1.0.0' }] },
      ],
    },
  },
  {
    id: 'NotificationService-1.0.0',
    slug: 'NotificationService',
    collection: 'services',
    data: {
      id: 'NotificationService',
      name: 'Notification Service',
      version: '1.0.0',
      receives: [
        { id: 'OrderCreated', version: '1.0.0', from: [{ id: 'EventBus', version: '1.0.0' }] },
        { id: 'OrderUpdated', version: '1.0.0', from: [{ id: 'EventBus', version: '1.0.0' }] },
      ],
    },
  },
  {
    id: 'ReportingService-1.0.0',
    slug: 'ReportingService',
    collection: 'services',
    data: {
      id: 'ReportingService',
      name: 'Reporting Service',
      version: '1.0.0',
      // Routed through a different channel, so it must not appear on the EventBus graph
      receives: [{ id: 'OrderCreated', version: '1.0.0', from: [{ id: 'UnrelatedChannel', version: '1.0.0' }] }],
    },
  },
  {
    id: 'LegacyService-1.0.0',
    slug: 'LegacyService',
    collection: 'services',
    data: {
      id: 'LegacyService',
      name: 'Legacy Service',
      version: '1.0.0',
      // No channel routing of its own, so the message's own `channels` decides
      sends: [{ id: 'MessageWithChannelOnItself', version: '1.0.0' }],
    },
  },
  {
    id: 'SearchIndexer-1.0.0',
    slug: 'SearchIndexer',
    collection: 'services',
    data: {
      id: 'SearchIndexer',
      name: 'Search Indexer',
      version: '1.0.0',
      receives: [
        { id: 'OrderCreated', version: '1.0.0', from: [{ id: 'FinalQueue', version: '1.0.0' }] },
        { id: 'OrderUpdated', version: '1.0.0', from: [{ id: 'FinalQueue', version: '1.0.0' }] },
      ],
    },
  },
  {
    id: 'AuditService-1.0.0',
    slug: 'AuditService',
    collection: 'services',
    data: {
      id: 'AuditService',
      name: 'Audit Service',
      version: '1.0.0',
      // Nothing says where this message is put, so it's drawn on every channel that leads to FinalQueue
      receives: [{ id: 'MessageNothingSends', version: '1.0.0', from: [{ id: 'FinalQueue', version: '1.0.0' }] }],
    },
  },
  {
    id: 'SagaService-1.0.0',
    slug: 'SagaService',
    collection: 'services',
    data: {
      id: 'SagaService',
      name: 'Saga Service',
      version: '1.0.0',
      sends: [
        { id: 'SagaMessageA', version: '1.0.0', to: [{ id: 'SagaTopicA' }] },
        { id: 'SagaMessageB', version: '1.0.0', to: [{ id: 'SagaTopicB' }] },
      ],
      receives: [
        { id: 'SagaMessageA', version: '1.0.0', from: [{ id: 'SagaQueue' }] },
        { id: 'SagaMessageB', version: '1.0.0', from: [{ id: 'SagaQueue' }] },
      ],
    },
  },
];

const mockAgents = [
  {
    id: 'SupportAgent-1.0.0',
    slug: 'SupportAgent',
    collection: 'agents',
    data: {
      id: 'SupportAgent',
      name: 'Support Agent',
      version: '1.0.0',
      receives: [{ id: 'MessageWithChannelOnItself', version: '1.0.0', from: [{ id: 'EventBus', version: '1.0.0' }] }],
    },
  },
];

vi.mock('astro:content', async (importOriginal) => {
  return {
    ...(await importOriginal<typeof import('astro:content')>()),
    getCollection: (key: CollectionKey) => {
      switch (key) {
        case 'channels':
          return Promise.resolve(mockChannels);
        case 'services':
          return Promise.resolve(mockServices);
        case 'agents':
          return Promise.resolve(mockAgents);
        case 'events':
          return Promise.resolve(mockEvents);
        case 'commands':
          return Promise.resolve([]);
        case 'queries':
          return Promise.resolve([]);
        default:
          return Promise.resolve([]);
      }
    },
  };
});

vi.mock('@utils/collections/channels', async (importOriginal) => {
  return {
    ...(await importOriginal<typeof import('@utils/collections/channels')>()),
    getChannels: () => Promise.resolve(mockChannels),
  };
});

const { getNodesAndEdges, getNodesAndEdgesForChannelChain } = await import('@utils/node-graphs/channel-node-graph');

const idsFor = (nodes: any[]) => nodes.map((node) => node.id);
const edgesFor = (edges: any[]) => edges.map((edge) => `${edge.source} -> ${edge.target} (${edge.label})`);

describe('Channels NodeGraph', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getNodesAndEdges', () => {
    it('when the channel does not exist in the catalog, no nodes or edges are returned', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'DoesNotExist', version: '1.0.0' });

      expect(nodes).toEqual([]);
      expect(edges).toEqual([]);
    });

    it('when the channel exists, the channel itself is rendered as the focused node', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      const channelNode = nodes.find((node: any) => node.id === 'EventBus-1.0.0');

      expect(channelNode).toEqual(
        expect.objectContaining({
          id: 'EventBus-1.0.0',
          type: 'channels',
          data: expect.objectContaining({
            isFocused: true,
            channel: expect.objectContaining({ id: 'EventBus', version: '1.0.0' }),
            contextMenu: expect.arrayContaining([
              expect.objectContaining({ label: 'Focus node', href: '/visualiser/channels/EventBus/1.0.0' }),
            ]),
          }),
        })
      );
    });

    it('lays the graph out, giving every edge a route to be drawn along', async () => {
      const { edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(edges.length).toBeGreaterThan(0);
      for (const edge of edges) {
        expect(edge.data.route).toBeDefined();
      }
    });

    it('when layout is false, the graph is returned without positions or routes', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0', layout: false });

      expect(nodes.length).toBeGreaterThan(0);
      for (const node of nodes) {
        expect(node.position).toEqual({ x: 0, y: 0 });
      }
      for (const edge of edges) {
        expect(edge.data.route).toBeUndefined();
      }
    });

    it('when a service sends a message to the channel, the service and the message are rendered upstream of the channel', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).toEqual(expect.arrayContaining(['OrderService-1.0.0', 'OrderCreated-1.0.0']));
      expect(edgesFor(edges)).toEqual(
        expect.arrayContaining([
          'OrderService-1.0.0 -> OrderCreated-1.0.0 (publishes \nevent)',
          'OrderCreated-1.0.0 -> EventBus-1.0.0 (routes to)',
        ])
      );
    });

    it('when a service receives more than one message from the channel, a single grouped edge is rendered to that service', async () => {
      const { edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      const consumerEdges = edges.filter((edge: any) => edge.target === 'NotificationService-1.0.0');

      expect(consumerEdges).toHaveLength(1);
      expect(consumerEdges[0].label).toBe('consumes 2\nmessages');
      expect(consumerEdges[0].source).toBe('EventBus-1.0.0');
    });

    it('when an agent receives a message from the channel, the agent is rendered downstream of the channel', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      const agentNode = nodes.find((node: any) => node.id === 'SupportAgent-1.0.0');

      expect(agentNode).toEqual(
        expect.objectContaining({
          type: 'agents',
          data: expect.objectContaining({ agent: expect.objectContaining({ id: 'SupportAgent' }) }),
        })
      );
      expect(edgesFor(edges)).toEqual(expect.arrayContaining(['EventBus-1.0.0 -> SupportAgent-1.0.0 (subscribed to)']));
    });

    it('when a message declares the channel on itself and the sending service declares no channel, the service is still rendered as a producer', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).toEqual(expect.arrayContaining(['LegacyService-1.0.0', 'MessageWithChannelOnItself-1.0.0']));
      expect(edgesFor(edges)).toEqual(
        expect.arrayContaining([
          'LegacyService-1.0.0 -> MessageWithChannelOnItself-1.0.0 (publishes \nevent)',
          'MessageWithChannelOnItself-1.0.0 -> EventBus-1.0.0 (routes to)',
        ])
      );
    });

    it('when a service routes a message through a different channel, that service is not rendered on this channel', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).not.toContain('ReportingService-1.0.0');
    });

    it('when a message belongs to a different channel, that message is not rendered on this channel', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).not.toContain('MessageOnAnotherChannel-1.0.0');
    });

    it('when a queue is fed by several topics, each topic only shows the messages sent to it', async () => {
      const topicA = await getNodesAndEdges({ id: 'SagaTopicA', version: '1.0.0', layout: false });
      const topicB = await getNodesAndEdges({ id: 'SagaTopicB', version: '1.0.0', layout: false });

      expect(idsFor(topicA.nodes)).toContain('SagaMessageA-1.0.0');
      expect(idsFor(topicA.nodes)).not.toContain('SagaMessageB-1.0.0');
      expect(edgesFor(topicA.edges)).toEqual(expect.arrayContaining(['SagaQueue-1.0.0 -> SagaService-1.0.0 (subscribed to)']));
      expect(idsFor(topicB.nodes)).toContain('SagaMessageB-1.0.0');
      expect(idsFor(topicB.nodes)).not.toContain('SagaMessageA-1.0.0');
    });

    it('when a queue is fed by several topics, the queue shows every message it receives', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'SagaQueue', version: '1.0.0', layout: false });

      expect(idsFor(nodes)).toEqual(expect.arrayContaining(['SagaMessageA-1.0.0', 'SagaMessageB-1.0.0']));
    });

    it('when nothing says which channel a message is put on, a consumer receiving it further down the route is still shown', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0', layout: false });

      expect(idsFor(nodes)).toContain('MessageNothingSends-1.0.0');
    });

    it('when the channel routes to another channel, the routed channel is rendered downstream', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).toContain('DownstreamQueue-1.0.0');
      expect(edgesFor(edges)).toEqual(expect.arrayContaining(['EventBus-1.0.0 -> DownstreamQueue-1.0.0 (routes to)']));
    });

    it('when another channel routes into this channel, that channel is rendered upstream', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'DownstreamQueue', version: '1.0.0' });

      expect(idsFor(nodes)).toContain('EventBus-1.0.0');
      expect(edgesFor(edges)).toEqual(expect.arrayContaining(['EventBus-1.0.0 -> DownstreamQueue-1.0.0 (routes to)']));
    });

    it('lets "Simulate messages" animate the edges from producers and to consumers, but not into a dead letter channel', async () => {
      const { edges } = await getNodesAndEdges({ id: 'FinalQueue', version: '1.0.0', layout: false });
      const edge = (id: string) => edges.find((e: any) => e.id === id);

      // Edges of type "multiline" never animate
      for (const e of edges.filter((e: any) => e.label !== 'dead-letters to')) {
        expect(e.type).not.toBe('multiline');
      }
      expect(edge('FinalQueue-1.0.0-SearchIndexer-1.0.0')).toBeDefined();
      expect(edges.find((e: any) => e.label === 'dead-letters to').data.animated).toBe(false);
    });

    it('when the channel has a dead letter channel, the dead letter channel is rendered downstream of it', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'FinalQueue', version: '1.0.0' });

      expect(idsFor(nodes)).toContain('FinalQueueDLQ-1.0.0');
      expect(edgesFor(edges)).toEqual(expect.arrayContaining(['FinalQueue-1.0.0 -> FinalQueueDLQ-1.0.0 (dead-letters to)']));
      // From the bottom of the channel, dashed, in crimson
      expect(edges.find((edge: any) => edge.label === 'dead-letters to')).toMatchObject({
        sourceHandle: 'dead-letter',
        // Red: edges are coloured by a stylesheet rule, so the colour comes from a class
        className: 'ec-dead-letter-edge',
        style: { stroke: '#ef4444', strokeDasharray: '6 4' },
        markerEnd: { color: '#ef4444' },
      });
    });

    it('renders the dead letter channels of the other channels on the graph, e.g. the end of the route', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(idsFor(nodes)).toContain('FinalQueueDLQ-1.0.0');
      expect(edgesFor(edges)).toEqual(expect.arrayContaining(['FinalQueue-1.0.0 -> FinalQueueDLQ-1.0.0 (dead-letters to)']));
    });

    it('when the channel is a dead letter channel, the channels that send their dead letters to it are rendered upstream', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'FinalQueueDLQ', version: '1.0.0' });

      expect(idsFor(nodes)).toContain('FinalQueue-1.0.0');
      expect(edgesFor(edges)).toEqual(['FinalQueue-1.0.0 -> FinalQueueDLQ-1.0.0 (dead-letters to)']);
    });

    it('renders the complete channel route around a focused channel without connecting messages directly to it', async () => {
      const { nodes, edges } = await getNodesAndEdges({ id: 'DownstreamQueue', version: '1.0.0' });
      const renderedEdges = edgesFor(edges);

      expect(idsFor(nodes)).toEqual(
        expect.arrayContaining([
          'OrderService-1.0.0',
          'OrderCreated-1.0.0',
          'OrderUpdated-1.0.0',
          'EventBus-1.0.0',
          'DownstreamQueue-1.0.0',
          'FinalQueue-1.0.0',
          'SearchIndexer-1.0.0',
        ])
      );
      expect(renderedEdges).toEqual(
        expect.arrayContaining([
          'OrderService-1.0.0 -> OrderCreated-1.0.0 (publishes \nevent)',
          'OrderCreated-1.0.0 -> EventBus-1.0.0 (routes to)',
          'EventBus-1.0.0 -> DownstreamQueue-1.0.0 (routes to)',
          'DownstreamQueue-1.0.0 -> FinalQueue-1.0.0 (routes to)',
          'FinalQueue-1.0.0 -> SearchIndexer-1.0.0 (consumes 2\nmessages)',
        ])
      );
      expect(renderedEdges).not.toEqual(
        expect.arrayContaining([
          'OrderCreated-1.0.0 -> DownstreamQueue-1.0.0 (routes to)',
          'OrderUpdated-1.0.0 -> DownstreamQueue-1.0.0 (routes to)',
        ])
      );
    });

    it('deduplicates channel route edges shared by multiple messages', async () => {
      const { edges } = await getNodesAndEdges({ id: 'DownstreamQueue', version: '1.0.0' });

      expect(
        edges.filter((edge: any) => edge.source === 'EventBus-1.0.0' && edge.target === 'DownstreamQueue-1.0.0')
      ).toHaveLength(1);
      expect(
        edges.filter((edge: any) => edge.source === 'DownstreamQueue-1.0.0' && edge.target === 'FinalQueue-1.0.0')
      ).toHaveLength(1);
    });

    it('when nodes are laid out, every node is given a calculated position', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'EventBus', version: '1.0.0' });

      expect(nodes.length).toBeGreaterThan(0);
      nodes.forEach((node: any) => {
        expect(typeof node.position.x).toBe('number');
        expect(typeof node.position.y).toBe('number');
      });
    });
  });

  describe('getNodesAndEdgesForChannelChain', () => {
    it('adds a context menu to every channel in the route chain', () => {
      const { nodes } = getNodesAndEdgesForChannelChain({
        source: mockEvents[0],
        target: mockServices[1],
        channelChain: mockChannels.slice(0, 2) as any,
      });

      expect(nodes).toHaveLength(2);
      expect(nodes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: 'EventBus-1.0.0',
            data: expect.objectContaining({
              contextMenu: expect.arrayContaining([
                { label: 'Read documentation', href: '/docs/channels/EventBus/1.0.0' },
                { label: 'Focus node', href: '/visualiser/channels/EventBus/1.0.0' },
              ]),
            }),
          }),
          expect.objectContaining({
            id: 'DownstreamQueue-1.0.0',
            data: expect.objectContaining({
              contextMenu: expect.arrayContaining([
                { label: 'Read documentation', href: '/docs/channels/DownstreamQueue/1.0.0' },
                { label: 'Focus node', href: '/visualiser/channels/DownstreamQueue/1.0.0' },
              ]),
            }),
          }),
        ])
      );
    });

    it('labels the edge into the target accepts for a command or query, and consumes for an event', () => {
      const lastLabel = (collection: string) =>
        getNodesAndEdgesForChannelChain({
          source: { ...mockEvents[0], collection } as any,
          target: mockServices[1],
          channelChain: mockChannels.slice(0, 1) as any,
        }).edges.at(-1)!.label;

      expect(lastLabel('commands')).toBe('accepts');
      expect(lastLabel('queries')).toBe('accepts');
      expect(lastLabel('events')).toBe('consumes');
    });
  });
});
