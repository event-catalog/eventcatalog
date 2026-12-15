import { describe, expect, it } from 'vitest';
import type { NavigationData } from '@stores/sidebar-store/state';
import { getClientNavigationData } from '@stores/sidebar-store/client-data';
import {
  buildSidebarSnapshot,
  canCollapseGroup,
  createSectionCollapsePreferences,
  buildNodeLookup,
  findNodeKeyByUrl,
  getStackForUrl,
  getDefaultCollapsedState,
  hidesDefaultItemIcon,
  isGroupCollapsed,
  toggleGroupCollapsed,
  isResourceRef,
  getFavoriteHref,
  getResourcePageHref,
  withSnapshotNodes,
} from './utils';

const preferences = (expanded: string[] = [], collapsed: string[] = []) => createSectionCollapsePreferences(expanded, collapsed);

describe('sidebar group presentation', () => {
  it('keeps root-level groups expanded', () => {
    expect(canCollapseGroup(true)).toBe(false);
  });

  it('lets every group inside a resource sidebar collapse, whatever its size', () => {
    expect(canCollapseGroup(false)).toBe(true);
    expect(canCollapseGroup(false)).toBe(true);
  });

  it('keeps groups marked as non-collapsible expanded regardless of their size', () => {
    expect(canCollapseGroup(false, false)).toBe(false);
  });

  it('starts long lists collapsed and short ones open unless told otherwise', () => {
    expect(getDefaultCollapsedState(5)).toBe(false);
    expect(getDefaultCollapsedState(6)).toBe(true);
    expect(getDefaultCollapsedState(6, false)).toBe(false);
    expect(getDefaultCollapsedState(2, true)).toBe(true);
  });

  it('always allows collapsing when an explicit collapsed state is set, overriding every other rule', () => {
    expect(canCollapseGroup(false, true, true)).toBe(true);
    expect(canCollapseGroup(false, true, false)).toBe(true);
    expect(canCollapseGroup(true, false, true)).toBe(true);
  });
});

describe('isGroupCollapsed', () => {
  it('keeps groups without a caret expanded', () => {
    expect(isGroupCollapsed(false, 'group-1', preferences())).toBe(false);
  });

  it('collapses expandable groups by default', () => {
    expect(isGroupCollapsed(true, 'outbound-messages', preferences())).toBe(true);
  });

  it('uses an explicit expanded preference', () => {
    expect(isGroupCollapsed(true, 'outbound-messages', preferences(['outbound-messages']))).toBe(false);
  });

  it('starts expanded when the group defaults to expanded, until the user collapses it', () => {
    expect(isGroupCollapsed(true, 'owners', preferences(), false)).toBe(false);
    expect(isGroupCollapsed(true, 'owners', preferences([], ['owners']), false)).toBe(true);
  });
});

describe('toggleGroupCollapsed', () => {
  it('records the user overriding a collapsed-by-default group, then clears it on the way back', () => {
    const opened = toggleGroupCollapsed('g', preferences());
    expect([...opened.expanded]).toEqual(['g']);
    expect(opened.collapsed.size).toBe(0);

    const closedAgain = toggleGroupCollapsed('g', opened);
    expect(closedAgain.expanded.size).toBe(0);
    expect([...closedAgain.collapsed]).toEqual(['g']);
  });

  it('records the user overriding an expanded-by-default group', () => {
    const closed = toggleGroupCollapsed('g', preferences(), false);
    expect([...closed.collapsed]).toEqual(['g']);
    expect(isGroupCollapsed(true, 'g', closed, false)).toBe(true);

    const reopened = toggleGroupCollapsed('g', closed, false);
    expect(reopened.collapsed.size).toBe(0);
    expect([...reopened.expanded]).toEqual(['g']);
  });

  it('does not mutate the previous preferences', () => {
    const before = preferences();
    toggleGroupCollapsed('g', before);
    expect(before.expanded.size).toBe(0);
    expect(before.collapsed.size).toBe(0);
  });
});

