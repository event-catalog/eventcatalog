import { getCollection, type CollectionEntry } from 'astro:content';
import { createVersionedMap, findInMap, versionMatches, isArchivedVersion } from '@utils/collections/util';
export {
  PROPOSAL_STATUS,
  PROPOSAL_STATUS_VALUES,
  createProposalStatusBadge,
  formatProposalStatus,
  isProposalCollection,
  type ProposalStatus,
} from './proposal-constants';

const CACHE_ENABLED = process.env.DISABLE_EVENTCATALOG_CACHE !== 'true';

export type Proposal = CollectionEntry<'proposals'>;

interface Props {
  getAllVersions?: boolean;
  returnBody?: boolean;
}

let memoryCache: Record<string, Proposal[]> = {};

export const getProposals = async ({ getAllVersions = true, returnBody = false }: Props = {}): Promise<Proposal[]> => {
  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${returnBody ? 'withBody' : 'noBody'}`;

  if (memoryCache[cacheKey] && memoryCache[cacheKey].length > 0 && CACHE_ENABLED) {
    return memoryCache[cacheKey];
  }

  const allProposals = await getCollection('proposals');
  const proposalMap = createVersionedMap(allProposals);

  const targetProposals = allProposals.filter((proposal) => getAllVersions || !isArchivedVersion(proposal.filePath));

  const processedProposals = targetProposals.map((proposal) => {
    const versions = proposalMap.get(proposal.data.id) || [];

    return {
      ...proposal,
      data: {
        ...proposal.data,
        versions: versions.map((entry) => entry.data.version),
        latestVersion: versions[0]?.data.version || proposal.data.version,
      },
      body: returnBody ? proposal.body : undefined,
    };
  });

  // Newest first; proposals without a date go last, then by name
  processedProposals.sort((a, b) => {
    const dateCompare = Number(b.data.date ?? 0) - Number(a.data.date ?? 0);
    if (dateCompare !== 0) return dateCompare;
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  memoryCache[cacheKey] = processedProposals;

  return processedProposals;
};

export const getProposalNodeKey = (proposal: Proposal) => `proposal:${proposal.data.id}:${proposal.data.version}`;

export const getProposalAliasNodeKey = (proposal: Proposal) => `proposal:${proposal.data.id}`;

export type ProposalPointer = { id: string; version?: string };

/** The proposals a list of `{ id, version }` pointers points at, each once (pointers to missing proposals are dropped). */
export const resolveProposalPointers = (pointers: ProposalPointer[] | undefined, proposals: Proposal[]): Proposal[] => {
  if (!pointers || pointers.length === 0) return [];

  const proposalMap = createVersionedMap(proposals);
  const resolved = pointers
    .map((pointer) => findInMap(proposalMap, pointer.id, pointer.version))
    .filter((proposal): proposal is Proposal => !!proposal);

  return [...new Map(resolved.map((proposal) => [`${proposal.data.id}:${proposal.data.version}`, proposal])).values()];
};

/** Collections that can list the proposals that belong to them (`proposals:` in their frontmatter). */
export const PROPOSAL_OWNER_COLLECTIONS = ['domains', 'systems'] as const;
export type ProposalOwnerCollection = (typeof PROPOSAL_OWNER_COLLECTIONS)[number];

/** Whether a pointer points at this version of a proposal (a pointer without a version points at every version). */
const pointsAt = (pointer: ProposalPointer, proposal: Proposal) =>
  pointer.id === proposal.data.id &&
  (!pointer.version || pointer.version === 'latest' || versionMatches(proposal.data.version, pointer.version));

/**
 * The proposals this one supersedes, and the ones that supersede it. "Superseded by" also includes every proposal
 * whose `supersedes` points at this one, so the link only has to be written on one side.
 */
export const getProposalRelationships = (proposal: Proposal, proposals: Proposal[]) => {
  const explicitSupersededBy = resolveProposalPointers(proposal.data.supersededBy, proposals);
  const derivedSupersededBy = proposals.filter((candidate) =>
    (candidate.data.supersedes || []).some((pointer) => pointsAt(pointer, proposal))
  );

  const isOtherProposal = (other: Proposal) => other.data.id !== proposal.data.id;
  const unique = (list: Proposal[]) => [
    ...new Map(list.filter(isOtherProposal).map((other) => [`${other.data.id}:${other.data.version}`, other])).values(),
  ];

  return {
    supersedes: unique(resolveProposalPointers(proposal.data.supersedes, proposals)),
    supersededBy: unique([...explicitSupersededBy, ...derivedSupersededBy]),
  };
};
