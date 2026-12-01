import type { CollectionKey } from 'astro:content';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const createProposal = (id: string, version: string, data: Record<string, unknown> = {}, versioned = false) => ({
  id: `${id}-${version}`,
  collection: 'proposals',
  filePath: versioned ? `proposals/${id}/versioned/${version}/index.mdx` : `proposals/${id}/index.mdx`,
  data: { id, name: id, version, status: 'draft', ...data },
});

const mockProposals: any[] = [];

vi.mock('astro:content', async (importOriginal) => ({
  ...(await importOriginal<typeof import('astro:content')>()),
  getCollection: (key: CollectionKey) => Promise.resolve(key === 'proposals' ? mockProposals : []),
}));

describe('getProposals', () => {
  beforeEach(() => {
    vi.resetModules();
    mockProposals.length = 0;
  });

  const load = async (options?: { getAllVersions?: boolean }) => {
    const { getProposals } = await import('@utils/collections/proposals');
    return getProposals(options);
  };

  it('lists proposals newest first, and proposals without a date after the dated ones, by name', async () => {
    mockProposals.push(
      createProposal('undated-zebra', '1.0.0'),
      createProposal('older', '1.0.0', { date: new Date('2026-01-01') }),
      createProposal('undated-apple', '1.0.0'),
      createProposal('newer', '1.0.0', { date: new Date('2026-06-01') })
    );

    const proposals = await load();

    expect(proposals.map((proposal) => proposal.data.id)).toEqual(['newer', 'older', 'undated-apple', 'undated-zebra']);
  });

  it('leaves out previous versions of a proposal when only the current versions are asked for', async () => {
    mockProposals.push(createProposal('split-orders', '0.2.0'), createProposal('split-orders', '0.1.0', {}, true));

    const proposals = await load({ getAllVersions: false });

    expect(proposals.map((proposal) => proposal.data.version)).toEqual(['0.2.0']);
  });

  it('gives every version of a proposal its list of versions and the latest version', async () => {
    mockProposals.push(createProposal('split-orders', '0.2.0'), createProposal('split-orders', '0.1.0', {}, true));

    const proposals = await load();

    expect(proposals).toHaveLength(2);
    for (const proposal of proposals) {
      expect(proposal.data.latestVersion).toBe('0.2.0');
      expect(proposal.data.versions).toEqual(['0.2.0', '0.1.0']);
    }
  });
});

describe('resolveProposalPointers', () => {
  const load = async () => (await import('@utils/collections/proposals')).resolveProposalPointers;
  const proposals = [
    createProposal('split-orders', '0.2.0'),
    createProposal('split-orders', '0.1.0'),
    createProposal('search', '1.0.0'),
  ];

  it('resolves a pointer without a version to the latest version of the proposal', async () => {
    const resolve = await load();

    expect(resolve([{ id: 'split-orders' }], proposals as any).map((proposal) => proposal.data.version)).toEqual(['0.2.0']);
  });

  it('resolves a pointer with a version to that version of the proposal', async () => {
    const resolve = await load();

    expect(
      resolve([{ id: 'split-orders', version: '0.1.0' }], proposals as any).map((proposal) => proposal.data.version)
    ).toEqual(['0.1.0']);
  });

  it('drops pointers to proposals that are not in the catalog, and lists each proposal once', async () => {
    const resolve = await load();

    const resolved = resolve([{ id: 'search' }, { id: 'missing' }, { id: 'search', version: '1.0.0' }], proposals as any);

    expect(resolved.map((proposal) => proposal.data.id)).toEqual(['search']);
  });
});

describe('getProposalRelationships', () => {
  const load = async () => (await import('@utils/collections/proposals')).getProposalRelationships;

  it('lists the proposals a proposal supersedes', async () => {
    const getRelationships = await load();
    const hourly = createProposal('hourly-reindex', '1.0.0');
    const realTime = createProposal('real-time-indexing', '1.0.0', { supersedes: [{ id: 'hourly-reindex' }] });

    const { supersedes } = getRelationships(realTime as any, [hourly, realTime] as any);

    expect(supersedes.map((proposal) => proposal.data.id)).toEqual(['hourly-reindex']);
  });

  it('a proposal is superseded by every proposal that says it supersedes it, without saying so itself', async () => {
    const getRelationships = await load();
    const hourly = createProposal('hourly-reindex', '1.0.0');
    const realTime = createProposal('real-time-indexing', '1.0.0', { supersedes: [{ id: 'hourly-reindex' }] });

    const { supersededBy } = getRelationships(hourly as any, [hourly, realTime] as any);

    expect(supersededBy.map((proposal) => proposal.data.id)).toEqual(['real-time-indexing']);
  });

  it('lists a proposal once when the link is written on both sides', async () => {
    const getRelationships = await load();
    const hourly = createProposal('hourly-reindex', '1.0.0', { supersededBy: [{ id: 'real-time-indexing' }] });
    const realTime = createProposal('real-time-indexing', '1.0.0', { supersedes: [{ id: 'hourly-reindex' }] });

    const { supersededBy } = getRelationships(hourly as any, [hourly, realTime] as any);

    expect(supersededBy.map((proposal) => proposal.data.id)).toEqual(['real-time-indexing']);
  });

  it('is not superseded by a proposal that supersedes a different version of it', async () => {
    const getRelationships = await load();
    const hourly = createProposal('hourly-reindex', '2.0.0');
    const realTime = createProposal('real-time-indexing', '1.0.0', { supersedes: [{ id: 'hourly-reindex', version: '1.0.0' }] });

    const { supersededBy } = getRelationships(hourly as any, [hourly, realTime] as any);

    expect(supersededBy).toEqual([]);
  });
});
