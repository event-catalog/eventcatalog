import type { ResourceGroup } from '@eventcatalog/sdk';
import type { CollectionEntry } from 'astro:content';
import { getLatestVersionInCollectionById } from '@utils/collections/util';
import { getAdrNodeKey, getAdrsForResource, type Adr, type AdrResource } from '@utils/collections/adrs';
import { resolveProposalPointers, type Proposal, type ProposalPointer } from '@utils/collections/proposals';
import { buildUrl } from '@utils/url-builder';
import {
  getGroupedResourceDocsByType,
  getResourceDocTypeLabel,
  type ResourceCollection,
  type ResourceDocEntry,
  type ResourceDocCategoryEntry,
} from '@utils/collections/resource-docs';

/**
 * A child reference can be:
 * - A string key (resolved from nodes map)
 * - An inline node definition
 */
export type ChildRef = string | NavNode;

/**
 * A navigation node (can be section or item)
 */
export type NavNode = {
  type: 'group' | 'item';
  title: string;
  collapseKey?: string; // Stable key used to persist collapse state for inline groups
  collapsible?: boolean; // Set to false to keep a group expanded regardless of its size
  collapsed?: boolean; // Explicit initial collapse state (from sidebar.json). Overrides size/collapsible heuristics.
  icon?: string; // Lucide icon name
  subtle?: boolean; // Render lightweight styling for nested subgroup headers
  leftIcon?: string; // Path to SVG icon shown on the left of the label
  href?: string; // URL (for leaf items)
  external?: boolean; // If true, the item will open in a new tab
  pages?: ChildRef[]; // Can mix keys and inline nodes
  visible?: boolean; // If false, hide this node (default: true)
  badge?: string; // Category badge shown in header (e.g., "Domain", "Service", "Message")
  summary?: string; // Short description of the item
  doc?: boolean; // A page of a resource's own documentation (a guide, a runbook): shown without an icon
};

/**
 * The flat navigation data structure
 */
export type NavigationData = {
  roots: ChildRef[]; // What to show at top level
  nodes: Record<string, NavNode | string>; // Flat map of nodes by key, strings are references to other keys (e.g., unversioned aliases)
};

