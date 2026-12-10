import { expect, describe, it, vi } from 'vitest';
import { getNodesAndEdgesForEvents } from '../../node-graphs/message-node-graph';
import { getNodesAndEdges as getContainerNodesAndEdges } from '../../node-graphs/container-node-graph';
import { getNodesAndEdges as getChannelNodesAndEdges } from '../../node-graphs/channel-node-graph';
import { getNodesAndEdges as getServiceNodesAndEdges } from '../../node-graphs/services-node-graph';
import { getNodesAndEdges as getSystemNodesAndEdges } from '../../node-graphs/systems-node-graph';

// The orders database sends a change data capture event through its CDC topic, which the billing service and the
// analytics warehouse (loaded by a sink connector) receive. The warehouse also loads OrderCompleted, which the order
// service publishes to the order events topic. The order service writes to the orders database.
const entry = (collection: string, id: string, data: Record<string, any> = {}) => ({
  id: `${id}-1.0.0`,
  collection,
  data: { id, name: id, version: '1.0.0', ...data } as Record<string, any>,
});

const orderRowChanged = entry('events', 'OrderRowChanged');
const orderCompleted = entry('events', 'OrderCompleted');
const ordersCdc = entry('channels', 'orders-cdc', { type: 'stream' });
const orderEvents = entry('channels', 'order-events', { type: 'stream' });
const ordersDatabase = entry('containers', 'orders-db', {
  container_type: 'database',
  sends: [{ id: 'OrderRowChanged', version: '1.0.0', to: [{ id: 'orders-cdc', version: '1.0.0' }] }],
});
const warehouse = entry('containers', 'warehouse', {
  container_type: 'dataWarehouse',
  receives: [
    { id: 'OrderRowChanged', version: '1.0.0', from: [{ id: 'orders-cdc', version: '1.0.0' }] },
    { id: 'OrderCompleted', version: '1.0.0', from: [{ id: 'order-events', version: '1.0.0' }] },
  ],
});
const orderService = entry('services', 'OrderService', {
  sends: [{ id: 'OrderCompleted', version: '1.0.0', to: [{ id: 'order-events', version: '1.0.0' }] }],
  writesTo: [{ id: 'orders-db', version: '1.0.0' }],
});
const billingService = entry('services', 'BillingService', {
  receives: [{ id: 'OrderRowChanged', version: '1.0.0', from: [{ id: 'orders-cdc', version: '1.0.0' }] }],
});

// The order system has the order service and its database
const orderSystem = entry('systems', 'OrderSystem', {
  services: [{ id: 'OrderService', version: '1.0.0' }],
  containers: [{ id: 'orders-db', version: '1.0.0' }],
});

const collections: Record<string, any[]> = {
  events: [orderRowChanged, orderCompleted],
  channels: [ordersCdc, orderEvents],
  containers: [ordersDatabase, warehouse],
  services: [orderService, billingService],
  systems: [orderSystem],
};

vi.mock('astro:content', async (importOriginal) => ({
  ...(await importOriginal<typeof import('astro:content')>()),
  getCollection: (key: string) => Promise.resolve(collections[key] ?? []),
}));

const nodeOf = (graph: { nodes: any[] }, id: string) => graph.nodes.find((node) => node.id === id);
const edgesOf = (graph: { edges: any[] }) => graph.edges.map((edge) => `${edge.source} -> ${edge.target}`).sort();

