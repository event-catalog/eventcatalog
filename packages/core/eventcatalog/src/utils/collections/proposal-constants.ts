export const PROPOSAL_STATUS = {
  DRAFT: 'draft',
  IN_REVIEW: 'in-review',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
} as const;

export const PROPOSAL_STATUS_VALUES = [
  PROPOSAL_STATUS.DRAFT,
  PROPOSAL_STATUS.IN_REVIEW,
  PROPOSAL_STATUS.ACCEPTED,
  PROPOSAL_STATUS.REJECTED,
] as const;

export type ProposalStatus = (typeof PROPOSAL_STATUS)[keyof typeof PROPOSAL_STATUS];

export const proposalStatusBadgeColor: Record<ProposalStatus, string> = {
  [PROPOSAL_STATUS.DRAFT]: 'gray',
  [PROPOSAL_STATUS.IN_REVIEW]: 'amber',
  [PROPOSAL_STATUS.ACCEPTED]: 'green',
  [PROPOSAL_STATUS.REJECTED]: 'red',
};

export const isProposalCollection = (collection: string | undefined): collection is 'proposals' => collection === 'proposals';

/** e.g. `in-review` → "In Review" */
export const formatProposalStatus = (status: ProposalStatus) =>
  status
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const createProposalStatusBadge = (status: ProposalStatus) => ({
  content: formatProposalStatus(status),
  backgroundColor: proposalStatusBadgeColor[status],
  textColor: proposalStatusBadgeColor[status],
});
