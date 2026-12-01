import { buildUrl } from '@utils/url-builder';
import { getAdrNodeKey, resolveAdrPointers } from '@utils/collections/adrs';
import { getProposalNodeKey, getProposalRelationships, type Proposal } from '@utils/collections/proposals';
import type { NavNode, ResourceGroupContext } from './shared';
import {
  buildAttachmentsSection,
  buildDiagramNavItems,
  buildOwnersSection,
  buildPeopleSection,
  buildQuickReferenceSection,
  buildRepositorySection,
  shouldRenderSideBarSection,
} from './shared';
import { resolveResourcePointerRefs } from './adr';
import { isChangelogEnabled } from '@utils/feature';
import { resolveSidebarPages, toCustomSidebarContext, type SidebarSpec } from '../custom-sidebar';

/**
 * Predefined sidebar sections for a proposal, keyed by the token users reference from
 * `sidebar.json` (e.g. `$impacts`). Each token is the kebab-cased title of the section as it
 * appears in the default sidebar.
 */
export type ProposalSectionKey =
  | 'quick-reference'
  | 'impacts'
  | 'decision-records'
  | 'diagrams'
  | 'supersedes'
  | 'superseded-by'
  | 'authors'
  | 'owners'
  | 'code'
  | 'attachments';

export type ProposalSections = Record<ProposalSectionKey, NavNode | NavNode[] | null>;

/** Order of sections in the default (generated) sidebar. */
export const DEFAULT_PROPOSAL_SECTION_ORDER: ProposalSectionKey[] = [
  'quick-reference',
  'impacts',
  'decision-records',
  'diagrams',
  'supersedes',
  'superseded-by',
  'authors',
  'owners',
  'code',
  'attachments',
];

export const buildProposalSections = (
  proposal: Proposal,
  owners: any[],
  authors: any[],
  context: ResourceGroupContext
): ProposalSections => {
  const impactRefs = resolveResourcePointerRefs(proposal.data.impacts, context);
  const decisions = resolveAdrPointers(proposal.data.decisions, context.adrs);
  const relationships = getProposalRelationships(proposal, context.proposals ?? []);
  const renderRelationships = shouldRenderSideBarSection(proposal, 'relationships');
  const diagramNavItems = buildDiagramNavItems(proposal.data.diagrams, context.diagrams);
  const hasAttachments = proposal.data.attachments && proposal.data.attachments.length > 0;

  return {
    'quick-reference': buildQuickReferenceSection(
      [
        { title: 'Overview', href: buildUrl(`/docs/proposals/${proposal.data.id}/${proposal.data.version}`) },
        isChangelogEnabled() &&
          shouldRenderSideBarSection(proposal, 'changelog') && {
            title: 'Changelog',
            href: buildUrl(`/docs/proposals/${proposal.data.id}/${proposal.data.version}/changelog`),
          },
      ].filter(Boolean) as { title: string; href: string }[]
    ),
    impacts:
      impactRefs.length > 0 && shouldRenderSideBarSection(proposal, 'impacts')
        ? { type: 'group', title: 'Impacts', icon: 'Target', pages: impactRefs }
        : null,
    'decision-records':
      decisions.length > 0 && shouldRenderSideBarSection(proposal, 'decisions')
        ? { type: 'group', title: 'Decision records', icon: 'ClipboardList', pages: decisions.map(getAdrNodeKey) }
        : null,
    diagrams:
      diagramNavItems.length > 0 && shouldRenderSideBarSection(proposal, 'diagrams')
        ? { type: 'group', title: 'Diagrams', icon: 'FileImage', pages: diagramNavItems }
        : null,
    supersedes:
      renderRelationships && relationships.supersedes.length > 0
        ? { type: 'group', title: 'Supersedes', icon: 'History', pages: relationships.supersedes.map(getProposalNodeKey) }
        : null,
    'superseded-by':
      renderRelationships && relationships.supersededBy.length > 0
        ? { type: 'group', title: 'Superseded by', icon: 'History', pages: relationships.supersededBy.map(getProposalNodeKey) }
        : null,
    authors: shouldRenderSideBarSection(proposal, 'authors') ? buildPeopleSection('Authors', 'PenLine', authors) : null,
    owners: owners.length > 0 && shouldRenderSideBarSection(proposal, 'owners') ? buildOwnersSection(owners) : null,
    code:
      proposal.data.repository && shouldRenderSideBarSection(proposal, 'repository')
        ? buildRepositorySection(proposal.data.repository as { url: string; language: string })
        : null,
    attachments: hasAttachments ? buildAttachmentsSection(proposal.data.attachments as any[]) : null,
  };
};

export type BuildProposalNodeOptions = {
  /** A parsed `sidebar.json` for this proposal. When present it replaces the generated sidebar. */
  sidebar?: SidebarSpec;
};

export const buildProposalNode = (
  proposal: Proposal,
  owners: any[],
  authors: any[],
  context: ResourceGroupContext,
  options: BuildProposalNodeOptions = {}
): NavNode => {
  const sections = buildProposalSections(proposal, owners, authors, context);

  const pages = resolveSidebarPages(sections, DEFAULT_PROPOSAL_SECTION_ORDER, {
    sidebar: options.sidebar,
    resource: { collection: 'proposals', id: proposal.data.id, version: proposal.data.version, entry: proposal },
    context: toCustomSidebarContext(context),
  });

  return {
    type: 'item',
    title: proposal.data.name,
    badge: 'Proposal',
    summary: proposal.data.summary,
    icon: 'Lightbulb',
    pages,
  };
};
