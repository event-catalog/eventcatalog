import { expect, describe, it, vi } from 'vitest';
import {
  buildDomainGraph,
  buildDomainTree,
  collapseSystems,
  collectOwners,
  getNodesAndEdges,
  markCrossDomain,
  placeMessagesWithOwners,
} from '@utils/node-graphs/domain-levels-node-graph';
import { getDomains } from '@utils/collections/domains';
import { hideMessageNodes } from '@eventcatalog/visualiser/layout';

const entry = (collection: string, id: string, data: Record<string, any> = {}) => ({
  id: `${collection}/${id}`,
  collection,
  data: { id, name: id, version: '1.0.0', ...data },
});

// Orders domain: the Checkout system (with a service) and an empty Returns system.
// Shipping domain: the Delivery system, whose service consumes an Orders message.
const checkoutService = entry('services', 'CheckoutService');
const deliveryService = entry('services', 'DeliveryService');
const checkout = entry('systems', 'Checkout', { services: [checkoutService] });
const returns = entry('systems', 'Returns', { services: [] });
const delivery = entry('systems', 'Delivery', { services: [deliveryService] });
// Reviews domain: a service that isn't in a system, writing to its database
const reviewService = entry('services', 'ReviewService', { writesTo: [entry('containers', 'ReviewDatabase')] });
// Customer domain: no systems of its own, and a Loyalty subdomain with a system
const loyaltyService = entry('services', 'LoyaltyService');
const loyaltySystem = entry('systems', 'LoyaltySystem', { services: [loyaltyService] });
const loyalty = entry('domains', 'Loyalty', { systems: [loyaltySystem], services: [] });
// A subdomain without systems (its service's diagram is the Review service's mock below)
const notifications = entry('domains', 'Notifications', { systems: [], services: [entry('services', 'NotificationService')] });
// Shipping's Tracking subdomain, with a service outside a system
const trackingService = entry('services', 'TrackingService');
const tracking = entry('domains', 'Tracking', { systems: [], services: [trackingService] });
// Promo sends PromoStarted itself. The Pinned domain has an older version of the
// Legacy service, which receives it (the latest version doesn't)
const promoStarted = entry('events', 'PromoStarted');
const legacyPinned = entry('services', 'Legacy', { version: '0.9.0', receives: [promoStarted] });
const legacyLatest = entry('services', 'Legacy', { version: '1.0.0', receives: [] });
const domains = [
  entry('domains', 'Orders', { systems: [checkout, returns], services: [] }),
  entry('domains', 'Shipping', { systems: [delivery], services: [], domains: [tracking] }),
  tracking,
  entry('domains', 'Reviews', { systems: [], services: [reviewService] }),
  entry('domains', 'Customer', { systems: [], services: [], domains: [loyalty, notifications] }),
  loyalty,
  notifications,
  // Lists the Checkout service (in the Orders domain's Checkout system) itself
  entry('domains', 'Shared', { systems: [], services: [checkoutService] }),
  // An older version of the Orders domain, before it had any systems
  entry('domains', 'Orders', { version: '0.0.1', systems: [], services: [] }),
  entry('domains', 'Promo', { systems: [], services: [], sends: [promoStarted] }),
  entry('domains', 'Pinned', { systems: [], services: [legacyPinned] }),
];

vi.mock('@utils/collections/domains', () => ({
  getDomains: vi.fn(() => Promise.resolve(domains)),
}));

vi.mock('@utils/collections/services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/collections/services')>()),
  getServices: vi.fn(({ getAllVersions }: { getAllVersions: boolean }) =>
    Promise.resolve(getAllVersions ? [legacyPinned, legacyLatest] : [legacyLatest])
  ),
}));

