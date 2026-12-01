import { describe, it, expect, vi } from 'vitest';
import { buildProposalNode } from '../proposal';
import type { Proposal } from '@utils/collections/proposals';

vi.mock('@utils/feature', () => ({
  isChangelogEnabled: () => false,
}));

vi.mock('@utils/url-builder', () => ({
  buildUrl: (path: string) => path,
}));

const createMockProposal = (overrides: Partial<Proposal['data']> = {}): Proposal =>
  ({
    id: 'split-orders-0.1.0',
    collection: 'proposals',
    filePath: 'proposals/split-orders/index.mdx',
    data: {
      id: 'split-orders',
      name: 'Split orders across warehouses',
      version: '0.1.0',
      status: 'in-review',
      ...overrides,
    },
  }) as Proposal;

const createMockResource = (collection: string, id: string, version: string) =>
  ({
    id: `${id}-${version}`,
    collection,
    data: { id, version, name: id },
  }) as any;

const createMockAdr = (id: string, version: string) =>
  ({
    id: `${id}-${version}`,
    collection: 'adrs',
    data: { id, version, name: id, status: 'accepted', date: new Date('2026-01-01') },
  }) as any;

const emptyContext = {
  agents: [],
  services: [],
  domains: [],
  systems: [],
  events: [],
  commands: [],
  queries: [],
  flows: [],
  channels: [],
  containers: [],
  entities: [],
  dataProducts: [],
  diagrams: [],
  adrs: [],
  proposals: [],
  users: [],
  teams: [],
  resourceDocs: [],
  resourceDocCategories: [],
} as any;

const findSection = (node: ReturnType<typeof buildProposalNode>, title: string) =>
  (node.pages as any[])?.find((page: any) => page.title === title);