describe('findNodeKeyByUrl', () => {
  const channelKey = 'channel:product-events:1.0.0';
  const nodes = { [channelKey]: {} };
  const nodeLookup = new Map([['channel:product-events', channelKey]]);

  it('selects the channel sidebar for channel documentation', () => {
    expect(findNodeKeyByUrl('/docs/channels/product-events/1.0.0', nodes, nodeLookup)).toBe(channelKey);
  });

  it('keeps the channel sidebar selected on the channel map', () => {
    expect(findNodeKeyByUrl('/visualiser/channels/product-events/1.0.0', nodes, nodeLookup)).toBe(channelKey);
  });

  it('falls back to the available channel version', () => {
    expect(findNodeKeyByUrl('/docs/channels/product-events/latest', nodes, nodeLookup)).toBe(channelKey);
  });

  it('selects the sidebar of the message version on its schema and trigger pages', () => {
    const schemaNodes = {
      'event:order-created': 'event:order-created:1.0.0',
      'event:order-created:1.0.0': { type: 'item', title: 'Order Created' },
      'event:order-created:0.6.0': { type: 'item', title: 'Order Created' },
    };
    const schemaLookup = buildNodeLookup(schemaNodes as any);

    expect(findNodeKeyByUrl('/schemas/events/order-created/0.6.0', schemaNodes, schemaLookup)).toBe('event:order-created:0.6.0');
    expect(findNodeKeyByUrl('/schemas/events/order-created/1.0.0', schemaNodes, schemaLookup)).toBe('event:order-created:1.0.0');
    expect(findNodeKeyByUrl('/triggers/events/order-created/0.6.0', schemaNodes, schemaLookup)).toBe('event:order-created:0.6.0');
  });

  it('selects the current version for a URL without one, whatever order the versions come in', () => {
    const domainNodes = {
      'domain:payments': 'domain:payments:1.0.0',
      'domain:payments:1.0.0': { type: 'item', title: 'Payments' },
      'domain:payments:0.9.0': { type: 'item', title: 'Payments' },
    };
    const domainLookup = buildNodeLookup(domainNodes as any);

    expect(findNodeKeyByUrl('/docs/domains/payments/language', domainNodes, domainLookup)).toBe('domain:payments:1.0.0');
    expect(findNodeKeyByUrl('/docs/domains/payments/latest', domainNodes, domainLookup)).toBe('domain:payments:1.0.0');
  });

  it('selects the team sidebar on the team page and its Owned Resources page', () => {
    const teamNodes = { 'team:customer-platform': { type: 'item', title: 'Customer Platform' } };
    const teamLookup = buildNodeLookup(teamNodes as any);

    expect(findNodeKeyByUrl('/docs/teams/customer-platform', teamNodes, teamLookup)).toBe('team:customer-platform');
    expect(findNodeKeyByUrl('/docs/teams/customer-platform/resources', teamNodes, teamLookup)).toBe('team:customer-platform');
  });

  it('selects the user sidebar on the user page and its Owned Resources page', () => {
    const userNodes = { 'user:dave': { type: 'item', title: 'Dave' } };
    const userLookup = buildNodeLookup(userNodes as any);

    expect(findNodeKeyByUrl('/docs/users/dave', userNodes, userLookup)).toBe('user:dave');
    expect(findNodeKeyByUrl('/docs/users/dave/resources', userNodes, userLookup)).toBe('user:dave');
  });
});

