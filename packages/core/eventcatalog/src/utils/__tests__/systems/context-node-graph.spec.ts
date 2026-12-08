import type { CollectionKey } from 'astro:content';
import { expect, describe, it, vi, beforeEach } from 'vitest';
import { MarkerType } from '@xyflow/react';
import { getNodesAndEdges } from '@utils/node-graphs/system-context-node-graph';

// Each test sets its own systems via `setSystems` before calling the builder.
let systems: any[] = [];
const setSystems = (next: any[]) => {
  systems = next;
};

const makeSystem = (id: string, data: Record<string, any> = {}) => ({
  id: `systems/${id}/index.mdx`,
  slug: `systems/${id}`,
  collection: 'systems',
  data: { id, name: id, version: '1.0.0', ...data },
});

vi.mock('astro:content', async (importOriginal) => {
  return {
    ...(await importOriginal<typeof import('astro:content')>()),
    getCollection: (key: CollectionKey) => {
      switch (key) {
        case 'systems':
          return Promise.resolve(systems);
        case 'services':
        default:
          return Promise.resolve([]);
      }
    },
  };
});

describe('System Context NodeGraph', () => {
  beforeEach(() => {
    systems = [];
  });

  describe('incoming system relationships', () => {
    it('includes the source system and edge when the requested system is only a relationship target', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'delivers shipments with' }] }),
        makeSystem('Carrier'),
      ]);

      const { nodes, edges } = await getNodesAndEdges({ id: 'Carrier', version: '1.0.0' });

      expect(nodes.map((node: any) => node.id).sort()).toEqual(['Carrier-1.0.0', 'Shipping-1.0.0']);
      expect(edges).toHaveLength(1);
      expect(edges[0]).toMatchObject({
        source: 'Shipping-1.0.0',
        target: 'Carrier-1.0.0',
        label: 'delivers shipments with',
      });
      expect(edges[0].markerEnd).toEqual({ type: MarkerType.ArrowClosed, width: 20, height: 20 });
      expect(edges[0].markerStart).toBeUndefined();
    });
  });

  it('marks the requested system as the one being viewed', async () => {
    setSystems([makeSystem('Shipping', { relationships: [{ id: 'Carrier' }] }), makeSystem('Carrier')]);

    const { nodes } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

    expect(nodes.find((node: any) => node.id === 'Shipping-1.0.0')?.data.isFocused).toBe(true);
    expect(nodes.find((node: any) => node.id === 'Carrier-1.0.0')?.data.isFocused).toBeUndefined();
  });

  describe('reciprocal system relationships', () => {
    it('collapses two reciprocal relationships into a single double-headed edge', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'delivers shipments for' }] }),
        makeSystem('Carrier', { relationships: [{ id: 'Shipping', label: 'delivers shipments for' }] }),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      const systemEdges = edges.filter((edge: any) => edge.source.startsWith('Shipping') || edge.source.startsWith('Carrier'));

      // One edge, not two, with arrowheads on both ends.
      expect(systemEdges).toHaveLength(1);
      expect(systemEdges[0].markerStart).toEqual({ type: MarkerType.ArrowClosed, width: 20, height: 20 });
      expect(systemEdges[0].markerEnd).toEqual({ type: MarkerType.ArrowClosed, width: 20, height: 20 });
    });

    it('joins the two direction labels when they differ', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'sends shipments to' }] }),
        makeSystem('Carrier', { relationships: [{ id: 'Shipping', label: 'returns tracking to' }] }),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].label).toBe('sends shipments to / returns tracking to');
    });

    it('keeps a single label when both directions share the same label', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'delivers shipments for' }] }),
        makeSystem('Carrier', { relationships: [{ id: 'Shipping', label: 'delivers shipments for' }] }),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].label).toBe('delivers shipments for');
    });

    it('leaves a one-directional relationship as a single-headed edge', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'delivers shipments for' }] }),
        makeSystem('Carrier'),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].markerEnd).toEqual({ type: MarkerType.ArrowClosed, width: 20, height: 20 });
      expect(edges[0].markerStart).toBeUndefined();
    });
  });

  describe('edges drawn as relationships and actors say (their `edge`)', () => {
    it('when a relationship gives an edge label and description, its edge shows the label and carries the description', async () => {
      setSystems([
        makeSystem('Shipping', {
          relationships: [
            { id: 'Carrier', edge: { label: 'books collections with', description: 'Nightly, through the carrier API' } },
          ],
        }),
        makeSystem('Carrier'),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].label).toBe('books collections with');
      expect(edges[0].data?.description).toBe('Nightly, through the carrier API');
    });

    it('when a relationship gives a flat label (as before edge), its edge still shows it', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'delivers shipments with' }] }),
        makeSystem('Carrier'),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges[0].label).toBe('delivers shipments with');
      expect(edges[0].data?.description).toBeUndefined();
    });

    it('when a relationship gives both a flat label and an edge label, the edge label is shown', async () => {
      setSystems([
        makeSystem('Shipping', { relationships: [{ id: 'Carrier', label: 'old words', edge: { label: 'new words' } }] }),
        makeSystem('Carrier'),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges[0].label).toBe('new words');
    });

    it("when a relationship's edge gives a description but no label, its flat label is shown with the description", async () => {
      setSystems([
        makeSystem('Shipping', {
          relationships: [{ id: 'Carrier', label: 'delivers shipments with', edge: { description: 'Same day in cities' } }],
        }),
        makeSystem('Carrier'),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges[0].label).toBe('delivers shipments with');
      expect(edges[0].data?.description).toBe('Same day in cities');
    });

    it('when two systems relate to each other, their single edge keeps both descriptions', async () => {
      setSystems([
        makeSystem('Shipping', {
          relationships: [{ id: 'Carrier', edge: { label: 'sends shipments to', description: 'Each morning' } }],
        }),
        makeSystem('Carrier', {
          relationships: [{ id: 'Shipping', edge: { label: 'returns tracking to', description: 'As parcels move' } }],
        }),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].label).toBe('sends shipments to / returns tracking to');
      expect(edges[0].data?.description).toBe('Each morning\n\nAs parcels move');
    });

    it('when an actor gives an edge label and description, its edge shows the label and carries the description', async () => {
      setSystems([
        makeSystem('Shipping', {
          actors: [
            { id: 'customer', name: 'Customer', edge: { label: 'tracks parcels in', description: 'From the mobile app' } },
          ],
        }),
      ]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges).toHaveLength(1);
      expect(edges[0].label).toBe('tracks parcels in');
      expect(edges[0].data?.description).toBe('From the mobile app');
    });

    it('when an actor gives a flat label (as before edge), its edge still shows it', async () => {
      setSystems([makeSystem('Shipping', { actors: [{ id: 'customer', name: 'Customer', label: 'tracks parcels in' }] })]);

      const { edges } = await getNodesAndEdges({ id: 'Shipping', version: '1.0.0' });

      expect(edges[0].label).toBe('tracks parcels in');
    });
  });
});
