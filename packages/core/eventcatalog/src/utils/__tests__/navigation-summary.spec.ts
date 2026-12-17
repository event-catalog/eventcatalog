import { afterEach, expect, it, vi } from 'vitest';
import { getNavigationSummary } from '../collections/navigation-summary';

const catalog = vi.hoisted(() => new Map<string, unknown[]>());
vi.mock('astro:content', () => ({ getCollection: async (key: string) => catalog.get(key) ?? [] }));

afterEach(() => {
  catalog.clear();
  vi.unstubAllEnvs();
});

const current = { data: {}, filePath: 'index.mdx' };
const archived = { data: {}, filePath: 'versioned/1.0.0/index.mdx' };

it('uses current versions for sidebar priority while preserving Discover counts', async () => {
  vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'true');
  catalog.set('domains', [archived]);
  catalog.set('systems', [archived]);
  catalog.set('services', [archived, { data: { externalSystem: true } }]);
  catalog.set('events', [current, archived]);
  const { counts, first } = await getNavigationSummary();
  expect(first).toBe('external-systems');
  expect(counts).toMatchObject({ domains: 0, systems: 0, services: 1, 'external-systems': 1, events: 2 });
  catalog.set('domains', [current, archived]);
  expect((await getNavigationSummary()).first).toBe('domains');
});

it('preserves data product version counts and handles catalogs with no Discover target', async () => {
  vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'true');
  expect((await getNavigationSummary()).first).toBeUndefined();
  catalog.set('data-products', [archived]);
  expect(await getNavigationSummary()).toMatchObject({ first: 'data-products', counts: { 'data-products': 1 } });
});
