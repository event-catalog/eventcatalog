import { afterEach, describe, expect, it, vi } from 'vitest';

const getCollection = vi.hoisted(() => vi.fn(async (_key: string) => []));
vi.mock('astro:content', () => ({ getCollection }));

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

describe('concurrent collection loads', () => {
  it('shares a pending load only for matching options', async () => {
    vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'false');
    const { getServices } = await import('../collections/services');
    const first = getServices();
    expect(getServices({ getAllVersions: true })).toBe(first);
    expect(getServices({ returnBody: true })).not.toBe(first);
    expect(getServices({ getAllVersions: false })).not.toBe(first);
    await Promise.all([first, getServices({ returnBody: true }), getServices({ getAllVersions: false })]);
    expect(getCollection.mock.calls.filter(([key]) => key === 'services')).toHaveLength(3);
  });

  it('retries a failed load instead of caching its rejection', async () => {
    vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'false');
    const { getAgents } = await import('../collections/agents');
    getCollection.mockRejectedValueOnce(new Error('read failed'));
    await expect(getAgents()).rejects.toThrow('read failed');
    expect(await getAgents()).toEqual([]);
  });

  it('shares the participant and channel reads across message kinds and hydration options', async () => {
    vi.stubEnv('DISABLE_EVENTCATALOG_CACHE', 'false');
    const { getEvents, getCommands } = await import('../collections/messages');
    const { getQueries } = await import('../collections/queries');
    await Promise.all([getEvents(), getCommands(), getQueries(), getEvents({ hydrateServices: false })]);
    for (const kind of ['agents', 'services', 'data-products', 'containers', 'channels']) {
      expect(getCollection.mock.calls.filter(([key]) => key === kind)).toHaveLength(1);
    }
  });
});