describe('sidebar snapshot for a page', () => {
  const data: NavigationData = {
    roots: ['list:domains'],
    nodes: {
      'list:domains': { type: 'group', title: 'Domains', pages: ['domain:orders'] },
      'domain:orders': 'domain:orders:1.0.0',
      'domain:orders:1.0.0': {
        type: 'item',
        title: 'Orders',
        badge: 'Domain',
        pages: [
          { type: 'group', title: 'Overview', pages: [{ type: 'item', title: 'Overview', href: '/docs/domains/orders/1.0.0' }] },
          {
            type: 'group',
            title: 'Services',
            pages: ['service:inventory:1.0.0', { type: 'group', title: 'Nested', pages: ['service:billing'] }],
          },
          'event:order-placed:1.0.0',
        ],
      },
      'service:inventory:1.0.0': { type: 'item', title: 'Inventory', pages: ['event:stock-reserved:1.0.0'] },
      'service:billing': 'service:billing:2.0.0',
      'service:billing:2.0.0': { type: 'item', title: 'Billing', href: '/docs/services/billing/2.0.0' },
      'event:order-placed:1.0.0': { type: 'item', title: 'Order placed', href: '/docs/events/order-placed/1.0.0' },
      'event:stock-reserved:1.0.0': { type: 'item', title: 'Stock reserved', href: '/docs/events/stock-reserved/1.0.0' },
    },
  };

  it('shows the root level on the homepage', () => {
    expect(getStackForUrl('/', data).map((level) => level.key)).toEqual([null]);
  });

  it("shows a resource's own level on its pages", () => {
    const stack = getStackForUrl('/docs/domains/orders/1.0.0', data);
    expect(stack.map((level) => level.key)).toEqual([null, 'domain:orders:1.0.0']);
    expect(stack[1]).toMatchObject({ title: 'Orders', badge: 'Domain' });
  });

  it('shows the root level for pages without their own sidebar', () => {
    expect(getStackForUrl('/docs/events/order-placed/1.0.0', data).map((level) => level.key)).toEqual([null]);
    expect(getStackForUrl('/discover/events', data).map((level) => level.key)).toEqual([null]);
  });

  it('keeps only the nodes the current level shows, including inside its groups', () => {
    const snapshot = buildSidebarSnapshot(data, '/docs/domains/orders/1.0.0');
    expect(Object.keys(snapshot.data.nodes).sort()).toEqual([
      'domain:orders:1.0.0',
      'event:order-placed:1.0.0',
      'service:billing',
      'service:billing:2.0.0',
      'service:inventory:1.0.0',
    ]);
  });

  it('keeps the root lists and their contents on the homepage', () => {
    const snapshot = buildSidebarSnapshot(data, '/');
    expect(snapshot.stack).toHaveLength(1);
    expect(Object.keys(snapshot.data.nodes).sort()).toEqual(['domain:orders', 'domain:orders:1.0.0', 'list:domains']);
  });
});

describe('sidebar item icons', () => {
  it('hides the icon of items whose group heading already shows it, e.g. events listed under Events', () => {
    expect(
      hidesDefaultItemIcon(
        { type: 'group', title: 'Events', icon: 'Zap' },
        { type: 'item', title: 'Order Created', icon: 'Zap' },
        false
      )
    ).toBe(true);
  });

  it('hides the icon of items in a list that already shows it, e.g. channels listed under Channels', () => {
    expect(
      hidesDefaultItemIcon(
        { type: 'item', title: 'Channels', icon: 'ArrowRightLeft' },
        { type: 'item', title: 'Orders Queue', icon: 'ArrowRightLeft' },
        false
      )
    ).toBe(true);
  });

  it('keeps the icon of items whose type differs from their group heading', () => {
    expect(
      hidesDefaultItemIcon(
        { type: 'group', title: 'Sends', icon: 'Mail' },
        { type: 'item', title: 'Order Created', icon: 'Zap' },
        false
      )
    ).toBe(false);
  });

  it('hides the icon of every item under a nested group', () => {
    expect(
      hidesDefaultItemIcon(
        { type: 'group', title: 'Events', icon: 'Zap' },
        { type: 'item', title: 'Order Created', icon: 'Mail' },
        true
      )
    ).toBe(true);
  });
});

describe('isResourceRef', () => {
  it('is a reference to a resource, or a link to a resource of its own (not a list, a page inside one, or the resource itself)', () => {
    expect(isResourceRef('service:orders:1.0.0')).toBe(true);
    expect(isResourceRef('list:domains')).toBe(false);
    expect(isResourceRef({ type: 'item', title: 'Product', href: '/docs/entities/product/1.0.0' })).toBe(true);
    expect(isResourceRef({ type: 'item', title: 'Payments Platform', href: '/docs/teams/payments-platform' })).toBe(true);
    expect(isResourceRef({ type: 'item', title: 'A guide', href: '/docs/domains/catalog/1.0.0/guides/a-guide' })).toBe(false);
    expect(isResourceRef({ type: 'item', title: 'Language', href: '/docs/domains/catalog/language' })).toBe(false);
    expect(isResourceRef({ type: 'item', title: 'Overview', href: '/docs/domains/catalog/1.0.0' }, 'catalog')).toBe(false);
    expect(isResourceRef({ type: 'item', title: 'Status', href: 'https://status.example.com' })).toBe(false);
  });
});