export const uniqueBy = <T>(array: T[], key: keyof T): T[] => {
  const seen = new Set();
  return array.filter((item) => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

export type ResourceGroupContext = {
  agents?: CollectionEntry<'agents'>[];
  services: CollectionEntry<'services'>[];
  domains: CollectionEntry<'domains'>[];
  systems?: CollectionEntry<'systems'>[];
  events: CollectionEntry<'events'>[];
  commands: CollectionEntry<'commands'>[];
  queries: CollectionEntry<'queries'>[];
  flows: CollectionEntry<'flows'>[];
  channels?: CollectionEntry<'channels'>[];
  containers: CollectionEntry<'containers'>[];
  entities?: CollectionEntry<'entities'>[];
  dataProducts: CollectionEntry<'data-products'>[];
  ubiquitousLanguages?: CollectionEntry<'ubiquitousLanguages'>[];
  diagrams: CollectionEntry<'diagrams'>[];
  schemas?: CollectionEntry<'schemas'>[];
  adrs: Adr[];
  proposals?: Proposal[];
  users?: CollectionEntry<'users'>[];
  teams?: CollectionEntry<'teams'>[];
  resourceDocs: ResourceDocEntry[];
  resourceDocCategories: ResourceDocCategoryEntry[];
  /** `collection:id:version` of every resource with a Resources page (see getResourcesPageKeys). */
  resourcesPages?: Set<string>;
};

/** The Quick Reference link to a resource's Resources page, when it has one. */
export const buildResourcesLink = (
  context: Pick<ResourceGroupContext, 'resourcesPages'>,
  collection: string,
  id: string,
  version: string
) =>
  context.resourcesPages?.has(`${collection}:${id}:${version}`)
    ? { title: 'Resources', href: buildUrl(`/docs/${collection}/${id}/${version}/resources`) }
    : false;

/** The Quick Reference link to a domain's or system's Proposals page, when it lists proposals that are in the catalog. */
export const buildProposalsLink = (
  context: Pick<ResourceGroupContext, 'proposals'>,
  collection: 'domains' | 'systems',
  resource: { data: { id: string; version: string; proposals?: ProposalPointer[] } }
) =>
  resolveProposalPointers(resource.data.proposals, context.proposals ?? []).length > 0
    ? { title: 'Proposals', href: buildUrl(`/docs/${collection}/${resource.data.id}/${resource.data.version}/proposals`) }
    : false;

export const buildQuickReferenceSection = (items: { title: string; href: string }[]): NavNode => ({
  type: 'group',
  title: 'Quick Reference',
  icon: 'BookOpen',
  pages: items.map((item) => ({
    type: 'item',
    title: item.title,
    href: item.href,
  })),
});

/** A section linking to users and teams, e.g. a resource's owners or a decision record's decision makers. */
export const buildPeopleSection = (title: string, icon: string, people: any[]): NavNode | null => {
  if (people.length === 0) return null;
  return {
    type: 'group',
    title,
    icon,
    pages: people.map((person) => ({
      type: 'item',
      title: person?.data.name ?? '',
      href: buildUrl(`/docs/${person?.collection}/${person?.data.id}`),
    })),
  };
};

export const buildOwnersSection = (owners: any[]): NavNode | null => {
  const section = buildPeopleSection('Owners', 'Users', owners);
  return section && { ...section, visible: true };
};

/** Email, Slack and Microsoft Teams links for a team or user, when they have any. */
export const buildContactSection = (contact: {
  email?: string;
  slackDirectMessageUrl?: string;
  msTeamsDirectMessageUrl?: string;
}): NavNode | null => {
  // Same icons as the contact links on the team and user pages.
  const links: NavNode[] = [];
  const addLink = (title: string, href: string, icon: Pick<NavNode, 'icon' | 'leftIcon'>) =>
    links.push({ type: 'item', title, href, ...icon, external: true });

  if (contact.email) addLink('Email', `mailto:${contact.email}`, { icon: 'Mail' });
  if (contact.slackDirectMessageUrl) addLink('Slack', contact.slackDirectMessageUrl, { leftIcon: '/slack-icon.svg' });
  if (contact.msTeamsDirectMessageUrl) {
    addLink('Microsoft Teams', contact.msTeamsDirectMessageUrl, { leftIcon: '/icons/ms-teams.svg' });
  }
  if (links.length === 0) return null;

  return { type: 'group', title: 'Contact', icon: 'MessageCircle', pages: links };
};

const byAdrName = (a: Adr, b: Adr) => {
  const name = (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  if (name !== 0) return name;
  return a.data.id.localeCompare(b.data.id);
};

export const buildArchitectureDecisionsSection = (resource: AdrResource, adrs: Adr[]): NavNode | null => {
  const relatedAdrs = getAdrsForResource(resource, adrs);
  if (relatedAdrs.length === 0) return null;

  return {
    type: 'group',
    title: 'Decision Records',
    icon: 'ClipboardList',
    pages: [...relatedAdrs].sort(byAdrName).map(getAdrNodeKey),
  };
};

const isOwnersSection = (page: ChildRef) => typeof page !== 'string' && page.title === 'Owners';

const insertBeforeOwnersSection = (pages: ChildRef[], section: NavNode) => {
  const ownersSectionIndex = pages.findIndex(isOwnersSection);
  if (ownersSectionIndex === -1) return [...pages, section];

  return [...pages.slice(0, ownersSectionIndex), section, ...pages.slice(ownersSectionIndex)];
};

const getPagesForDecisionSection = (node: NavNode): ChildRef[] => {
  if (node.pages && node.pages.length > 0) return node.pages;
  if (!node.href) return [];

  return [
    {
      type: 'item',
      title: 'Overview',
      href: node.href,
    },
  ];
};

export const withArchitectureDecisionsSection = (node: NavNode, resource: AdrResource, adrs: Adr[]): NavNode => {
  const section = buildArchitectureDecisionsSection(resource, adrs);
  if (!section || !shouldRenderSideBarSection(resource, 'architectureDecisions')) return node;

  return {
    ...node,
    pages: insertBeforeOwnersSection(getPagesForDecisionSection(node), section),
  };
};

export const buildRepositorySection = (repository: { url: string; language: string }): NavNode | null => {
  if (!repository) return null;
  return {
    type: 'group',
    title: 'Code',
    icon: 'Code',
    pages: [
      {
        type: 'item',
        title: repository.url,
        href: repository.url,
      },
    ],
  };
};

export const buildAttachmentsSection = (attachments: any[]): NavNode | null => {
  if (!attachments) return null;
  return {
    type: 'group',
    title: 'Attachments',
    icon: 'File',
    pages: attachments.map((attachment) => ({
      type: 'item',
      title: attachment.title,
      href: attachment.url,
    })),
  };
};

export const buildResourceDocsSection = (
  collection: ResourceCollection,
  id: string,
  version: string,
  resourceDocs: ResourceDocEntry[],
  resourceDocCategories: ResourceDocCategoryEntry[],
  options: { includeVersionInUrl?: boolean } = {}
): NavNode | null => {
  const { includeVersionInUrl = true } = options;
  const docsForResource = resourceDocs.filter(
    (doc) => doc.data.resourceCollection === collection && doc.data.resourceId === id && doc.data.resourceVersion === version
  );

  if (docsForResource.length === 0) {
    return null;
  }

  const categoriesForResource = resourceDocCategories.filter(
    (category) =>
      category.data.resourceCollection === collection &&
      category.data.resourceId === id &&
      category.data.resourceVersion === version
  );

  const groupedDocs = getGroupedResourceDocsByType(docsForResource, {
    latestOnly: true,
    categories: categoriesForResource,
  });

  if (groupedDocs.length === 0) {
    return null;
  }

  return {
    type: 'group',
    title: 'Documentation',
    icon: 'BookText',
    pages: groupedDocs.map((group) => ({
      type: 'group',
      title: group.label || getResourceDocTypeLabel(group.type),
      subtle: true,
      pages: group.docs.map((doc) => ({
        type: 'item',
        doc: true,
        title: doc.data.title || doc.data.id,
        href: buildUrl(
          `/docs/${collection}/${id}${includeVersionInUrl ? `/${version}` : ''}/${encodeURIComponent(doc.data.type)}/${encodeURIComponent(doc.data.id)}`
        ),
      })),
    })),
  };
};

export const buildResourceGroupSections = (resourceGroups: ResourceGroup[], context: ResourceGroupContext) => {
  return resourceGroups.map((resourceGroup) => buildResourceGroupSection(resourceGroup, context));
};

const buildResourceGroupSection = (resourceGroup: ResourceGroup, context: ResourceGroupContext) => {
  // Only render resource groups that have a type
  const resourcesWithTypes = resourceGroup.items.filter((item) => item.type !== undefined);

  if (resourcesWithTypes.length === 0) {
    return null;
  }

  // If no version is provided, we need to get the latest version
  const resourcesWithVersions = resourcesWithTypes.map((item) => {
    let collection: any[] = [];
    const itemType = item.type as string;

    if (itemType === 'agent') collection = context.agents || [];
    else if (itemType === 'service') collection = context.services;
    else if (itemType === 'domain') collection = context.domains;
    else if (itemType === 'event') collection = context.events;
    else if (itemType === 'command') collection = context.commands;
    else if (itemType === 'query') collection = context.queries;
    else if (itemType === 'flow') collection = context.flows;
    else if (itemType === 'container') collection = context.containers;

    if (item.version === undefined || item.version === 'latest') {
      return { ...item, version: getLatestVersionInCollectionById(collection, item.id as string) };
    }
    return item;
  });

  return {
    type: 'group',
    title: resourceGroup.title,
    icon: 'Box',
    pages: resourcesWithVersions.map((item) => {
      const type = ['event', 'command', 'query'].includes(item.type as string) ? 'message' : item.type;
      return `${type}:${item.id}:${item.version}`;
    }),
  };
};

export const shouldRenderSideBarSection = (resource: any, section: string) => {
  if (!resource.data.detailsPanel) {
    return true;
  }
  return resource.data.detailsPanel[section]?.visible ?? true;
};

export const buildDiagramNavItems = (
  diagrams: Array<{ id: string; version?: string }> | undefined,
  allDiagrams: CollectionEntry<'diagrams'>[]
): NavNode[] => {
  if (!diagrams || diagrams.length === 0) return [];

  return diagrams.map((ref) => {
    const diagram = allDiagrams.find(
      (d) => d.data.id === ref.id && (ref.version === 'latest' || !ref.version || d.data.version === ref.version)
    );
    const version = diagram?.data.version || ref.version || 'latest';
    return {
      type: 'item' as const,
      title: diagram?.data.name || ref.id,
      href: buildUrl(`/diagrams/${ref.id}/${version}`),
    };
  });
};