describe('containers sending and receiving messages', () => {
  describe("a message's diagram", () => {
    it('draws a container that sends the message as a data store, publishing it through its channel', async () => {
      const graph = await getNodesAndEdgesForEvents({ id: 'OrderRowChanged', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'orders-db-1.0.0')).toMatchObject({
        type: 'data',
        data: { mode: 'simple', data: { id: 'orders-db', container_type: 'database' } },
      });
      expect(edgesOf(graph)).toEqual(
        [
          'orders-db-1.0.0 -> OrderRowChanged-1.0.0',
          'OrderRowChanged-1.0.0 -> orders-cdc-1.0.0',
          'orders-cdc-1.0.0 -> BillingService-1.0.0',
          'orders-cdc-1.0.0 -> warehouse-1.0.0',
        ].sort()
      );
    });

    it('draws a container that receives the message as a data store, consuming it from its channel', async () => {
      const graph = await getNodesAndEdgesForEvents({ id: 'OrderCompleted', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'warehouse-1.0.0')).toMatchObject({ type: 'data', data: { data: { id: 'warehouse' } } });
      expect(edgesOf(graph)).toEqual(
        [
          'OrderService-1.0.0 -> OrderCompleted-1.0.0',
          'OrderCompleted-1.0.0 -> order-events-1.0.0',
          'order-events-1.0.0 -> warehouse-1.0.0',
        ].sort()
      );
    });
  });

  describe("a container's diagram", () => {
    it('draws the messages a container sends, through its channel, to what receives them', async () => {
      const graph = await getContainerNodesAndEdges({ id: 'orders-db', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'orders-db-1.0.0')).toMatchObject({ type: 'data', data: { isFocused: true } });
      expect(edgesOf(graph)).toEqual(
        [
          'OrderService-1.0.0 -> orders-db-1.0.0',
          'orders-db-1.0.0 -> OrderRowChanged-1.0.0',
          'OrderRowChanged-1.0.0 -> orders-cdc-1.0.0',
          'orders-cdc-1.0.0 -> BillingService-1.0.0',
          'orders-cdc-1.0.0 -> warehouse-1.0.0',
        ].sort()
      );
    });

    it('draws the messages a container receives, from their channels, with what sends them', async () => {
      const graph = await getContainerNodesAndEdges({ id: 'warehouse', version: '1.0.0', layout: false });

      expect(edgesOf(graph)).toEqual(
        [
          'orders-db-1.0.0 -> OrderRowChanged-1.0.0',
          'OrderRowChanged-1.0.0 -> orders-cdc-1.0.0',
          'orders-cdc-1.0.0 -> warehouse-1.0.0',
          'OrderService-1.0.0 -> OrderCompleted-1.0.0',
          'OrderCompleted-1.0.0 -> order-events-1.0.0',
          'order-events-1.0.0 -> warehouse-1.0.0',
        ].sort()
      );
      // The container is drawn once, as the data store being viewed
      expect(graph.nodes.filter((node: any) => node.id === 'warehouse-1.0.0')).toHaveLength(1);
      expect(nodeOf(graph, 'orders-db-1.0.0')).toMatchObject({ type: 'data' });
    });
  });

  describe("a channel's diagram", () => {
    it('draws containers that send to the channel and receive from it as data stores', async () => {
      const graph = await getChannelNodesAndEdges({ id: 'orders-cdc', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'orders-db-1.0.0')).toMatchObject({ type: 'data', data: { data: { id: 'orders-db' } } });
      expect(nodeOf(graph, 'warehouse-1.0.0')).toMatchObject({ type: 'data', data: { data: { id: 'warehouse' } } });
      expect(edgesOf(graph)).toEqual(
        expect.arrayContaining([
          'orders-db-1.0.0 -> OrderRowChanged-1.0.0',
          'orders-cdc-1.0.0 -> warehouse-1.0.0',
          'orders-cdc-1.0.0 -> BillingService-1.0.0',
        ])
      );
    });
  });

  describe("a service's diagram", () => {
    it('draws the container that sends a message the service receives, as its producer', async () => {
      const graph = await getServiceNodesAndEdges({ id: 'BillingService', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'orders-db-1.0.0')).toMatchObject({ type: 'data', data: { data: { id: 'orders-db' } } });
      expect(edgesOf(graph)).toEqual(
        expect.arrayContaining(['orders-db-1.0.0 -> OrderRowChanged-1.0.0', 'orders-cdc-1.0.0 -> BillingService-1.0.0'])
      );
    });

    it('draws the container that receives a message the service sends, as its consumer', async () => {
      const graph = await getServiceNodesAndEdges({ id: 'OrderService', version: '1.0.0', layout: false });

      expect(nodeOf(graph, 'warehouse-1.0.0')).toMatchObject({ type: 'data', data: { data: { id: 'warehouse' } } });
      expect(edgesOf(graph)).toEqual(expect.arrayContaining(['order-events-1.0.0 -> warehouse-1.0.0']));
    });
  });

  describe("a system's diagram", () => {
    it("draws its container's messages, without changing the container in the catalog when it merges the graphs", async () => {
      const sendsBefore = structuredClone(ordersDatabase.data.sends);

      const graph = await getSystemNodesAndEdges({ id: 'OrderSystem', version: '1.0.0', layout: false });

      expect(edgesOf(graph)).toEqual(
        expect.arrayContaining(['orders-db-1.0.0 -> OrderRowChanged-1.0.0', 'OrderRowChanged-1.0.0 -> orders-cdc-1.0.0'])
      );
      // Graphs are merged into each other (the service's, which writes to the container, and the container's own):
      // the container's pointers in the catalog stay as written
      expect(ordersDatabase.data.sends).toEqual(sendsBefore);
      const again = await getContainerNodesAndEdges({ id: 'orders-db', version: '1.0.0', layout: false });
      expect(edgesOf(again)).toEqual(expect.arrayContaining(['orders-db-1.0.0 -> OrderRowChanged-1.0.0']));
    });
  });

  describe('channels routing to other channels', () => {
    // The CDC topic routes to a filtered topic, which a sink container loads from
    const filtered = entry('channels', 'orders-cdc-filtered', { type: 'stream' });
    const archive = entry('containers', 'archive', {
      container_type: 'objectStore',
      receives: [{ id: 'OrderRowChanged', version: '1.0.0', from: [{ id: 'orders-cdc-filtered', version: '1.0.0' }] }],
    });
    const routedCdc = { ...ordersCdc, data: { ...ordersCdc.data, routes: [{ id: 'orders-cdc-filtered', version: '1.0.0' }] } };

    const withRoute = async (run: () => Promise<void>) => {
      const before = { channels: collections.channels, containers: collections.containers };
      collections.channels = [routedCdc, orderEvents, filtered];
      collections.containers = [ordersDatabase, warehouse, archive];
      try {
        await run();
      } finally {
        Object.assign(collections, before);
      }
    };

    it("draws the route from a container's channel to the channel a container receives from, on the message's diagram", () =>
      withRoute(async () => {
        const graph = await getNodesAndEdgesForEvents({ id: 'OrderRowChanged', version: '1.0.0', layout: false });

        expect(edgesOf(graph)).toEqual(
          expect.arrayContaining([
            'orders-db-1.0.0 -> OrderRowChanged-1.0.0',
            'OrderRowChanged-1.0.0 -> orders-cdc-1.0.0',
            'orders-cdc-1.0.0 -> orders-cdc-filtered-1.0.0',
            'orders-cdc-filtered-1.0.0 -> archive-1.0.0',
          ])
        );
      }));

    it("draws the same route on the sending container's diagram and the receiving container's", () =>
      withRoute(async () => {
        const route = ['orders-cdc-1.0.0 -> orders-cdc-filtered-1.0.0', 'orders-cdc-filtered-1.0.0 -> archive-1.0.0'];
        const sender = await getContainerNodesAndEdges({ id: 'orders-db', version: '1.0.0', layout: false });
        const receiver = await getContainerNodesAndEdges({ id: 'archive', version: '1.0.0', layout: false });

        expect(edgesOf(sender)).toEqual(expect.arrayContaining(route));
        expect(edgesOf(receiver)).toEqual(expect.arrayContaining(['orders-db-1.0.0 -> OrderRowChanged-1.0.0', ...route]));
      }));

    it("draws the container receiving through the route on the first channel's diagram", () =>
      withRoute(async () => {
        const graph = await getChannelNodesAndEdges({ id: 'orders-cdc', version: '1.0.0', layout: false });

        expect(edgesOf(graph)).toEqual(
          expect.arrayContaining(['orders-cdc-1.0.0 -> orders-cdc-filtered-1.0.0', 'orders-cdc-filtered-1.0.0 -> archive-1.0.0'])
        );
      }));
  });

  describe('their own words for their edges', () => {
    // The database says how it publishes its change events, the warehouse how it loads them
    const labelled = async (run: () => Promise<void>) => {
      const before = collections.containers;
      collections.containers = [
        {
          ...ordersDatabase,
          data: {
            ...ordersDatabase.data,
            sends: [
              {
                ...ordersDatabase.data.sends[0],
                edge: { label: 'streams row changes', description: 'Debezium reads the write-ahead log' },
              },
            ],
          },
        },
        {
          ...warehouse,
          data: {
            ...warehouse.data,
            receives: [{ ...warehouse.data.receives[0], edge: { label: 'loads via Snowpipe' } }, warehouse.data.receives[1]],
          },
        },
      ];
      try {
        await run();
      } finally {
        collections.containers = before;
      }
    };
    const labelOf = (graph: { edges: any[] }, source: string, target: string) =>
      graph.edges.find((edge) => edge.source === source && edge.target === target);

    it.each([
      ["the message's", () => getNodesAndEdgesForEvents({ id: 'OrderRowChanged', version: '1.0.0', layout: false })],
      ["the sending container's", () => getContainerNodesAndEdges({ id: 'orders-db', version: '1.0.0', layout: false })],
      ["the receiving container's", () => getContainerNodesAndEdges({ id: 'warehouse', version: '1.0.0', layout: false })],
      ["the channel's", () => getChannelNodesAndEdges({ id: 'orders-cdc', version: '1.0.0', layout: false })],
    ])("draws a container's edges with its sends and receives entries' labels on %s diagram", (_name, build) =>
      labelled(async () => {
        const graph = await build();

        expect(labelOf(graph, 'orders-db-1.0.0', 'OrderRowChanged-1.0.0')).toMatchObject({
          label: 'streams row changes',
          data: { description: 'Debezium reads the write-ahead log' },
        });
        expect(labelOf(graph, 'orders-cdc-1.0.0', 'warehouse-1.0.0')).toMatchObject({ label: 'loads via Snowpipe' });
      })
    );

    it("draws the label on a service's diagram, where the container is the producer", () =>
      labelled(async () => {
        const graph = await getServiceNodesAndEdges({ id: 'BillingService', version: '1.0.0', layout: false });

        expect(labelOf(graph, 'orders-db-1.0.0', 'OrderRowChanged-1.0.0')).toMatchObject({ label: 'streams row changes' });
      }));
  });
});
