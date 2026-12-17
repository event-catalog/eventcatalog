import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCollection } from 'astro:content';

vi.mock('astro:content', () => ({ getCollection: vi.fn(async () => []) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  vi.resetModules();
});

describe('empty collection caching', () => {
  it.each([
    ['adrs', async () => (await import('../collections/adrs')).getAdrs()],
    ['agents', async () => (await import('../collections/agents')).getAgents()],
    ['channels', async () => (await import('../collections/channels')).getChannels()],
    ['commands', async () => (await import('../collections/commands')).getCommands()],
    ['containers', async () => (await import('../collections/containers')).getContainers()],
    ['data-products', async () => (await import('../collections/data-products')).getDataProducts()],
    ['diagrams', async () => (await import('../collections/diagrams')).getDiagrams()],
    ['domains', async () => (await import('../collections/domains')).getDomains()],
    ['entities', async () => (await import('../collections/entities')).getEntities()],
    ['events', async () => (await import('../collections/events')).getEvents()],
    ['flows', async () => (await import('../collections/flows')).getFlows()],
    ['proposals', async () => (await import('../collections/proposals')).getProposals()],
    ['queries', async () => (await import('../collections/queries')).getQueries()],
    ['services', async () => (await import('../collections/services')).getServices()],
    ['systems', async () => (await import('../collections/systems')).getSystems()],
  ] as const)('reuses empty %s without reading collections again', async (_, load) => {
    vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'false');
    expect(await load()).toEqual([]);
    expect(getCollection).toHaveBeenCalled();
    vi.clearAllMocks();
    expect(await load()).toEqual([]);
    expect(getCollection).not.toHaveBeenCalled();
  });

  it('reads again when caching is disabled', async () => {
    vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'true');
    const { getAgents } = await import('../collections/agents');
    await getAgents();
    vi.clearAllMocks();
    await getAgents();
    expect(getCollection).toHaveBeenCalledWith('agents');
  });
});
