import type { CollectionEntry } from 'astro:content';
import { describe, expect, it, vi } from 'vitest';
import { buildContainerNode } from '../container';

vi.mock('@utils/feature', () => ({
  isVisualiserEnabled: () => true,
  isChangelogEnabled: () => false,
}));

vi.mock('@utils/url-builder', () => ({
  buildUrl: (path: string) => path,
}));

const container = {
  id: 'containers/OrdersDb/index.mdx',
  slug: 'containers/OrdersDb',
  collection: 'containers',
  data: {
    id: 'OrdersDb',
    name: 'Orders Database',
    version: '1.0.0',
    owners: [],
    servicesThatWriteToContainer: [{ data: { id: 'OrderService', version: '1.0.0' } }],
  },
} as unknown as CollectionEntry<'containers'>;

const owners = [{ collection: 'teams', data: { id: 'ordering', name: 'Ordering Team' } }];

const emptyContext = {
  services: [],
  domains: [],
  events: [],
  commands: [],
  queries: [],
  flows: [],
  containers: [],
  dataProducts: [],
  diagrams: [],
  adrs: [],
  resourceDocs: [],
  resourceDocCategories: [],
} as any;

const titles = (node: ReturnType<typeof buildContainerNode>) =>
  (node.pages || []).map((page) => (typeof page === 'string' ? page : page.title));

describe('buildContainerNode', () => {
  it('keeps the generated sidebar when no custom sidebar is given', () => {
    expect(titles(buildContainerNode(container, owners, emptyContext))).toEqual([
      'Quick Reference',
      'Architecture',
      'Writes',
      'Owners',
    ]);
  });
});

describe('a container that sends and receives messages itself', () => {
  // A database's change data capture stream, and a command it receives (both hydrated to messages)
  const cdcContainer = {
    ...container,
    data: {
      ...container.data,
      sends: [{ collection: 'events', data: { id: 'OrderRowChanged', version: '1.0.0' } }],
      receives: [{ collection: 'commands', data: { id: 'ArchiveOrders', version: '2.0.0' } }],
    },
  } as unknown as CollectionEntry<'containers'>;
  const cdcTopic = { collection: 'channels', data: { id: 'orders-cdc', version: '1.0.0' } } as CollectionEntry<'channels'>;
  const sectionOf = (node: ReturnType<typeof buildContainerNode>, title: string) =>
    (node.pages || []).find((page) => typeof page !== 'string' && page.title === title) as any;

  it('lists the messages it sends and receives, and the channels they go through, after what reads and writes it', () => {
    const node = buildContainerNode(cdcContainer, owners, emptyContext, [], { channels: [cdcTopic] });

    expect(titles(node)).toEqual([
      'Quick Reference',
      'Architecture',
      'Writes',
      'Outbound Messages',
      'Inbound Messages',
      'Channels',
      'Owners',
    ]);
    expect(sectionOf(node, 'Outbound Messages').pages).toEqual(['event:OrderRowChanged:1.0.0']);
    expect(sectionOf(node, 'Inbound Messages').pages).toEqual(['command:ArchiveOrders:2.0.0']);
    expect(sectionOf(node, 'Channels').pages).toEqual(['channel:orders-cdc:1.0.0']);
  });

  it("hides the messages when the container's details panel turns them off", () => {
    const hidden = {
      ...cdcContainer,
      data: { ...cdcContainer.data, detailsPanel: { messages: { visible: false } } },
    } as unknown as CollectionEntry<'containers'>;

    expect(titles(buildContainerNode(hidden, owners, emptyContext))).toEqual([
      'Quick Reference',
      'Architecture',
      'Writes',
      'Owners',
    ]);
  });
});

describe('buildContainerNode with a custom sidebar', () => {
  it('renders exactly the listed sections, in order', () => {
    const node = buildContainerNode(container, owners, emptyContext, [], {
      sidebar: { sections: ['$owners', '$quick-reference'] },
    });

    expect(titles(node)).toEqual(['Owners', 'Quick Reference']);
  });
});