// Checkout's resource diagram: its service publishes OrderPlaced, which the
// Delivery service (in another domain) consumes
vi.mock('@utils/node-graphs/systems-node-graph', () => ({
  getNodesAndEdges: ({ id }: { id: string }) => {
    // The Loyalty system's service publishes PointsEarned, consumed by Checkout (Orders)
    if (id === 'LoyaltySystem') {
      const parentId = 'system-group-LoyaltySystem-1.0.0';
      return Promise.resolve({
        nodes: [
          { id: parentId, type: 'system-group', position: { x: 0, y: 0 }, data: { isFocused: true } },
          { id: 'LoyaltyService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
          {
            id: 'PointsEarned-1.0.0',
            type: 'events',
            parentId,
            position: { x: 0, y: 0 },
            data: { message: { name: 'Points Earned' } },
          },
          { id: 'CheckoutService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
          { id: 'TrackingService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
          { id: 'DeliveryService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
          // Sent by Checkout (Orders) through a channel to the Loyalty service
          { id: 'CouponIssued-1.0.0', type: 'events', parentId, position: { x: 0, y: 0 }, data: {} },
          { id: 'coupons-1.0.0', type: 'channels', parentId, position: { x: 0, y: 0 }, data: {} },
        ],
        edges: [
          { id: 'earns', source: 'LoyaltyService-1.0.0', target: 'PointsEarned-1.0.0' },
          { id: 'uses-points', source: 'PointsEarned-1.0.0', target: 'CheckoutService-1.0.0' },
          { id: 'tracks-points', source: 'PointsEarned-1.0.0', target: 'TrackingService-1.0.0' },
          { id: 'delivers-points', source: 'PointsEarned-1.0.0', target: 'DeliveryService-1.0.0' },
          { id: 'issues', source: 'CheckoutService-1.0.0', target: 'CouponIssued-1.0.0' },
          { id: 'coupon-topic', source: 'CouponIssued-1.0.0', target: 'coupons-1.0.0' },
          { id: 'redeems', source: 'coupons-1.0.0', target: 'LoyaltyService-1.0.0' },
        ],
      });
    }
    if (id !== 'Checkout') return Promise.resolve({ nodes: [], edges: [] });
    const parentId = 'system-group-Checkout-1.0.0';
    return Promise.resolve({
      nodes: [
        { id: parentId, type: 'system-group', position: { x: 0, y: 0 }, data: { isFocused: true } },
        { id: 'CheckoutService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
        {
          id: 'OrderPlaced-1.0.0',
          type: 'events',
          parentId,
          position: { x: 0, y: 0 },
          data: { message: { name: 'Order Placed' } },
        },
        { id: 'DeliveryService-1.0.0', type: 'services', parentId, position: { x: 0, y: 0 }, data: {} },
        // Published by Delivery (Shipping domain), consumed by Checkout
        {
          id: 'OrderShipped-1.0.0',
          type: 'events',
          parentId,
          position: { x: 0, y: 0 },
          data: { message: { name: 'Order Shipped' } },
        },
      ],
      edges: [
        { id: 'publishes', source: 'CheckoutService-1.0.0', target: 'OrderPlaced-1.0.0' },
        { id: 'consumes', source: 'OrderPlaced-1.0.0', target: 'DeliveryService-1.0.0' },
        { id: 'shipped', source: 'DeliveryService-1.0.0', target: 'OrderShipped-1.0.0' },
        { id: 'receives-shipped', source: 'OrderShipped-1.0.0', target: 'CheckoutService-1.0.0' },
      ],
    });
  },
}));

// The Review service's diagram: it publishes ReviewPosted (consumed by the
// Delivery service, in another domain) and writes to its database. The
// Notification service's: it receives ReviewPosted from the Review service
vi.mock('@utils/node-graphs/services-node-graph', () => ({
  getNodesAndEdges: ({ id }: { id: string }) =>
    Promise.resolve(
      id === 'NotificationService'
        ? {
            nodes: [
              { id: 'ReviewService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              {
                id: 'ReviewPosted-1.0.0',
                type: 'events',
                position: { x: 0, y: 0 },
                data: { message: { name: 'Review Posted' } },
              },
              { id: 'NotificationService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            ],
            edges: [
              { id: 'posts', source: 'ReviewService-1.0.0', target: 'ReviewPosted-1.0.0' },
              { id: 'notifies', source: 'ReviewPosted-1.0.0', target: 'NotificationService-1.0.0' },
            ],
          }
        : {
            nodes: [
              { id: 'ReviewService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              {
                id: 'ReviewPosted-1.0.0',
                type: 'events',
                position: { x: 0, y: 0 },
                data: { message: { name: 'Review Posted' } },
              },
              { id: 'DeliveryService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              { id: 'ReviewDatabase-1.0.0', type: 'data', position: { x: 0, y: 0 }, data: {} },
            ],
            edges: [
              { id: 'posts', source: 'ReviewService-1.0.0', target: 'ReviewPosted-1.0.0' },
              { id: 'consumes', source: 'ReviewPosted-1.0.0', target: 'DeliveryService-1.0.0' },
              { id: 'writes', source: 'ReviewService-1.0.0', target: 'ReviewDatabase-1.0.0' },
            ],
          }
    ),
}));

// The Orders domain's context diagram: Checkout relates to the Carrier system
// (outside the domain), and a Shopper actor uses Checkout
vi.mock('@utils/node-graphs/system-context-node-graph', () => ({
  getNodesAndEdgesForDomainSystems: () =>
    Promise.resolve({
      nodes: [
        { id: 'Checkout-1.0.0', type: 'systems', position: { x: 0, y: 0 }, data: { system: { name: 'Checkout' } } },
        { id: 'Returns-1.0.0', type: 'systems', position: { x: 0, y: 0 }, data: { system: { name: 'Returns' } } },
        { id: 'Carrier-1.0.0', type: 'systems', position: { x: 0, y: 0 }, data: { system: { name: 'Carrier' } } },
        { id: 'actor-shopper', type: 'context-actor', position: { x: 0, y: 0 }, data: {} },
      ],
      edges: [
        { id: 'Checkout-Carrier', source: 'Checkout-1.0.0', target: 'Carrier-1.0.0', label: 'ships with' },
        { id: 'shopper-Checkout', source: 'actor-shopper', target: 'Checkout-1.0.0', label: 'buys with' },
      ],
    }),
}));

describe('Domain Levels NodeGraph', () => {
  it('nests the systems in the domain, showing services in other domains as that domain', async () => {
    const { nodes, edges } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    expect(byId.get('domain-group-Orders-1.0.0')).toMatchObject({ type: 'domain-group', data: { isFocused: true } });
    expect(byId.get('system-group-Checkout-1.0.0')).toMatchObject({
      parentId: 'domain-group-Orders-1.0.0',
      data: { isFocused: false },
    });
    // An empty system still shows
    expect(byId.get('system-group-Returns-1.0.0')).toMatchObject({ parentId: 'domain-group-Orders-1.0.0' });
    // Other domains are a single card, with counts of what's in them
    expect(byId.has('DeliveryService-1.0.0')).toBe(false);
    expect(byId.get('domain-Shipping-1.0.0')).toMatchObject({
      type: 'context-domain',
      // Marked as another domain's, to highlight cross-domain communication
      data: { domain: { name: 'Shipping' }, systemsCount: 1, servicesCount: 1, otherDomain: true },
    });
    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toEqual([
      'CheckoutService-1.0.0->OrderPlaced-1.0.0',
      'OrderPlaced-1.0.0->domain-Shipping-1.0.0',
      'domain-Shipping-1.0.0->OrderShipped-1.0.0',
      'OrderShipped-1.0.0->CheckoutService-1.0.0',
      // The context, connected to the expanded system
      'system-group-Checkout-1.0.0->Carrier-1.0.0',
      'actor-shopper->system-group-Checkout-1.0.0',
    ]);
  });

  it('places messages sent only by other domains outside the domain', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    expect(byId.get('OrderShipped-1.0.0')).toMatchObject({ parentId: undefined, data: { otherDomain: true } });
    // Messages this domain sends stay in the system sending them
    expect(byId.get('OrderPlaced-1.0.0')?.parentId).toBe('system-group-Checkout-1.0.0');
  });

  it("finds the version of a service another domain has for the domain's own messages, not only the latest", async () => {
    const { edges } = await getNodesAndEdges({ id: 'Promo', version: '1.0.0' });

    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toContain('PromoStarted-1.0.0->domain-Pinned-1.0.0');
  });

  it('lays out each node in its own place', async () => {
    const { nodes, overview } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });

    [nodes, overview!.nodes].forEach((graphNodes) => {
      const places = graphNodes.map((node: any) => `${node.parentId}:${node.position.x},${node.position.y}`);
      expect(new Set(places).size).toBe(places.length);
    });
  });

  describe('layout', () => {
    // Whether a point lies on one of the route's (horizontal or vertical) segments
    const isOnRoute = (point: { x: number; y: number }, points: { x: number; y: number }[]) =>
      points.slice(1).some((to, index) => {
        const from = points[index];
        const between = (value: number, a: number, b: number) => value >= Math.min(a, b) - 1 && value <= Math.max(a, b) + 1;
        return (
          (Math.abs(from.y - to.y) < 1 && Math.abs(point.y - from.y) < 2 && between(point.x, from.x, to.x)) ||
          (Math.abs(from.x - to.x) < 1 && Math.abs(point.x - from.x) < 2 && between(point.y, from.y, to.y))
        );
      });

    it('routes every edge, with labels placed on their edge', async () => {
      const { edges, overview } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });

      [...edges, ...overview!.edges].forEach((edge: any) => {
        expect(edge.data.route.points.length).toBeGreaterThanOrEqual(2);
        if (edge.label) expect(isOnRoute(edge.data.route.label, edge.data.route.points)).toBe(true);
      });
    });

    it('lays out level 2 too, without messages or channels', async () => {
      const { hiddenMessages } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });

      expect(hiddenMessages.nodes.some((node: any) => ['events', 'commands', 'queries', 'channels'].includes(node.type))).toBe(
        false
      );
      expect(hiddenMessages.edges.find((edge: any) => edge.source === 'CheckoutService-1.0.0')).toMatchObject({
        target: 'domain-Shipping-1.0.0',
        label: 'publishes\nOrder Placed',
      });
    });

    it('keeps nodes in the same group apart', async () => {
      const { nodes } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });
      const places = nodes.map((node: any) => `${node.parentId}:${node.position.x},${node.position.y}`);

      expect(new Set(places).size).toBe(places.length);
    });
  });

  it('puts parents before their children', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });
    const index = new Map(nodes.map((node: any, i: number) => [node.id, i]));

    nodes.forEach((node: any) => {
      if (node.parentId) expect(index.get(node.parentId)).toBeLessThan(index.get(node.id)!);
    });
  });

  it('collapses each system into a node for level 1, labelling edges with their messages', async () => {
    const { overview } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });

    expect(overview!.nodes.map((node: any) => node.id).sort()).toEqual([
      'Carrier-1.0.0',
      'Checkout-1.0.0',
      'Returns-1.0.0',
      'actor-shopper',
      'domain-Shipping-1.0.0',
      'domain-group-Orders-1.0.0',
    ]);
    expect(overview!.nodes.find((node: any) => node.id === 'Checkout-1.0.0')).toMatchObject({
      type: 'systems',
      parentId: 'domain-group-Orders-1.0.0',
    });
    expect(overview!.edges.map((edge: any) => [edge.source, edge.target, edge.label])).toEqual([
      ['Checkout-1.0.0', 'domain-Shipping-1.0.0', 'publishes\nOrder Placed'],
      ['domain-Shipping-1.0.0', 'Checkout-1.0.0', 'publishes\nOrder Shipped'],
      ['Checkout-1.0.0', 'Carrier-1.0.0', 'ships with'],
      ['actor-shopper', 'Checkout-1.0.0', 'buys with'],
    ]);
  });

  it('shows what services outside a system connect to, in the domain', async () => {
    const { nodes, edges, overview, hiddenMessages } = await getNodesAndEdges({ id: 'Reviews', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    ['ReviewService-1.0.0', 'ReviewPosted-1.0.0', 'ReviewDatabase-1.0.0'].forEach((id) =>
      expect(byId.get(id)?.parentId).toBe('domain-group-Reviews-1.0.0')
    );
    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toEqual(
      expect.arrayContaining([
        'ReviewService-1.0.0->ReviewPosted-1.0.0',
        'ReviewPosted-1.0.0->domain-Shipping-1.0.0',
        'ReviewService-1.0.0->ReviewDatabase-1.0.0',
      ])
    );
    // No systems, so no level 1. Level 2 connects the service to the other domain
    expect(overview).toBeUndefined();
    expect(hiddenMessages.edges.find((edge: any) => edge.target === 'domain-Shipping-1.0.0')).toMatchObject({
      source: 'ReviewService-1.0.0',
      label: 'publishes\nReview Posted',
    });
  });

  it('shows subdomains as domains inside the domain, with their systems', async () => {
    const { nodes, edges, overview } = await getNodesAndEdges({ id: 'Customer', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    expect(byId.get('domain-group-Loyalty-1.0.0')).toMatchObject({
      type: 'domain-group',
      parentId: 'domain-group-Customer-1.0.0',
      data: { subdomain: true, isFocused: false },
    });
    expect(byId.get('system-group-LoyaltySystem-1.0.0')?.parentId).toBe('domain-group-Loyalty-1.0.0');
    expect(byId.get('LoyaltyService-1.0.0')?.parentId).toBe('system-group-LoyaltySystem-1.0.0');
    // Services in other domains are still shown as that domain
    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toContain('PointsEarned-1.0.0->domain-Orders-1.0.0');

    // Level 1: the subdomain with its system collapsed, talking to the other domain
    expect(overview!.nodes.find((node: any) => node.id === 'domain-group-Loyalty-1.0.0')?.parentId).toBe(
      'domain-group-Customer-1.0.0'
    );
    expect(overview!.nodes.find((node: any) => node.id === 'LoyaltySystem-1.0.0')?.parentId).toBe('domain-group-Loyalty-1.0.0');
    expect(overview!.edges.find((edge: any) => edge.target === 'domain-Orders-1.0.0')).toMatchObject({
      source: 'LoyaltySystem-1.0.0',
      label: 'publishes\nPoints Earned',
    });
  });

  it('shows a subdomain without systems as a card at level 1, with no services', async () => {
    const { nodes, overview } = await getNodesAndEdges({ id: 'Customer', version: '1.0.0' });

    // Level 3 shows the subdomain's service inside it
    expect(nodes.find((node: any) => node.id === 'NotificationService-1.0.0')?.parentId).toBe('domain-group-Notifications-1.0.0');
    expect(overview!.nodes.find((node: any) => node.id === 'domain-Notifications-1.0.0')).toMatchObject({
      type: 'context-domain',
      parentId: 'domain-group-Customer-1.0.0',
      data: { subdomain: true },
    });
    expect(overview!.nodes.some((node: any) => ['services', 'data', 'events'].includes(node.type))).toBe(false);
    // Other domains talk to the subdomain
    expect(overview!.edges.some((edge: any) => edge.target === 'domain-Notifications-1.0.0')).toBe(true);
  });

  it("shows another domain's subdomain inside a box for that domain", async () => {
    const { nodes, edges, overview } = await getNodesAndEdges({ id: 'Customer', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    // Shipping is a box (not a card as well), with its Tracking subdomain in it
    expect(byId.get('domain-group-Shipping-1.0.0')).toMatchObject({ type: 'domain-group', data: { isFocused: false } });
    expect(byId.has('domain-Shipping-1.0.0')).toBe(false);
    expect(byId.get('domain-Tracking-1.0.0')).toMatchObject({
      type: 'context-domain',
      parentId: 'domain-group-Shipping-1.0.0',
      data: { subdomain: true },
    });
    const connections = edges.map((edge: any) => `${edge.source}->${edge.target}`);
    expect(connections).toContain('PointsEarned-1.0.0->domain-Tracking-1.0.0');
    // Shipping's own services connect to its box
    expect(connections).toContain('PointsEarned-1.0.0->domain-group-Shipping-1.0.0');

    expect(overview!.nodes.find((node: any) => node.id === 'domain-Tracking-1.0.0')?.parentId).toBe(
      'domain-group-Shipping-1.0.0'
    );
    expect(overview!.edges.some((edge: any) => edge.target === 'domain-Tracking-1.0.0')).toBe(true);
  });

  it('places channels only other domains send through outside the domain', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Customer', version: '1.0.0' });
    const byId = new Map(nodes.map((node: any) => [node.id, node]));

    expect(byId.get('CouponIssued-1.0.0')?.parentId).toBeUndefined();
    expect(byId.get('coupons-1.0.0')?.parentId).toBeUndefined();
    // This domain's own messages stay in the system sending them
    expect(byId.get('PointsEarned-1.0.0')?.parentId).toBe('system-group-LoyaltySystem-1.0.0');
  });

  it('shows the version of the domain asked for, not the latest', async () => {
    const { nodes, overview } = await getNodesAndEdges({ id: 'Orders', version: '0.0.1' });

    expect(nodes.map((node: any) => node.id)).toContain('domain-group-Orders-0.0.1');
    expect(nodes.some((node: any) => node.id === 'domain-group-Orders-1.0.0')).toBe(false);
    // It had no systems then, so no level 1
    expect(overview).toBeUndefined();
    // Older versions are only there when asking for every version
    expect(getDomains).toHaveBeenCalledWith(expect.objectContaining({ getAllVersions: true }));
  });

  it('shows a service the domain lists itself, even when a system in another domain has it', async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Shared', version: '1.0.0' });

    expect(nodes.find((node: any) => node.id === 'CheckoutService-1.0.0')?.parentId).toBe('domain-group-Shared-1.0.0');
  });

  it("labels the domain viewed as a subdomain when it's a subdomain of another", async () => {
    const { nodes } = await getNodesAndEdges({ id: 'Loyalty', version: '1.0.0' });

    expect(nodes.find((node: any) => node.id === 'domain-group-Loyalty-1.0.0')).toMatchObject({
      data: { subdomain: true, isFocused: true },
    });
  });

  it('marks the level 1 edges to and from other domains, to highlight them', async () => {
    const { overview } = await getNodesAndEdges({ id: 'Orders', version: '1.0.0' });
    const crossDomain = overview!.edges.filter((edge: any) => edge.data?.crossDomain);

    expect(crossDomain.map((edge: any) => `${edge.source}->${edge.target}`)).toEqual([
      'Checkout-1.0.0->domain-Shipping-1.0.0',
      'domain-Shipping-1.0.0->Checkout-1.0.0',
    ]);
  });
});

describe('markCrossDomain', () => {
  const node = (id: string, type: string, parentId?: string) => ({ id, type, parentId, data: {} });
  const edge = (source: string, target: string) => ({ id: `${source}-${target}`, source, target });
  const { nodes, edges } = markCrossDomain(
    {
      nodes: [
        node('group', 'system-group'),
        node('Service', 'services', 'group'),
        node('Sent', 'events', 'group'),
        node('topic', 'channels', 'group'),
        node('Received', 'events', 'group'),
        node('Internal', 'events', 'group'),
        node('Other', 'services', 'group'),
        node('domain-Shipping', 'context-domain'),
      ],
      edges: [
        edge('Service', 'Sent'),
        edge('Sent', 'topic'),
        edge('topic', 'domain-Shipping'),
        edge('domain-Shipping', 'Received'),
        edge('Received', 'Service'),
        edge('Service', 'Internal'),
        edge('Internal', 'Other'),
      ],
    },
    new Set(['domain-Shipping'])
  );
  const byId = new Map(nodes.map((n: any) => [n.id, n]));

  it("marks this domain's messages and channels reaching other domains", () => {
    expect(byId.get('Sent')).toMatchObject({ parentId: 'group', data: { crossDomain: true } });
    expect(byId.get('topic')).toMatchObject({ parentId: 'group', data: { crossDomain: true } });
    expect(byId.get('Internal')!.data).toEqual({});
  });

  it('places messages only other domains send outside the domain', () => {
    expect(byId.get('Received')).toMatchObject({ parentId: undefined, data: { otherDomain: true, crossDomain: true } });
  });

  it('marks the edges on cross-domain paths', () => {
    expect(edges.filter((e: any) => e.data?.crossDomain).map((e: any) => e.id)).toEqual([
      'Service-Sent',
      'Sent-topic',
      'topic-domain-Shipping',
      'domain-Shipping-Received',
      'Received-Service',
    ]);
  });
});

describe('placeMessagesWithOwners', () => {
  it('moves a message from the system consuming it to the system publishing it', () => {
    const nodes = new Map<string, any>([
      ['consumer-group', { id: 'consumer-group', type: 'system-group' }],
      ['publisher-group', { id: 'publisher-group', type: 'system-group' }],
      ['Publisher', { id: 'Publisher', type: 'services', parentId: 'publisher-group' }],
      ['Consumer', { id: 'Consumer', type: 'services', parentId: 'consumer-group' }],
      ['Message', { id: 'Message', type: 'events', parentId: 'consumer-group' }],
    ]);

    placeMessagesWithOwners(nodes, [
      { id: 'publishes', source: 'Publisher', target: 'Message' },
      { id: 'consumes', source: 'Message', target: 'Consumer' },
    ]);

    expect(nodes.get('Message').parentId).toBe('publisher-group');
  });
  it('moves a channel to where the messages sent through it are', () => {
    const nodes = new Map<string, any>([
      ['consumer-group', { id: 'consumer-group', type: 'system-group' }],
      ['publisher-group', { id: 'publisher-group', type: 'system-group' }],
      ['Publisher', { id: 'Publisher', type: 'services', parentId: 'publisher-group' }],
      ['Consumer', { id: 'Consumer', type: 'services', parentId: 'consumer-group' }],
      ['Message', { id: 'Message', type: 'events', parentId: 'consumer-group' }],
      ['Topic', { id: 'Topic', type: 'channels', parentId: 'consumer-group' }],
    ]);

    placeMessagesWithOwners(nodes, [
      { id: 'publishes', source: 'Publisher', target: 'Message' },
      { id: 'through', source: 'Message', target: 'Topic' },
      { id: 'consumes', source: 'Topic', target: 'Consumer' },
    ]);

    expect(nodes.get('Topic').parentId).toBe('publisher-group');
  });
  it('moves a command, and the channel it is sent through, to the system receiving it', () => {
    const nodes = new Map<string, any>([
      ['sender-group', { id: 'sender-group', type: 'system-group' }],
      ['receiver-group', { id: 'receiver-group', type: 'system-group' }],
      ['Sender', { id: 'Sender', type: 'services', parentId: 'sender-group' }],
      ['Receiver', { id: 'Receiver', type: 'services', parentId: 'receiver-group' }],
      ['DoWork', { id: 'DoWork', type: 'commands', parentId: 'sender-group' }],
      ['GetWork', { id: 'GetWork', type: 'queries', parentId: 'sender-group' }],
      ['Queue', { id: 'Queue', type: 'channels', parentId: 'sender-group' }],
    ]);

    placeMessagesWithOwners(nodes, [
      { id: 'sends', source: 'Sender', target: 'DoWork' },
      { id: 'through', source: 'DoWork', target: 'Queue' },
      { id: 'accepts', source: 'Queue', target: 'Receiver' },
      { id: 'asks', source: 'Sender', target: 'GetWork' },
      { id: 'answers', source: 'GetWork', target: 'Receiver' },
    ]);

    expect(nodes.get('DoWork').parentId).toBe('receiver-group');
    expect(nodes.get('Queue').parentId).toBe('receiver-group');
    expect(nodes.get('GetWork').parentId).toBe('receiver-group');
  });
});

// Ordering's Checkout service sends ReserveInventory through Fulfilment's queue to Fulfilment's Inventory service
describe('commands between domains', () => {
  const node = (id: string, type: string, parentId?: string) => ({ id, type, parentId, data: {} });
  const edge = (source: string, target: string) => ({ id: `${source}-${target}`, source, target });
  // A domain's diagram, from what its system's graph drew: the other side shown as its domain
  const draw = (nodes: any[], edges: any[], otherDomainId: string) => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    placeMessagesWithOwners(byId, edges);
    return new Map(markCrossDomain({ nodes: [...byId.values()], edges }, new Set([otherDomainId])).nodes.map((n) => [n.id, n]));
  };

  it("draws the command and its channel in the receiving domain, on the receiving domain's diagram", () => {
    const byId = draw(
      [
        node('fulfilment', 'domain-group'),
        node('inventory', 'system-group', 'fulfilment'),
        node('InventoryService', 'services', 'inventory'),
        node('ReserveInventory', 'commands', 'inventory'),
        node('reservations', 'channels', 'inventory'),
        node('domain-Ordering', 'context-domain'),
      ],
      [
        edge('domain-Ordering', 'ReserveInventory'),
        edge('ReserveInventory', 'reservations'),
        edge('reservations', 'InventoryService'),
      ],
      'domain-Ordering'
    );

    expect(byId.get('ReserveInventory')).toMatchObject({ parentId: 'inventory', data: { crossDomain: true } });
    expect(byId.get('ReserveInventory')!.data.otherDomain).toBeUndefined();
    expect(byId.get('reservations')).toMatchObject({ parentId: 'inventory', data: { crossDomain: true } });
  });

  it("draws the command and its channel outside the sending domain, on the sending domain's diagram", () => {
    const byId = draw(
      [
        node('ordering', 'domain-group'),
        node('checkout', 'system-group', 'ordering'),
        node('CheckoutService', 'services', 'checkout'),
        node('ReserveInventory', 'commands', 'checkout'),
        node('reservations', 'channels', 'checkout'),
        node('domain-Fulfilment', 'context-domain'),
      ],
      [
        edge('CheckoutService', 'ReserveInventory'),
        edge('ReserveInventory', 'reservations'),
        edge('reservations', 'domain-Fulfilment'),
      ],
      'domain-Fulfilment'
    );

    expect(byId.get('ReserveInventory')).toMatchObject({ parentId: undefined, data: { otherDomain: true, crossDomain: true } });
    expect(byId.get('reservations')).toMatchObject({ parentId: undefined, data: { otherDomain: true, crossDomain: true } });
  });

  it('draws every channel a command goes through outside the sending domain, when its routes split and join again', () => {
    // ReserveInventory -> gateway -> (east, west) -> reservations -> Fulfilment
    const byId = draw(
      [
        node('ordering', 'domain-group'),
        node('checkout', 'system-group', 'ordering'),
        node('CheckoutService', 'services', 'checkout'),
        node('ReserveInventory', 'commands', 'checkout'),
        ...['gateway', 'east', 'west', 'reservations'].map((id) => node(id, 'channels', 'checkout')),
        node('domain-Fulfilment', 'context-domain'),
      ],
      [
        edge('CheckoutService', 'ReserveInventory'),
        edge('ReserveInventory', 'gateway'),
        edge('gateway', 'east'),
        edge('gateway', 'west'),
        edge('east', 'reservations'),
        edge('west', 'reservations'),
        edge('reservations', 'domain-Fulfilment'),
      ],
      'domain-Fulfilment'
    );

    ['ReserveInventory', 'gateway', 'east', 'west', 'reservations'].forEach((id) =>
      expect(byId.get(id)).toMatchObject({ parentId: undefined, data: { otherDomain: true } })
    );
  });

  it("doesn't count a consumer of another message on the same channel as receiving the command", () => {
    // One bus carries ReserveInventory (to Fulfilment) and OrderPlaced (to Ordering's own Audit service)
    const message = (id: string, type: string) => ({
      ...node(id, type, 'checkout'),
      data: { message: { id, version: '1.0.0' } },
    });
    const byId = draw(
      [
        node('ordering', 'domain-group'),
        node('checkout', 'system-group', 'ordering'),
        node('audit', 'system-group', 'ordering'),
        node('CheckoutService', 'services', 'checkout'),
        {
          ...node('AuditService', 'services', 'audit'),
          data: { service: { id: 'AuditService', receives: [{ id: 'OrderPlaced', version: '1.0.0' }] } },
        },
        message('ReserveInventory', 'commands'),
        message('OrderPlaced', 'events'),
        node('bus', 'channels', 'checkout'),
        node('domain-Fulfilment', 'context-domain'),
      ],
      [
        edge('CheckoutService', 'ReserveInventory'),
        edge('CheckoutService', 'OrderPlaced'),
        edge('ReserveInventory', 'bus'),
        edge('OrderPlaced', 'bus'),
        edge('bus', 'domain-Fulfilment'),
        edge('bus', 'AuditService'),
      ],
      'domain-Fulfilment'
    );

    // Fulfilment's, so outside, rather than with the Audit service
    expect(byId.get('ReserveInventory')).toMatchObject({ parentId: undefined, data: { otherDomain: true } });
    expect(byId.get('OrderPlaced')?.parentId).toBe('checkout');
  });

  it('keeps an event, and its channel, with the domain publishing it', () => {
    const byId = draw(
      [
        node('ordering', 'domain-group'),
        node('checkout', 'system-group', 'ordering'),
        node('CheckoutService', 'services', 'checkout'),
        node('OrderPlaced', 'events', 'checkout'),
        node('orders', 'channels', 'checkout'),
        node('domain-Fulfilment', 'context-domain'),
      ],
      [edge('CheckoutService', 'OrderPlaced'), edge('OrderPlaced', 'orders'), edge('orders', 'domain-Fulfilment')],
      'domain-Fulfilment'
    );

    expect(byId.get('OrderPlaced')).toMatchObject({ parentId: 'checkout', data: { crossDomain: true } });
    expect(byId.get('orders')).toMatchObject({ parentId: 'checkout', data: { crossDomain: true } });
  });
});

describe('domain-level messages', () => {
  // Payments sends PaymentTaken and receives ProcessPayment itself (no service
  // of its own does). Orders' service sends ProcessPayment, Ledger receives
  // PaymentTaken itself, and the Audit service (in no domain) receives it too
  const paymentTaken = entry('events', 'PaymentTaken');
  const processPayment = entry('commands', 'ProcessPayment');
  const orderService = entry('services', 'OrderService', { sends: [processPayment] });
  const auditService = entry('services', 'AuditService', { receives: [paymentTaken] });
  const accountsService = entry('services', 'AccountsService', { receives: [paymentTaken] });
  const payments = entry('domains', 'Payments', { services: [], sends: [paymentTaken], receives: [processPayment] });
  const orders = entry('domains', 'Orders', { services: [orderService] });
  const ledger = entry('domains', 'Ledger', { services: [], receives: [paymentTaken] });
  const accounts = entry('domains', 'Accounts', { services: [accountsService] });
  const allDomains = [payments, orders, ledger, accounts];
  const catalogServices = [orderService, auditService, accountsService];

  const build = (
    domain: any,
    serviceGraphs: { service: any; graph: any }[] = [],
    catalog: { domains?: any[]; catalogServices?: any[] } = {}
  ) => {
    // The domain given (e.g. Payments with a service) in place of the one with its id
    const domains = (catalog.domains ?? allDomains).map((d) => (d.data.id === domain.data.id ? domain : d));
    const tree = buildDomainTree(domain, (id) => domains.find((d) => d.data.id === id));
    const { owners, parentDomainOf } = collectOwners(domains);
    const { nodes, edges, otherDomainIds, domainMessages, receivedBy } = buildDomainGraph({
      tree,
      owners,
      parentDomainOf,
      systems: [],
      systemGraphs: [],
      looseServices: serviceGraphs.map(({ service }) => ({ service, groupId: tree[0].groupId })),
      serviceGraphs: serviceGraphs.map(({ graph }) => graph),
      mode: 'full',
      domains,
      catalogServices: catalog.catalogServices ?? catalogServices,
    });
    return {
      nodes,
      edges: edges.map((edge: any) => `${edge.source}->${edge.target}`),
      otherDomainIds,
      domainMessages,
      receivedBy,
    };
  };

  it('keeps what the services another domain stands for receive, by that domain', () => {
    // The Payment service's diagram has the Accounts service (in Accounts), which receives PaymentTaken
    const graph = {
      nodes: [
        {
          id: 'AccountsService-1.0.0',
          type: 'services',
          position: { x: 0, y: 0 },
          data: { service: { id: 'AccountsService', receives: [{ id: 'PaymentTaken', version: '1.0.0' }] } },
        },
      ],
      edges: [],
    };
    const { receivedBy } = build(payments, [{ service: entry('services', 'PaymentService'), graph }]);

    expect(receivedBy.get('domain-Accounts-1.0.0')).toEqual([{ id: 'PaymentTaken', version: '1.0.0' }]);
  });

  it('connects the messages a domain sends and receives itself to its box, and to the other side outside it', () => {
    const { nodes, edges, otherDomainIds } = build(payments);

    expect(edges).toEqual([
      'domain-group-Payments-1.0.0->PaymentTaken-1.0.0',
      'PaymentTaken-1.0.0->AuditService-1.0.0',
      'PaymentTaken-1.0.0->domain-Accounts-1.0.0',
      'ProcessPayment-1.0.0->domain-group-Payments-1.0.0',
      'domain-Orders-1.0.0->ProcessPayment-1.0.0',
      'PaymentTaken-1.0.0->domain-Ledger-1.0.0',
    ]);
    // Outside the domain, as the domain is drawn sending and receiving them
    expect(nodes.get('PaymentTaken-1.0.0')).toMatchObject({ type: 'events' });
    expect(nodes.get('PaymentTaken-1.0.0').parentId).toBeUndefined();
    // A service in no domain is shown as itself
    expect(nodes.get('AuditService-1.0.0')).toMatchObject({ type: 'services' });
    expect(nodes.get('AuditService-1.0.0').parentId).toBeUndefined();
    expect([...otherDomainIds].sort()).toEqual(['domain-Accounts-1.0.0', 'domain-Ledger-1.0.0', 'domain-Orders-1.0.0']);
  });

  it("leaves a domain-level message as it is when one of the domain's services already sends it", () => {
    const paymentService = entry('services', 'PaymentService');
    const withService = { ...payments, data: { ...payments.data, services: [paymentService], receives: [] } };
    const { edges } = build(withService, [
      {
        service: paymentService,
        graph: {
          nodes: [
            { id: 'PaymentService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            { id: 'PaymentTaken-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: {} },
          ],
          edges: [{ id: 'takes', source: 'PaymentService-1.0.0', target: 'PaymentTaken-1.0.0' }],
        },
      },
    ]);

    expect(edges).not.toContain('domain-group-Payments-1.0.0->PaymentTaken-1.0.0');
    expect(edges).toContain('PaymentService-1.0.0->PaymentTaken-1.0.0');
  });

  it('shows other domains sending a message the domain receives themselves', () => {
    const { edges } = build(ledger);

    expect(edges).toContain('domain-Payments-1.0.0->PaymentTaken-1.0.0');
  });

  it('connects another domain receiving a message itself only through its service, when one of its services receives it', () => {
    // Payments receives ProcessPayment itself, and so does its Payment service, through a queue
    const paymentService = entry('services', 'PaymentService', { receives: [processPayment] });
    const withService = { ...payments, data: { ...payments.data, services: [paymentService] } };
    const { edges } = build(
      orders,
      [
        {
          service: orderService,
          graph: {
            nodes: [
              { id: 'OrderService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              { id: 'ProcessPayment-1.0.0', type: 'commands', position: { x: 0, y: 0 }, data: {} },
              { id: 'payments-queue-1.0.0', type: 'channels', position: { x: 0, y: 0 }, data: {} },
              { id: 'PaymentService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            ],
            edges: [
              { id: 'pays', source: 'OrderService-1.0.0', target: 'ProcessPayment-1.0.0' },
              { id: 'queued', source: 'ProcessPayment-1.0.0', target: 'payments-queue-1.0.0' },
              { id: 'pulls', source: 'payments-queue-1.0.0', target: 'PaymentService-1.0.0' },
            ],
          },
        },
      ],
      { domains: [withService, orders, ledger, accounts], catalogServices: [...catalogServices, paymentService] }
    );

    expect(edges).toContain('payments-queue-1.0.0->domain-Payments-1.0.0');
    expect(edges).not.toContain('ProcessPayment-1.0.0->domain-Payments-1.0.0');
  });

  it("connects another domain receiving a message itself when its service receiving it isn't drawn", () => {
    // The catalog's Payment service receives ProcessPayment, but the Order service's diagram doesn't draw it (e.g.
    // Payments pins a version of it the latest no longer matches)
    const paymentService = entry('services', 'PaymentService', { receives: [processPayment] });
    const withService = { ...payments, data: { ...payments.data, services: [paymentService] } };
    const { edges } = build(
      orders,
      [
        {
          service: orderService,
          graph: {
            nodes: [
              { id: 'OrderService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              { id: 'ProcessPayment-1.0.0', type: 'commands', position: { x: 0, y: 0 }, data: {} },
            ],
            edges: [{ id: 'pays', source: 'OrderService-1.0.0', target: 'ProcessPayment-1.0.0' }],
          },
        },
      ],
      { domains: [withService, orders, ledger, accounts], catalogServices: [...catalogServices, paymentService] }
    );

    expect(edges).toContain('ProcessPayment-1.0.0->domain-Payments-1.0.0');
  });

  it('leaves out other domains only receiving the same message as the domain', () => {
    // Accounts' service receives PaymentTaken, which Ledger receives too
    const { edges } = build(accounts, [
      {
        service: accountsService,
        graph: {
          nodes: [
            { id: 'AccountsService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            { id: 'PaymentTaken-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: { message: paymentTaken.data } },
          ],
          edges: [{ id: 'books', source: 'PaymentTaken-1.0.0', target: 'AccountsService-1.0.0' }],
        },
      },
    ]);

    expect(edges).toEqual(['PaymentTaken-1.0.0->AccountsService-1.0.0', 'domain-Payments-1.0.0->PaymentTaken-1.0.0']);
  });

  it('shows the domain sending a message one of its own services consumes, outside its box', () => {
    // PaymentService (in Payments) consumes PaymentTaken, which Payments sends itself
    const paymentService = entry('services', 'PaymentService', { receives: [paymentTaken] });
    const withService = { ...payments, data: { ...payments.data, services: [paymentService], receives: [] } };
    const { nodes, edges, domainMessages } = build(withService, [
      {
        service: paymentService,
        graph: {
          nodes: [
            { id: 'PaymentService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            { id: 'PaymentTaken-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: {} },
          ],
          edges: [{ id: 'takes', source: 'PaymentTaken-1.0.0', target: 'PaymentService-1.0.0' }],
        },
      },
    ]);

    expect(edges).toContain('domain-group-Payments-1.0.0->PaymentTaken-1.0.0');
    expect(edges).toContain('PaymentTaken-1.0.0->PaymentService-1.0.0');
    // Moved out of the box it was left in by the service consuming it
    expect(nodes.get('PaymentTaken-1.0.0').parentId).toBeUndefined();
    // Folded into the box at level 1
    expect(domainMessages.get('PaymentTaken-1.0.0')).toEqual(new Set(['domain-group-Payments-1.0.0']));
  });

  it('shows the domain receiving a message one of its own services sends, outside its box', () => {
    // RefundService (in Payments) sends RefundIssued, which Payments receives itself
    const refundIssued = entry('events', 'RefundIssued');
    const refundService = entry('services', 'RefundService', { sends: [refundIssued] });
    const withService = {
      ...payments,
      data: { ...payments.data, services: [refundService], sends: [], receives: [refundIssued] },
    };
    const { nodes, edges } = build(withService, [
      {
        service: refundService,
        graph: {
          nodes: [
            { id: 'RefundService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            { id: 'RefundIssued-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: {} },
          ],
          edges: [{ id: 'refunds', source: 'RefundService-1.0.0', target: 'RefundIssued-1.0.0' }],
        },
      },
    ]);

    expect(edges).toEqual(['RefundService-1.0.0->RefundIssued-1.0.0', 'RefundIssued-1.0.0->domain-group-Payments-1.0.0']);
    // Not moved back into the box by its publisher being in it
    expect(nodes.get('RefundIssued-1.0.0').parentId).toBeUndefined();
  });

  it('shows an agent on the other side as an agent', () => {
    // FraudAgent (in no domain) receives PaymentTaken, which Payments sends itself
    const fraudAgent = entry('agents', 'FraudAgent', { receives: [paymentTaken] });
    const { nodes, edges } = build(payments, [], { catalogServices: [...catalogServices, fraudAgent] });

    expect(edges).toContain('PaymentTaken-1.0.0->FraudAgent-1.0.0');
    expect(nodes.get('FraudAgent-1.0.0')).toMatchObject({ type: 'agents', data: { agent: { name: 'FraudAgent' } } });
  });

  it("shows an agent in another domain as that domain, and leaves out one in the domain's own", () => {
    // RiskAgent (in Risk) and PaymentAgent (in Payments) receive PaymentTaken, which Payments sends itself
    const riskAgent = entry('agents', 'RiskAgent', { receives: [paymentTaken] });
    const paymentAgent = entry('agents', 'PaymentAgent', { receives: [paymentTaken] });
    const risk = entry('domains', 'Risk', { services: [], agents: [riskAgent] });
    const withAgent = { ...payments, data: { ...payments.data, agents: [paymentAgent] } };
    const { nodes, edges } = build(withAgent, [], {
      domains: [...allDomains, risk],
      catalogServices: [...catalogServices, riskAgent, paymentAgent],
    });

    expect(edges).toContain('PaymentTaken-1.0.0->domain-Risk-1.0.0');
    expect(nodes.has('RiskAgent-1.0.0')).toBe(false);
    expect(nodes.has('PaymentAgent-1.0.0')).toBe(false);
  });

  it('keeps every subdomain sending a message itself', () => {
    // Two subdomains of Finance both send PaymentTaken themselves
    const billing = entry('domains', 'Billing', { services: [], sends: [paymentTaken] });
    const refunds = entry('domains', 'Refunds', { services: [], sends: [paymentTaken] });
    const finance = entry('domains', 'Finance', { services: [], domains: [billing, refunds] });
    const { domainMessages } = build(finance, [], { domains: [...allDomains, finance, billing, refunds] });

    expect(domainMessages.get('PaymentTaken-1.0.0')).toEqual(
      new Set(['domain-group-Billing-1.0.0', 'domain-group-Refunds-1.0.0'])
    );
  });

  it("leaves a domain-level message as it is when one of the domain's services sends it in a message group", () => {
    // PaymentService sends PaymentTaken in a named group: its graph only has the group's node
    const paymentService = entry('services', 'PaymentService', { sends: [paymentTaken] });
    const withService = { ...payments, data: { ...payments.data, services: [paymentService], receives: [] } };
    const { nodes, edges } = build(
      withService,
      [
        {
          service: paymentService,
          graph: {
            nodes: [
              { id: 'PaymentService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
              { id: 'payment-events', type: 'messageGroup', position: { x: 0, y: 0 }, data: {} },
            ],
            edges: [{ id: 'grouped', source: 'PaymentService-1.0.0', target: 'payment-events' }],
          },
        },
      ],
      { catalogServices: [...catalogServices, paymentService] }
    );

    expect(edges).not.toContain('domain-group-Payments-1.0.0->PaymentTaken-1.0.0');
    expect(nodes.has('PaymentTaken-1.0.0')).toBe(false);
  });

  it("leaves a domain-level message as it is when one of the domain's services receives it through a channel", () => {
    const paymentService = entry('services', 'PaymentService', { receives: [processPayment] });
    const withService = { ...payments, data: { ...payments.data, services: [paymentService], sends: [] } };
    const { edges } = build(withService, [
      {
        service: paymentService,
        graph: {
          nodes: [
            { id: 'PaymentService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: {} },
            { id: 'ProcessPayment-1.0.0', type: 'commands', position: { x: 0, y: 0 }, data: {} },
            { id: 'payments-queue-1.0.0', type: 'channels', position: { x: 0, y: 0 }, data: {} },
          ],
          edges: [
            { id: 'queued', source: 'ProcessPayment-1.0.0', target: 'payments-queue-1.0.0' },
            { id: 'pulls', source: 'payments-queue-1.0.0', target: 'PaymentService-1.0.0' },
          ],
        },
      },
    ]);

    expect(edges).not.toContain('ProcessPayment-1.0.0->domain-group-Payments-1.0.0');
  });
});

describe('a channel shared with another domain, at level 2', () => {
  // The Review and Wishlist services (in Reviews) send different messages through the same bus, which the
  // Moderation service (in Moderation) consumes
  const reviewSubmitted = entry('events', 'ReviewSubmitted');
  const wishlistShared = entry('events', 'WishlistShared');
  const reviewer = entry('services', 'ReviewService', { sends: [reviewSubmitted] });
  const wishlist = entry('services', 'WishlistService', { sends: [wishlistShared] });
  const moderator = entry('services', 'ModerationService', { receives: [reviewSubmitted] });
  const reviews = entry('domains', 'Reviews', { services: [reviewer, wishlist] });
  const at = { x: 0, y: 0 };
  const graphOf = (sender: any, message: any) => ({
    nodes: [
      { id: `${sender.data.id}-1.0.0`, type: 'services', position: at, data: { service: sender.data } },
      { id: `${message.data.id}-1.0.0`, type: 'events', position: at, data: { message: message.data } },
      { id: 'bus-1.0.0', type: 'channels', position: at, data: {} },
      { id: 'ModerationService-1.0.0', type: 'services', position: at, data: { service: moderator.data } },
    ],
    edges: [
      { id: `${sender.data.id}-sends`, source: `${sender.data.id}-1.0.0`, target: `${message.data.id}-1.0.0` },
      { id: `${message.data.id}-bus`, source: `${message.data.id}-1.0.0`, target: 'bus-1.0.0' },
      { id: 'bus-ModerationService', source: 'bus-1.0.0', target: 'ModerationService-1.0.0' },
    ],
  });
  const sendersTo = (moderation: any) => {
    const domains = [reviews, moderation];
    const tree = buildDomainTree(reviews, (id) => domains.find((d) => d.data.id === id));
    const { nodes, edges } = buildDomainGraph({
      tree,
      ...collectOwners(domains),
      systems: [],
      systemGraphs: [],
      looseServices: [reviewer, wishlist].map((service) => ({ service, groupId: tree[0].groupId })),
      serviceGraphs: [graphOf(reviewer, reviewSubmitted), graphOf(wishlist, wishlistShared)],
      mode: 'full',
      domains,
      catalogServices: [reviewer, wishlist, moderator],
    });
    return hideMessageNodes([...nodes.values()], edges)
      .edges.filter((edge: any) => edge.target === 'domain-Moderation-1.0.0')
      .map((edge: any) => edge.source);
  };

  it('connects the other domain only to the senders of what its services receive', () => {
    expect(sendersTo(entry('domains', 'Moderation', { services: [moderator] }))).toEqual(['ReviewService-1.0.0']);
  });

  it('connects the other domain to the senders of what it receives itself too', () => {
    const moderation = entry('domains', 'Moderation', { services: [moderator], receives: [wishlistShared] });

    expect(sendersTo(moderation)).toEqual(['ReviewService-1.0.0', 'WishlistService-1.0.0']);
  });
});

describe('agents outside the domain', () => {
  // The Orders system's service publishes OrderCancelled. SupportAgent (in the Support
  // domain) and AuditAgent (in no domain) receive it, so the system's graph has both,
  // in its group (the domain diagram builds system graphs without confineToMembers)
  const orderService = entry('services', 'OrderService');
  const supportAgent = entry('agents', 'SupportAgent');
  const auditAgent = entry('agents', 'AuditAgent');
  const ordersSystem = entry('systems', 'OrdersSystem', { services: [orderService] });
  const ordering = entry('domains', 'Ordering', { systems: [ordersSystem], services: [] });
  const support = entry('domains', 'Support', { systems: [], services: [], agents: [supportAgent] });
  const domains = [ordering, support];
  const groupId = 'system-group-OrdersSystem-1.0.0';
  const systemGraph = {
    nodes: [
      { id: groupId, type: 'system-group', position: { x: 0, y: 0 }, data: { isFocused: true } },
      { id: 'OrderService-1.0.0', type: 'services', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
      { id: 'OrderCancelled-1.0.0', type: 'events', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
      { id: 'SupportAgent-1.0.0', type: 'agents', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
      { id: 'AuditAgent-1.0.0', type: 'agents', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
    ],
    edges: [
      { id: 'publishes', source: 'OrderService-1.0.0', target: 'OrderCancelled-1.0.0' },
      { id: 'to-support', source: 'OrderCancelled-1.0.0', target: 'SupportAgent-1.0.0' },
      { id: 'to-audit', source: 'OrderCancelled-1.0.0', target: 'AuditAgent-1.0.0' },
    ],
  };

  const build = (focused: any = ordering, graph = systemGraph) => {
    const all = domains.map((d) => (d.data.id === focused.data.id ? focused : d));
    const tree = buildDomainTree(focused, (id) => all.find((d) => d.data.id === id));
    const { owners, parentDomainOf } = collectOwners(all);
    const { nodes, edges } = buildDomainGraph({
      tree,
      owners,
      parentDomainOf,
      systems: [{ system: ordersSystem, groupId: tree[0].groupId }],
      systemGraphs: [graph],
      looseServices: [],
      serviceGraphs: [],
      mode: 'full',
      domains: all,
      catalogServices: [orderService, supportAgent, auditAgent],
    });
    return { nodes, edges: edges.map((edge: any) => `${edge.source}->${edge.target}`) };
  };

  it('shows an agent in another domain as that domain, outside the system', () => {
    const { nodes, edges } = build();

    expect(nodes.has('SupportAgent-1.0.0')).toBe(false);
    expect(nodes.get('domain-Support-1.0.0')?.parentId).toBeUndefined();
    expect(edges).toContain('OrderCancelled-1.0.0->domain-Support-1.0.0');
  });

  it('leaves an agent in no domain outside the system', () => {
    const { nodes } = build();

    expect(nodes.get('AuditAgent-1.0.0')).toBeDefined();
    expect(nodes.get('AuditAgent-1.0.0').parentId).toBeUndefined();
  });

  it('keeps the system its own service', () => {
    const { nodes } = build();

    expect(nodes.get('OrderService-1.0.0').parentId).toBe(groupId);
  });

  it('moves the event an agent in no domain publishes out of the system, with the agent and its channel', () => {
    // AuditAgent publishes AuditLogged through the audit topic, and OrderService consumes it
    const graph = {
      nodes: [
        ...systemGraph.nodes,
        { id: 'AuditLogged-1.0.0', type: 'events', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
        { id: 'audit-topic-1.0.0', type: 'channels', parentId: groupId, position: { x: 0, y: 0 }, data: {} },
      ],
      edges: [
        ...systemGraph.edges,
        { id: 'logs', source: 'AuditAgent-1.0.0', target: 'AuditLogged-1.0.0' },
        { id: 'through', source: 'AuditLogged-1.0.0', target: 'audit-topic-1.0.0' },
        { id: 'consumes', source: 'audit-topic-1.0.0', target: 'OrderService-1.0.0' },
      ],
    };
    const { nodes } = build(ordering, graph);

    expect(nodes.get('AuditLogged-1.0.0').parentId).toBeUndefined();
    expect(nodes.get('audit-topic-1.0.0').parentId).toBeUndefined();
    // Still in the system: OrderService publishes it
    expect(nodes.get('OrderCancelled-1.0.0').parentId).toBe(groupId);
  });

  it("draws an agent the domain lists itself in the domain's box, outside the system", () => {
    // Ordering lists AuditAgent itself
    const { nodes } = build({ ...ordering, data: { ...ordering.data, agents: [auditAgent] } });

    expect(nodes.get('AuditAgent-1.0.0').parentId).toBe('domain-group-Ordering-1.0.0');
  });
});

describe('collapseSystems', () => {
  it('folds the messages a domain sends or receives itself into its box, connecting it to the other side directly', () => {
    const graph = {
      nodes: [
        { id: 'domain-group-Marketing-1.0.0', type: 'domain-group', position: { x: 0, y: 0 }, data: {} },
        { id: 'GetProduct-1.0.0', type: 'queries', position: { x: 0, y: 0 }, data: { message: { name: 'Get Product' } } },
        { id: 'domain-Catalog-1.0.0', type: 'context-domain', position: { x: 0, y: 0 }, data: {} },
      ],
      edges: [
        { id: 'requests', source: 'domain-group-Marketing-1.0.0', target: 'GetProduct-1.0.0' },
        { id: 'accepts', source: 'GetProduct-1.0.0', target: 'domain-Catalog-1.0.0' },
      ],
    };

    const { nodes, edges } = collapseSystems(
      graph,
      [],
      new Map(),
      new Map(),
      new Map([['GetProduct-1.0.0', new Set(['domain-group-Marketing-1.0.0'])]])
    );

    expect(nodes.map((node: any) => node.id)).not.toContain('GetProduct-1.0.0');
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({ source: 'domain-group-Marketing-1.0.0', target: 'domain-Catalog-1.0.0' });
    expect(String(edges[0].label)).toContain('Get Product');
  });

  it('leaves a message more than one subdomain sends itself as it is, rather than folding it into one of them', () => {
    const graph = {
      nodes: [
        { id: 'domain-group-Billing-1.0.0', type: 'domain-group', position: { x: 0, y: 0 }, data: {} },
        { id: 'domain-group-Refunds-1.0.0', type: 'domain-group', position: { x: 0, y: 0 }, data: {} },
        { id: 'PaymentTaken-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: {} },
        { id: 'domain-Ledger-1.0.0', type: 'context-domain', position: { x: 0, y: 0 }, data: {} },
      ],
      edges: [
        { id: 'billing', source: 'domain-group-Billing-1.0.0', target: 'PaymentTaken-1.0.0' },
        { id: 'refunds', source: 'domain-group-Refunds-1.0.0', target: 'PaymentTaken-1.0.0' },
        { id: 'ledger', source: 'PaymentTaken-1.0.0', target: 'domain-Ledger-1.0.0' },
      ],
    };

    const { edges } = collapseSystems(
      graph,
      [],
      new Map(),
      new Map(),
      new Map([['PaymentTaken-1.0.0', new Set(['domain-group-Billing-1.0.0', 'domain-group-Refunds-1.0.0'])]])
    );

    // Each subdomain reaches Ledger through the message; neither is drawn sending to the other
    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toEqual([
      'domain-group-Billing-1.0.0->PaymentTaken-1.0.0',
      'domain-group-Refunds-1.0.0->PaymentTaken-1.0.0',
      'PaymentTaken-1.0.0->domain-Ledger-1.0.0',
    ]);
  });
  // E-Commerce's Sales subdomain publishes OrderCreated through a topic drawn in
  // Customer (the first diagram it's in), consumed in Customer and Finance
  describe('a channel drawn with one of its consumers', () => {
    const subdomains = ['Sales', 'Customer', 'Finance'].map((name) => entry('domains', name));
    const node = (id: string, type: string, parentId?: string, data: any = {}) => ({
      id,
      type,
      position: { x: 0, y: 0 },
      ...(parentId ? { parentId } : {}),
      data,
    });
    const event = (id: string, name: string, parentId: string, version = '1.0.0') =>
      node(`${id}-${version}`, 'events', parentId, { message: { id, name, version } });
    // What a service receives, as `<id>` or `<id>@<version>`
    const service = (id: string, parentId: string, receives: string[]) =>
      node(`${id}-1.0.0`, 'services', parentId, {
        service: {
          id,
          receives: receives.map((message) => {
            const [messageId, version] = message.split('@');
            return { id: messageId, ...(version ? { version } : {}) };
          }),
        },
      });
    const graph = (
      extra: { nodes: any[]; edges: any[] } = { nodes: [], edges: [] },
      receives: { customer: string[]; finance: string[] } = { customer: ['OrderCreated'], finance: ['OrderCreated'] }
    ) => ({
      nodes: [
        node('domain-group-ECommerce-1.0.0', 'domain-group'),
        ...subdomains.map((d) => node(`domain-group-${d.data.id}-1.0.0`, 'domain-group', 'domain-group-ECommerce-1.0.0')),
        service('OrderService', 'domain-group-Sales-1.0.0', []),
        event('OrderCreated', 'Order Created', 'domain-group-Sales-1.0.0'),
        node('orders-1.0.0', 'channels', 'domain-group-Customer-1.0.0'),
        service('CustomerService', 'domain-group-Customer-1.0.0', receives.customer),
        service('FinanceService', 'domain-group-Finance-1.0.0', receives.finance),
        ...extra.nodes,
      ],
      edges: [
        { id: 'publishes', source: 'OrderService-1.0.0', target: 'OrderCreated-1.0.0' },
        { id: 'through', source: 'OrderCreated-1.0.0', target: 'orders-1.0.0' },
        { id: 'customer', source: 'orders-1.0.0', target: 'CustomerService-1.0.0' },
        { id: 'finance', source: 'orders-1.0.0', target: 'FinanceService-1.0.0' },
        ...extra.edges,
      ],
    });
    const level1 = (g: { nodes: any[]; edges: any[] }, receivedBy: Map<string, any[]> = new Map()) => {
      const collapsed = collapseSystems(
        g,
        [],
        new Map(),
        new Map(subdomains.map((d) => [`domain-group-${d.data.id}-1.0.0`, d])),
        new Map(),
        receivedBy
      );
      return hideMessageNodes(collapsed.nodes, collapsed.edges).edges.map((edge: any) => ({
        // Plain edges between the subdomains, not bridged through a message or channel
        id: edge.id,
        label: String(edge.label).replaceAll('\n', ' '),
      }));
    };

    it('connects the publisher to each consumer, not the consumer it is drawn with to the rest', () => {
      expect(level1(graph())).toEqual([
        { id: 'domain-Sales-1.0.0->domain-Customer-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Sales-1.0.0->domain-Finance-1.0.0', label: 'publishes Order Created' },
      ]);
    });

    it('connects each publisher to the consumers of what it publishes, when more than one publishes through it', () => {
      // Customer publishes CustomerUpdated through the same topic, which Finance receives too
      const edges = level1(
        graph(
          {
            nodes: [event('CustomerUpdated', 'Customer Updated', 'domain-group-Customer-1.0.0')],
            edges: [
              { id: 'updates', source: 'CustomerService-1.0.0', target: 'CustomerUpdated-1.0.0' },
              { id: 'updates-through', source: 'CustomerUpdated-1.0.0', target: 'orders-1.0.0' },
            ],
          },
          { customer: ['OrderCreated'], finance: ['OrderCreated', 'CustomerUpdated'] }
        )
      );

      expect(edges).toEqual([
        { id: 'domain-Sales-1.0.0->domain-Customer-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Sales-1.0.0->domain-Finance-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Customer-1.0.0->domain-Finance-1.0.0', label: 'publishes Customer Updated' },
      ]);
    });

    it('labels an edge out of a channel with only the messages its consumer receives', () => {
      // Sales publishes OrderShipped through the same topic, which only Customer receives
      const edges = level1(
        graph(
          {
            nodes: [event('OrderShipped', 'Order Shipped', 'domain-group-Sales-1.0.0')],
            edges: [
              { id: 'ships', source: 'OrderService-1.0.0', target: 'OrderShipped-1.0.0' },
              { id: 'ships-through', source: 'OrderShipped-1.0.0', target: 'orders-1.0.0' },
            ],
          },
          { customer: ['OrderCreated', 'OrderShipped'], finance: ['OrderCreated'] }
        )
      );

      expect(edges).toEqual([
        { id: 'domain-Sales-1.0.0->domain-Customer-1.0.0', label: 'publishes 2 events' },
        { id: 'domain-Sales-1.0.0->domain-Finance-1.0.0', label: 'publishes Order Created' },
      ]);
    });

    it('connects another domain to the publishers of only what its services receive', () => {
      // Customer publishes CustomerUpdated through the same topic, and the Shipping domain (shown as a card
      // in place of its service) consumes only OrderCreated from it
      const edges = level1(
        graph({
          nodes: [
            event('CustomerUpdated', 'Customer Updated', 'domain-group-Customer-1.0.0'),
            node('domain-Shipping-1.0.0', 'context-domain'),
          ],
          edges: [
            { id: 'updates', source: 'CustomerService-1.0.0', target: 'CustomerUpdated-1.0.0' },
            { id: 'updates-through', source: 'CustomerUpdated-1.0.0', target: 'orders-1.0.0' },
            { id: 'shipping', source: 'orders-1.0.0', target: 'domain-Shipping-1.0.0' },
          ],
        }),
        new Map([['domain-Shipping-1.0.0', [{ id: 'OrderCreated' }]]])
      );

      expect(edges).toEqual([
        { id: 'domain-Sales-1.0.0->domain-Customer-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Sales-1.0.0->domain-Finance-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Sales-1.0.0->domain-Shipping-1.0.0', label: 'publishes Order Created' },
      ]);
    });

    it('matches the version of a message its consumer receives', () => {
      // Customer publishes version 2.0.0 of OrderCreated through the same topic; Finance receives only 1.0.0
      const edges = level1(
        graph(
          {
            nodes: [event('OrderCreated', 'Order Created', 'domain-group-Customer-1.0.0', '2.0.0')],
            edges: [
              { id: 'publishes-v2', source: 'CustomerService-1.0.0', target: 'OrderCreated-2.0.0' },
              { id: 'v2-through', source: 'OrderCreated-2.0.0', target: 'orders-1.0.0' },
            ],
          },
          { customer: ['OrderCreated@1.0.0'], finance: ['OrderCreated@1.0.0'] }
        )
      );

      expect(edges).toEqual([
        { id: 'domain-Sales-1.0.0->domain-Customer-1.0.0', label: 'publishes Order Created' },
        { id: 'domain-Sales-1.0.0->domain-Finance-1.0.0', label: 'publishes Order Created' },
      ]);
    });

    it('leaves a message published from more than one subdomain as it is, bridging each publisher to its consumers', () => {
      // Customer publishes OrderCreated too
      const edges = level1(
        graph({ nodes: [], edges: [{ id: 'also-publishes', source: 'CustomerService-1.0.0', target: 'OrderCreated-1.0.0' }] })
      );

      // Through the message (bridged), rather than folding it into one publisher and connecting that one to the other
      expect(edges.sort((a, b) => a.id.localeCompare(b.id))).toEqual([
        { id: 'bridged-domain-Customer-1.0.0-domain-Finance-1.0.0', label: 'publishes Order Created' },
        { id: 'bridged-domain-Sales-1.0.0-domain-Customer-1.0.0', label: 'publishes Order Created' },
        { id: 'bridged-domain-Sales-1.0.0-domain-Finance-1.0.0', label: 'publishes Order Created' },
      ]);
    });
  });
});

// Containers (data stores) belong to a domain and system like services do, and can send and receive messages
// themselves (e.g. change data capture, a sink connector)
describe('containers on domain diagrams', () => {
  const ordersDatabase = entry('containers', 'OrdersDatabase');
  const cartDatabase = entry('containers', 'CartDatabase');
  const sharedDatabase = entry('containers', 'SharedDatabase');
  const reportsDatabase = entry('containers', 'ReportsDatabase');
  const warehouse = entry('containers', 'Warehouse');
  const orderService = entry('services', 'OrderService', {
    writesTo: [{ id: 'CartDatabase', version: '1.0.0' }, sharedDatabase],
    readsFrom: [reportsDatabase],
  });
  const billingService = entry('services', 'BillingService', { writesTo: [sharedDatabase], readsFrom: [reportsDatabase] });
  // Two of the Orders domain's systems share the order history database
  const historyDatabase = entry('containers', 'HistoryDatabase');
  const historyService = entry('services', 'HistoryService', { writesTo: [historyDatabase] });
  // It also reads the database Orders and Billing both write to
  const returnsService = entry('services', 'ReturnsService', { writesTo: [historyDatabase], readsFrom: [sharedDatabase] });
  const orderSystem = entry('systems', 'OrderSystem', {
    services: [orderService, historyService],
    containers: [ordersDatabase],
  });
  const returnsSystem = entry('systems', 'ReturnsSystem', { services: [returnsService] });
  const orders = entry('domains', 'Orders', { systems: [orderSystem, returnsSystem], services: [] });
  const billing = entry('domains', 'Billing', { systems: [], services: [billingService] });

  describe('collectOwners', () => {
    const { owners } = collectOwners([orders, billing], [cartDatabase]);
    const ownerOf = (id: string) => {
      const owner = owners.get(`${id}-1.0.0`);
      return owner && `${owner.domain.data.id}/${owner.system?.data.id ?? '-'}`;
    };

    it('a container a system lists belongs to that system', () => {
      expect(ownerOf('OrdersDatabase')).toBe('Orders/OrderSystem');
    });

    it('a container no system lists belongs where the services writing to it are, resolving their pointers', () => {
      expect(ownerOf('CartDatabase')).toBe('Orders/OrderSystem');
    });

    it("a container written to from two of a domain's systems belongs to the domain", () => {
      expect(ownerOf('HistoryDatabase')).toBe('Orders/-');
    });

    it('a container written to from more than one domain belongs to none of them, even when only one of them reads it', () => {
      // ReturnsService (Orders) is its only reader
      expect(ownerOf('SharedDatabase')).toBeUndefined();
    });

    it('a container only read from more than one place belongs to none of them', () => {
      expect(ownerOf('ReportsDatabase')).toBeUndefined();
    });

    it('a container nothing reads or writes (e.g. loaded by a sink connector) belongs to no domain', () => {
      expect(ownerOf('Warehouse')).toBeUndefined();
    });
  });

  it('an event a container sends is moved to the system the container is in', () => {
    const nodes = new Map<string, any>([
      ['consumer-group', { id: 'consumer-group', type: 'system-group' }],
      ['database-group', { id: 'database-group', type: 'system-group' }],
      ['Database', { id: 'Database', type: 'data', parentId: 'database-group' }],
      ['Consumer', { id: 'Consumer', type: 'services', parentId: 'consumer-group' }],
      ['RowChanged', { id: 'RowChanged', type: 'events', parentId: 'consumer-group' }],
      ['Stream', { id: 'Stream', type: 'channels', parentId: 'consumer-group' }],
    ]);

    placeMessagesWithOwners(nodes, [
      { id: 'publishes', source: 'Database', target: 'RowChanged' },
      { id: 'through', source: 'RowChanged', target: 'Stream' },
      { id: 'consumes', source: 'Stream', target: 'Consumer' },
    ]);

    expect(nodes.get('RowChanged').parentId).toBe('database-group');
    expect(nodes.get('Stream').parentId).toBe('database-group');
  });

  it("another domain's container is shown as that domain, and one in no domain outside every box", () => {
    // The Billing service consumes the Orders database's change events, and its events are loaded into the warehouse
    const rowChanged = entry('events', 'OrderRowChanged');
    const invoiced = entry('events', 'Invoiced');
    const graph = {
      nodes: [
        { id: 'OrdersDatabase-1.0.0', type: 'data', position: { x: 0, y: 0 }, data: { data: ordersDatabase.data } },
        { id: 'OrderRowChanged-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: { message: rowChanged.data } },
        { id: 'BillingService-1.0.0', type: 'services', position: { x: 0, y: 0 }, data: { service: billingService.data } },
        { id: 'Invoiced-1.0.0', type: 'events', position: { x: 0, y: 0 }, data: { message: invoiced.data } },
        { id: 'Warehouse-1.0.0', type: 'data', position: { x: 0, y: 0 }, data: { data: warehouse.data } },
      ],
      edges: [
        { id: 'cdc', source: 'OrdersDatabase-1.0.0', target: 'OrderRowChanged-1.0.0' },
        { id: 'consumes', source: 'OrderRowChanged-1.0.0', target: 'BillingService-1.0.0' },
        { id: 'publishes', source: 'BillingService-1.0.0', target: 'Invoiced-1.0.0' },
        { id: 'sinks', source: 'Invoiced-1.0.0', target: 'Warehouse-1.0.0' },
      ],
    };
    const domains = [orders, billing];
    const tree = buildDomainTree(billing, (id) => domains.find((d) => d.data.id === id));
    const { owners, parentDomainOf } = collectOwners(domains);
    const { nodes, edges } = buildDomainGraph({
      tree,
      owners,
      parentDomainOf,
      systems: [],
      systemGraphs: [],
      looseServices: [{ service: billingService, groupId: tree[0].groupId }],
      serviceGraphs: [graph],
      mode: 'full',
      domains,
      catalogServices: [orderService, billingService],
    });

    expect(nodes.has('OrdersDatabase-1.0.0')).toBe(false);
    expect(edges.map((edge: any) => `${edge.source}->${edge.target}`)).toContain('domain-Orders-1.0.0->OrderRowChanged-1.0.0');
    expect(nodes.get('Warehouse-1.0.0')?.parentId).toBeUndefined();
    expect(nodes.get('BillingService-1.0.0')?.parentId).toBe('domain-group-Billing-1.0.0');
  });
});