describe('buildProposalNode', () => {
  it('a proposal is shown in the sidebar with a Proposal badge and its summary', () => {
    const proposal = createMockProposal({ summary: 'Fulfil one order from more than one warehouse' });

    const result = buildProposalNode(proposal, [], [], emptyContext);

    expect(result).toMatchObject({
      type: 'item',
      title: 'Split orders across warehouses',
      badge: 'Proposal',
      summary: 'Fulfil one order from more than one warehouse',
      icon: 'Lightbulb',
    });
  });

  it('the Quick Reference section links to the overview page of the proposal', () => {
    const result = buildProposalNode(createMockProposal(), [], [], emptyContext);

    expect(findSection(result, 'Quick Reference').pages).toEqual([
      { type: 'item', title: 'Overview', href: '/docs/proposals/split-orders/0.1.0' },
    ]);
  });

  describe('impacts', () => {
    it('lists every resource in the catalog that the proposal says it could impact', () => {
      const proposal = createMockProposal({
        impacts: [
          { type: 'service', id: 'OrderService', version: 'latest' },
          { type: 'event', id: 'OrderFulfilmentStarted', version: 'latest' },
          { type: 'domain', id: 'Ordering', version: '1.0.0' },
        ],
      });
      const context = {
        ...emptyContext,
        services: [createMockResource('services', 'OrderService', '2.0.0')],
        events: [createMockResource('events', 'OrderFulfilmentStarted', '1.1.0')],
        domains: [createMockResource('domains', 'Ordering', '1.0.0')],
      };

      const result = buildProposalNode(proposal, [], [], context);

      expect(findSection(result, 'Impacts')).toEqual({
        type: 'group',
        title: 'Impacts',
        icon: 'Target',
        pages: ['service:OrderService:2.0.0', 'event:OrderFulfilmentStarted:1.1.0', 'domain:Ordering:1.0.0'],
      });
    });

    it('leaves out resources that are not in the catalog, and the section when none of them are', () => {
      const proposal = createMockProposal({
        impacts: [{ type: 'service', id: 'ServiceThatDoesNotExistYet', version: 'latest' }],
      });

      const result = buildProposalNode(proposal, [], [], emptyContext);

      expect(findSection(result, 'Impacts')).toBeUndefined();
    });

    it('does not render the Impacts section when the proposal hides it in its details panel', () => {
      const proposal = createMockProposal({
        impacts: [{ type: 'service', id: 'OrderService', version: 'latest' }],
        detailsPanel: { impacts: { visible: false } },
      });
      const context = { ...emptyContext, services: [createMockResource('services', 'OrderService', '1.0.0')] };

      const result = buildProposalNode(proposal, [], [], context);

      expect(findSection(result, 'Impacts')).toBeUndefined();
    });
  });

  describe('decision records', () => {
    it('lists the decision records the proposal links to', () => {
      const proposal = createMockProposal({
        decisions: [
          { id: 'adr-001-use-outbox', version: 'latest' },
          { id: 'adr-002-use-worker', version: 'latest' },
        ],
      });
      const context = {
        ...emptyContext,
        adrs: [createMockAdr('adr-001-use-outbox', '1.0.0'), createMockAdr('adr-002-use-worker', '1.0.0')],
      };

      const result = buildProposalNode(proposal, [], [], context);

      expect(findSection(result, 'Decision records')).toEqual({
        type: 'group',
        title: 'Decision records',
        icon: 'ClipboardList',
        pages: ['adr:adr-001-use-outbox:1.0.0', 'adr:adr-002-use-worker:1.0.0'],
      });
    });

    it('does not render a Decision records section when none of the linked decision records exist', () => {
      const proposal = createMockProposal({ decisions: [{ id: 'adr-missing', version: 'latest' }] });

      const result = buildProposalNode(proposal, [], [], emptyContext);

      expect(findSection(result, 'Decision records')).toBeUndefined();
    });
  });

  describe('diagrams', () => {
    it('lists the diagrams the proposal links to, at their latest version', () => {
      const proposal = createMockProposal({ diagrams: [{ id: 'target-architecture', version: 'latest' }] });
      const context = {
        ...emptyContext,
        diagrams: [
          {
            id: 'target-architecture-0.2.0',
            collection: 'diagrams',
            data: { id: 'target-architecture', name: 'Target architecture', version: '0.2.0' },
          },
        ],
      };

      const result = buildProposalNode(proposal, [], [], context);

      expect(findSection(result, 'Diagrams')).toEqual({
        type: 'group',
        title: 'Diagrams',
        icon: 'FileImage',
        pages: [{ type: 'item', title: 'Target architecture', href: '/diagrams/target-architecture/0.2.0' }],
      });
    });

    it('does not render the Diagrams section when the proposal hides it in its details panel', () => {
      const proposal = createMockProposal({
        diagrams: [{ id: 'target-architecture', version: 'latest' }],
        detailsPanel: { diagrams: { visible: false } },
      });

      const result = buildProposalNode(proposal, [], [], emptyContext);

      expect(findSection(result, 'Diagrams')).toBeUndefined();
    });

    it('does not render a Diagrams section when the proposal has no diagrams', () => {
      const result = buildProposalNode(createMockProposal(), [], [], emptyContext);

      expect(findSection(result, 'Diagrams')).toBeUndefined();
    });
  });

  describe('supersedes and superseded by', () => {
    const hourly = createMockProposal({ id: 'hourly-reindex', name: 'Hourly re-index', version: '1.0.0' });
    const realTime = createMockProposal({
      id: 'real-time-indexing',
      name: 'Real-time indexing',
      version: '1.0.0',
      supersedes: [{ id: 'hourly-reindex', version: 'latest' }],
    });
    const context = { ...emptyContext, proposals: [hourly, realTime] };

    it('lists the proposals the proposal supersedes', () => {
      const result = buildProposalNode(realTime, [], [], context);

      expect(findSection(result, 'Supersedes')).toEqual({
        type: 'group',
        title: 'Supersedes',
        icon: 'History',
        pages: ['proposal:hourly-reindex:1.0.0'],
      });
    });

    it('lists the proposals that supersede the proposal, even when it does not say so itself', () => {
      const result = buildProposalNode(hourly, [], [], context);

      expect(findSection(result, 'Superseded by')).toEqual({
        type: 'group',
        title: 'Superseded by',
        icon: 'History',
        pages: ['proposal:real-time-indexing:1.0.0'],
      });
    });

    it('does not render the history sections when the proposal hides its relationships in its details panel', () => {
      const hidden = { ...realTime, data: { ...realTime.data, detailsPanel: { relationships: { visible: false } } } } as Proposal;

      const result = buildProposalNode(hidden, [], [], { ...context, proposals: [hourly, hidden] });

      expect(findSection(result, 'Supersedes')).toBeUndefined();
    });
  });

  it('the Authors section links to each author of the proposal', () => {
    const authors = [{ collection: 'users', data: { id: 'dboyne', name: 'David Boyne' } }];

    const result = buildProposalNode(createMockProposal(), [], authors, emptyContext);

    expect(findSection(result, 'Authors').pages).toEqual([{ type: 'item', title: 'David Boyne', href: '/docs/users/dboyne' }]);
  });

  it('does not render the Authors or Decision records sections when the proposal hides them in its details panel', () => {
    const proposal = createMockProposal({
      decisions: [{ id: 'adr-001-use-outbox', version: 'latest' }],
      detailsPanel: { authors: { visible: false }, decisions: { visible: false } },
    });
    const context = { ...emptyContext, adrs: [createMockAdr('adr-001-use-outbox', '1.0.0')] };
    const authors = [{ collection: 'users', data: { id: 'dboyne', name: 'David Boyne' } }];

    const result = buildProposalNode(proposal, [], authors, context);

    expect(findSection(result, 'Authors')).toBeUndefined();
    expect(findSection(result, 'Decision records')).toBeUndefined();
  });

  it('the Owners section links to each owner of the proposal', () => {
    const owners = [{ collection: 'teams', data: { id: 'ordering-platform', name: 'Ordering Platform' } }];

    const result = buildProposalNode(createMockProposal(), owners, [], emptyContext);

    expect(findSection(result, 'Owners').pages).toEqual([
      { type: 'item', title: 'Ordering Platform', href: '/docs/teams/ordering-platform' },
    ]);
  });

  it('lists the repository and attachments of the proposal', () => {
    const proposal = createMockProposal({
      repository: { url: 'https://github.com/acme/split-orders', language: 'TypeScript' },
      attachments: [{ url: 'https://miro.com/board/split-orders', title: 'Whiteboard' }],
    });

    const result = buildProposalNode(proposal, [], [], emptyContext);

    expect(findSection(result, 'Code').pages).toEqual([
      { type: 'item', title: 'https://github.com/acme/split-orders', href: 'https://github.com/acme/split-orders' },
    ]);
    expect(findSection(result, 'Attachments').pages).toEqual([
      { type: 'item', title: 'Whiteboard', href: 'https://miro.com/board/split-orders' },
    ]);
  });

  it('a sidebar.json renders only the sections it references, in its order', () => {
    const proposal = createMockProposal({ impacts: [{ type: 'service', id: 'OrderService', version: 'latest' }] });
    const context = { ...emptyContext, services: [createMockResource('services', 'OrderService', '1.0.0')] };

    const result = buildProposalNode(proposal, [], [], context, {
      sidebar: { sections: ['$impacts', '$quick-reference'] },
    });

    expect((result.pages as any[]).map((page: any) => page.title)).toEqual(['Impacts', 'Quick Reference']);
  });
});
