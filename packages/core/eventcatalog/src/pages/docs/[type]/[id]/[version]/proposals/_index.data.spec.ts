import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Page } from './_index.data';

const mocks = vi.hoisted(() => ({
  domains: [] as any[],
  systems: [] as any[],
  proposals: [] as any[],
}));

vi.mock('@utils/feature', () => ({ isSSR: () => false }));
vi.mock('@utils/page-loaders/page-data-loader', () => ({
  pageDataLoader: {
    domains: async () => mocks.domains,
    systems: async () => mocks.systems,
  },
}));
vi.mock('@utils/collections/proposals', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/collections/proposals')>()),
  getProposals: async () => mocks.proposals,
}));

const owner = (collection: string, id: string, proposals?: Array<{ id: string; version?: string }>) => ({
  collection,
  data: { id, version: '1.0.0', proposals },
});

describe('Proposals routes', () => {
  beforeEach(() => {
    mocks.proposals = [{ collection: 'proposals', data: { id: 'split-orders', version: '0.1.0' } }];
    mocks.domains = [owner('domains', 'ordering', [{ id: 'split-orders' }]), owner('domains', 'payments')];
    mocks.systems = [owner('systems', 'search-system', [{ id: 'missing-proposal' }])];
  });

  it('gives a page to every domain and system that lists a proposal in the catalog, and none to the others', async () => {
    const paths = await Page.getStaticPaths();

    expect(paths.map(({ params }) => params)).toEqual([{ type: 'domains', id: 'ordering', version: '1.0.0' }]);
  });

  it('finds the domain on a server request', async () => {
    const data = await Page.getData({ params: { type: 'domains', id: 'ordering', version: '1.0.0' }, props: {} } as any);

    expect(data).toMatchObject({ collection: 'domains', data: { id: 'ordering' } });
  });

  it('returns not found for a domain without proposals, and for resource types without a Proposals page', async () => {
    await expect(Page.getData({ params: { type: 'domains', id: 'payments', version: '1.0.0' }, props: {} } as any)).resolves.toBeUndefined();
    await expect(Page.getData({ params: { type: 'services', id: 'ordering', version: '1.0.0' }, props: {} } as any)).resolves.toBeUndefined();
  });
});