describe('getResourcePageHref', () => {
  it("is a resource's link, else the Overview it lists; a list has none", () => {
    expect(getResourcePageHref({ type: 'item', title: 'Linked', href: '/docs/custom/a' })).toBe('/docs/custom/a');
    expect(
      getResourcePageHref({
        type: 'item',
        title: 'Orders',
        pages: [
          {
            type: 'group',
            title: 'Quick Reference',
            pages: [{ type: 'item', title: 'Overview', href: '/docs/services/orders/1.0.0' }],
          },
          'event:order-placed',
        ],
      })
    ).toBe('/docs/services/orders/1.0.0');
    expect(getResourcePageHref({ type: 'item', title: 'Domains', pages: ['domain:orders'] })).toBeUndefined();
  });
});

describe('previous versions of a resource', () => {
  const allVersions: NavigationData = {
    roots: ['list:services'],
    nodes: {
      'list:services': { type: 'item', title: 'Services', pages: ['service:shipping:2.0.0'] },
      'service:shipping': 'service:shipping:2.0.0',
      'service:shipping:2.0.0': {
        type: 'item',
        title: 'Shipping',
        pages: [{ type: 'group', title: 'Inbound Messages', pages: ['event:order-paid:1.0.0'] }],
      },
      'service:shipping:1.0.0': {
        type: 'item',
        title: 'Shipping (legacy)',
        pages: [{ type: 'group', title: 'Inbound Messages', pages: ['event:order-placed:1.0.0'] }],
      },
      'event:order-paid:1.0.0': { type: 'item', title: 'Order Paid' },
      'event:order-placed:1.0.0': { type: 'item', title: 'Order Placed' },
    },
  };
  const shared = getClientNavigationData(allVersions);

  it('on an old version’s page, the sidebar shows that version once the shared data has loaded', () => {
    const snapshot = buildSidebarSnapshot(allVersions, '/docs/services/shipping/1.0.0');
    const data = withSnapshotNodes(shared, snapshot.data.nodes);

    expect(shared.nodes['service:shipping:1.0.0']).toBeUndefined();
    expect(getStackForUrl('/docs/services/shipping/1.0.0', data).at(-1)?.key).toBe('service:shipping:1.0.0');
    expect(data.nodes['event:order-placed:1.0.0']).toEqual({ type: 'item', title: 'Order Placed' });
  });

  it('on the current version’s page, the shared data is used as it is', () => {
    const snapshot = buildSidebarSnapshot(allVersions, '/docs/services/shipping/latest');

    expect(withSnapshotNodes(shared, snapshot.data.nodes)).toBe(shared);
    expect(getStackForUrl('/docs/services/shipping/latest', shared).at(-1)?.key).toBe('service:shipping:2.0.0');
  });

  it('after going through several old versions, the entries of every page visited are kept', () => {
    const fromServicePage = buildSidebarSnapshot(allVersions, '/docs/services/shipping/1.0.0').data.nodes;
    const fromOtherPage = { 'event:order-placed:0.9.0': { type: 'item' as const, title: 'Order Placed (legacy)' } };
    const data = withSnapshotNodes(shared, { ...fromServicePage, ...fromOtherPage });

    expect(data.nodes['service:shipping:1.0.0']).toBeDefined();
    expect(data.nodes['event:order-placed:0.9.0']).toBeDefined();
  });
});

describe('getFavoriteHref', () => {
  const href = '/docs/events/order-created/0.6.0';

  it('opens the page of a favorite whose entry is not in the sidebar data, such as a previous version', () => {
    expect(getFavoriteHref({ href }, null)).toBe(href);
  });

  it('opens a favorite without children at its page', () => {
    expect(getFavoriteHref({ href }, { type: 'item', title: 'Order Created' })).toBe(href);
  });

  it('opens a favorite with children in the sidebar', () => {
    expect(
      getFavoriteHref({ href }, { type: 'item', title: 'Order Created', pages: ['event:order-created:0.6.0'] })
    ).toBeUndefined();
  });

  it('opens nothing directly for a favorite saved without a page', () => {
    expect(getFavoriteHref({}, null)).toBeUndefined();
  });
});
