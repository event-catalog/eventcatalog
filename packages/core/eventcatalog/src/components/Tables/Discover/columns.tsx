import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { ArrowDownIcon, ArrowTopRightOnSquareIcon, ArrowUpIcon } from '@heroicons/react/24/outline';
import { buildUrl } from '@utils/url-builder';
import { getColorAndIconForCollection } from '@utils/collections/icons';
import { tailwind500RgbByColor, type CollectionColor } from '@utils/collection-colors';
import { getResourceReferenceColors } from '@utils/resource-reference-colors';
import { getBadgeHref, getBadgeTint } from '@utils/badge-styles';
import { isIconPath, resolveIconUrl } from '@utils/icon';
import type { DiscoverTableData, CollectionType } from './DiscoverTable';
import type { TableConfiguration } from '@types';
import { formatAdrDate, isAdrCollection } from '@utils/collections/adr-constants';
import { isProposalCollection } from '@utils/collections/proposal-constants';
import { CornerDownRight } from 'lucide-react';
import { RowActionsMenu } from '../RowActionsMenu';

// A type's icon in its colour, softened as the docs' resource references are (mixed with the text colour, by how much
// the theme keeps), so a column of icons doesn't read as bright dots
const softTypeColor = (color: string) => {
  const rgb = tailwind500RgbByColor[color as CollectionColor];
  return rgb ? { color: getResourceReferenceColors(rgb)['--ec-resource-ref-color'] } : undefined;
};

// A small square mono pill (a version, "Subdomain"), as elsewhere in the catalog
const MONO_PILL =
  'rounded-[4px] border border-[rgb(var(--ec-page-border))] px-1.5 font-mono text-[10px] leading-[18px] text-[rgb(var(--ec-page-text-muted))]';

// An empty cell
const EmptyCell = () => <span className="text-xs text-[rgb(var(--ec-page-text-muted))] opacity-60">—</span>;

const columnHelper = createColumnHelper<DiscoverTableData>();

const getAgentProviderIconUrls = (provider?: string) => {
  if (!provider) return null;
  const providerIconName = provider
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

  const hasThemedIcon = ['openai', 'anthropic'].includes(providerIconName);

  return hasThemedIcon
    ? {
        light: resolveIconUrl(`/icons/agent/${providerIconName}-light.svg`),
        dark: resolveIconUrl(`/icons/agent/${providerIconName}-dark.svg`),
      }
    : {
        default: resolveIconUrl(`/icons/agent/${providerIconName}.svg`),
      };
};

const AgentProviderIcon = ({ provider, className }: { provider: string; className: string }) => {
  const providerIconUrls = getAgentProviderIconUrls(provider);
  if (!providerIconUrls) return null;

  if ('light' in providerIconUrls && 'dark' in providerIconUrls) {
    return (
      <>
        <img src={providerIconUrls.light} alt="" className={`${className} dark:hidden`} loading="lazy" />
        <img src={providerIconUrls.dark} alt="" className={`hidden ${className} dark:inline-block`} loading="lazy" />
      </>
    );
  }

  return <img src={providerIconUrls.default} alt="" className={className} loading="lazy" />;
};

// Badge cell component (proper React component to use hooks)
const BadgesCell = ({
  badges,
}: {
  badges: Array<{ content: string; backgroundColor?: string; textColor?: string; url?: string; iconSvg?: string }>;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!badges || badges.length === 0) return <EmptyCell />;

  const visibleItems = isExpanded ? badges : badges.slice(0, 3);
  const hiddenCount = badges.length - 3;

  return (
    <div className="flex flex-col gap-1 items-start">
      {visibleItems.map((badge, index) => {
        const href = getBadgeHref(badge);
        // Neutral and outlined, with its icon (if it has one) or a dot in the badge's colour, as on the resource's page
        const className =
          'inline-flex max-w-[160px] items-center gap-1.5 rounded-[5px] border border-[rgb(var(--ec-page-border))] bg-transparent px-1.5 py-0.5 text-[11px] font-normal text-[rgb(var(--ec-page-text))]';
        const tint = getBadgeTint(badge);
        const dot = badge.iconSvg ? (
          // Our own icons (a Heroicon or a protocol's), rendered on the server: not markup from the catalog's content
          <span
            aria-hidden="true"
            className="flex h-3 w-3 shrink-0 items-center justify-center [&_svg]:h-3 [&_svg]:w-3"
            style={{ color: tint ?? 'rgb(var(--ec-page-text-muted))' }}
            dangerouslySetInnerHTML={{ __html: badge.iconSvg }}
          />
        ) : tint ? (
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: tint }} />
        ) : null;

        return href ? (
          <a
            key={`${badge.content}-${index}`}
            href={href}
            className={`${className} transition-colors hover:bg-[rgb(var(--ec-page-text)/0.04)]`}
            title={badge.content}
          >
            {dot}
            <span className="truncate">{badge.content}</span>
            <ArrowTopRightOnSquareIcon className="ml-1 h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
          </a>
        ) : (
          <span key={`${badge.content}-${index}`} className={className} title={badge.content}>
            {dot}
            <span className="truncate">{badge.content}</span>
          </span>
        );
      })}
      {hiddenCount > 0 && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))] hover:underline"
        >
          {isExpanded ? 'less' : `+${hiddenCount}`}
        </button>
      )}
    </div>
  );
};

// Shared badge column
const createBadgesColumn = (tableConfiguration: TableConfiguration) =>
  columnHelper.accessor((row) => row.data.badges, {
    id: 'badges',
    header: () => <span>{tableConfiguration?.columns?.badges?.label || 'Badges'}</span>,
    enableSorting: false,
    cell: (info) => <BadgesCell badges={info.getValue() || []} />,
    meta: {
      showFilter: false,
    },
  });

const ResourceNameCell = ({ item }: { item: DiscoverTableData }) => {
  const isLatestVersion = item.data.version === item.data.latestVersion;
  const { color, Icon } = getColorAndIconForCollection(item.collection);
  const resourceIcon = item.data.icon;
  const resourceIconUrl = isIconPath(resourceIcon) ? resolveIconUrl(resourceIcon) : null;
  const isDomain = item.collection === 'domains';
  const subdomains = isDomain ? item.data.domains || [] : [];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <a
        href={buildUrl(`/docs/${item.collection}/${item.data.id}/${item.data.version}`)}
        className="group inline-flex items-center gap-2.5"
      >
        {resourceIconUrl ? (
          <img src={resourceIconUrl} alt="" className="h-5 w-5 flex-shrink-0 rounded-sm object-contain" />
        ) : (
          <Icon className="h-4 w-4 flex-shrink-0 text-[rgb(var(--ec-icon-color))]" style={softTypeColor(color)} />
        )}
        <span className="text-[13px] font-medium text-[rgb(var(--ec-page-text))] group-hover:underline group-hover:underline-offset-2">
          {item.data.name}
        </span>
        {!isLatestVersion && <span className={MONO_PILL}>v{item.data.version}</span>}
        {item.isSubdomain && <span className={`${MONO_PILL} uppercase tracking-[0.04em]`}>Subdomain</span>}
      </a>

      {subdomains.length > 0 && (
        <div className="flex flex-col gap-1 pl-6">
          {subdomains.map((domain: any) => (
            <a
              key={`${domain.data.id}-${domain.data.version}`}
              href={buildUrl(`/docs/${domain.collection || 'domains'}/${domain.data.id}/${domain.data.version}`)}
              className="group/subdomain inline-flex w-fit items-center gap-1.5 text-xs text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))]"
            >
              <CornerDownRight className="h-3.5 w-3.5 flex-shrink-0 text-[rgb(var(--ec-page-text-muted)/0.6)]" />
              <span className="text-[rgb(var(--ec-page-text-muted))] group-hover/subdomain:text-[rgb(var(--ec-page-text))]">
                {domain.data.name}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};

// Discover keys favorites as `${collection}-${id}-${version}`; keep that so existing favorites still match.
const DiscoverRowActions = ({ item, collectionType }: { item: DiscoverTableData; collectionType: CollectionType }) => {
  const badge =
    collectionType === 'external-systems'
      ? 'External System'
      : collectionType.charAt(0).toUpperCase() + collectionType.slice(1, -1);
  return (
    <RowActionsMenu
      title={item.data.name}
      href={buildUrl(`/docs/${item.collection}/${item.data.id}/${item.data.version}`)}
      visualiserHref={
        isAdrCollection(item.collection) || isProposalCollection(item.collection)
          ? undefined
          : buildUrl(`/visualiser/${item.collection}/${item.data.id}/${item.data.version}`)
      }
      favorite={{ nodeKey: `${item.collection}-${item.data.id}-${item.data.version}`, badge }}
    />
  );
};

// Shared actions column
const createActionsColumn = (collectionType: CollectionType, tableConfiguration: TableConfiguration) =>
  columnHelper.accessor('data.name', {
    id: 'actions',
    header: () => <span></span>,
    enableSorting: false,
    cell: (info) => {
      const item = info.row.original;
      return <DiscoverRowActions item={item} collectionType={collectionType} />;
    },
    meta: {
      showFilter: false,
    },
  });

// Shared summary column
const createSummaryColumn = (tableConfiguration: TableConfiguration) =>
  columnHelper.accessor('data.summary', {
    id: 'summary',
    header: () => <span>{tableConfiguration?.columns?.summary?.label || 'Summary'}</span>,
    cell: (info) => {
      const summary = info.renderValue() as string;
      const isDraft = info.row.original.data.draft;
      const displayText = `${summary || ''}${isDraft ? ' (Draft)' : ''}`;
      return (
        <span className="line-clamp-2 text-[13px] leading-5 text-[rgb(var(--ec-page-text-muted))]" title={displayText}>
          {displayText}
        </span>
      );
    },
    meta: {
      showFilter: false,
      className: 'max-w-md',
    },
  });

// Collection list cell renderer (for producers, consumers, services, etc.)
const CollectionListCell = ({
  items,
  emptyText = '—',
  maxVisible = 3,
}: {
  items: Array<{ collection: string; data: { id: string; name: string; version: string } }> | undefined;
  emptyText?: string;
  maxVisible?: number;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const itemsWithIcons = useMemo(
    () =>
      items?.map((item) => ({
        ...item,
        ...getColorAndIconForCollection(item.collection),
      })) || [],
    [items]
  );

  if (!items || items.length === 0)
    return <span className="text-xs text-[rgb(var(--ec-page-text-muted))] opacity-60">{emptyText}</span>;

  const visibleItems = isExpanded ? itemsWithIcons : itemsWithIcons.slice(0, maxVisible);
  const hiddenCount = itemsWithIcons.length - maxVisible;

  return (
    <div className="flex flex-col gap-1">
      {visibleItems.map((item, index: number) => (
        <a
          key={`${item.data.id}-${index}`}
          href={buildUrl(`/docs/${item.collection}/${item.data.id}/${item.data.version}`)}
          className="group inline-flex items-center gap-1.5 text-[13px] text-[rgb(var(--ec-page-text-muted))] transition-colors hover:text-[rgb(var(--ec-page-text))]"
        >
          <item.Icon className="h-3.5 w-3.5 flex-shrink-0 text-[rgb(var(--ec-icon-color))]" style={softTypeColor(item.color)} />
          <span className="truncate max-w-[120px]" title={item.data.name}>
            {item.data.name}
          </span>
        </a>
      ))}
      {hiddenCount > 0 && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))] hover:underline text-left"
        >
          {isExpanded ? 'Show less' : `+${hiddenCount} more`}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// AGENT COLUMNS
// ============================================================================
export const getAgentColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Agent'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor((row) => row.data.model?.provider, {
    id: 'provider',
    header: () => <span>{tableConfiguration?.columns?.provider?.label || 'Provider'}</span>,
    cell: (info) => {
      const provider = info.getValue() as string | undefined;
      if (!provider) return <EmptyCell />;
      return (
        <span className="inline-flex items-center gap-2" title={provider} aria-label={provider}>
          <AgentProviderIcon provider={provider} className="h-3 w-3 flex-shrink-0 rounded-sm object-contain" />
          <span className="text-[13px] text-[rgb(var(--ec-page-text))]">{provider}</span>
        </span>
      );
    },
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.model', {
    id: 'model',
    header: () => <span>{tableConfiguration?.columns?.model?.label || 'Model'}</span>,
    cell: (info) => {
      const model = info.getValue() as any;
      if (!model?.name) return <EmptyCell />;
      return (
        <div className="flex flex-col gap-0.5 text-[13px]">
          <span className="font-medium text-[rgb(var(--ec-page-text))]">{model.name}</span>
        </div>
      );
    },
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.receives', {
    id: 'receives',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowDownIcon className="w-3.5 h-3.5" />
        Receives
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.sends', {
    id: 'sends',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowUpIcon className="w-3.5 h-3.5" />
        Sends
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('agents', tableConfiguration),
];

// ============================================================================
// ADR COLUMNS
// ============================================================================
// Status and date columns, shared by decision records and proposals
const createStatusAndDateColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.statusBadge', {
    id: 'status',
    header: () => <span>{tableConfiguration?.columns?.status?.label || 'Status'}</span>,
    enableSorting: false,
    cell: (info) => {
      const badge = info.getValue();
      if (!badge) return <EmptyCell />;
      return <BadgesCell badges={[badge]} />;
    },
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.date', {
    id: 'date',
    header: () => <span>{tableConfiguration?.columns?.date?.label || 'Date'}</span>,
    sortingFn: (rowA, rowB) => {
      const left = rowA.original.data.date ? new Date(rowA.original.data.date).getTime() : 0;
      const right = rowB.original.data.date ? new Date(rowB.original.data.date).getTime() : 0;
      return left - right;
    },
    cell: (info) => {
      const date = info.getValue();
      if (!date) return <EmptyCell />;
      return <span className="text-[0.8rem] text-[rgb(var(--ec-page-text))]">{formatAdrDate(new Date(date))}</span>;
    },
    meta: {
      showFilter: false,
    },
  }),
];

export const getAdrColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Decision record'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  ...createStatusAndDateColumns(tableConfiguration),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('adrs', tableConfiguration),
];

// ============================================================================
// PROPOSAL COLUMNS
// ============================================================================
export const getProposalColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Proposal'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  ...createStatusAndDateColumns(tableConfiguration),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('proposals', tableConfiguration),
];

// ============================================================================
// EVENT COLUMNS
// ============================================================================
export const getEventColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Event'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.producers', {
    id: 'producers',
    header: () => <span>Producers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.consumers', {
    id: 'consumers',
    header: () => <span>Consumers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('events', tableConfiguration),
];

// ============================================================================
// COMMAND COLUMNS
// ============================================================================
export const getCommandColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Command'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.producers', {
    id: 'producers',
    header: () => <span>Producers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.consumers', {
    id: 'consumers',
    header: () => <span>Consumers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('commands', tableConfiguration),
];

// ============================================================================
// QUERY COLUMNS
// ============================================================================
export const getQueryColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Query'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.producers', {
    id: 'producers',
    header: () => <span>Producers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.consumers', {
    id: 'consumers',
    header: () => <span>Consumers</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('queries', tableConfiguration),
];

// ============================================================================
// SERVICE COLUMNS
// ============================================================================
export const getServiceColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Service'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.receives', {
    id: 'receives',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowDownIcon className="w-3.5 h-3.5" />
        Receives
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.sends', {
    id: 'sends',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowUpIcon className="w-3.5 h-3.5" />
        Sends
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('services', tableConfiguration),
];

// ============================================================================
// DOMAIN COLUMNS
// ============================================================================
export const getDomainColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Domain'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.services', {
    id: 'services',
    header: () => <span>Services</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.agents', {
    id: 'agents',
    header: () => <span>Agents</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('domains', tableConfiguration),
];

// ============================================================================
// SYSTEM COLUMNS
// ============================================================================
export const getSystemColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'System'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.services', {
    id: 'services',
    header: () => <span>Services</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.flows', {
    id: 'flows',
    header: () => <span>Flows</span>,
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('systems', tableConfiguration),
];

// ============================================================================
// FLOW COLUMNS
// ============================================================================
export const getFlowColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Flow'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('flows', tableConfiguration),
];

// ============================================================================
// CONTAINER (DATA) COLUMNS
// ============================================================================
export const getContainerColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Data'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.servicesThatWriteToContainer', {
    id: 'writes',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowDownIcon className="w-3.5 h-3.5" />
        Writes
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.servicesThatReadFromContainer', {
    id: 'reads',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowUpIcon className="w-3.5 h-3.5" />
        Reads
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('containers', tableConfiguration),
];

// ============================================================================
// DATA PRODUCT COLUMNS
// ============================================================================
export const getDataProductColumns = (tableConfiguration: TableConfiguration) => [
  columnHelper.accessor('data.name', {
    id: 'name',
    header: () => <span>{tableConfiguration?.columns?.name?.label || 'Data Product'}</span>,
    cell: (info) => <ResourceNameCell item={info.row.original} />,
    meta: {
      filterVariant: 'name',
    },
  }),
  createSummaryColumn(tableConfiguration),
  columnHelper.accessor('data.inputs', {
    id: 'inputs',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowDownIcon className="w-3.5 h-3.5" />
        Inputs
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  columnHelper.accessor('data.outputs', {
    id: 'outputs',
    header: () => (
      <span className="flex items-center gap-1">
        <ArrowUpIcon className="w-3.5 h-3.5" />
        Outputs
      </span>
    ),
    cell: (info) => <CollectionListCell items={info.getValue()} />,
    meta: {
      showFilter: false,
    },
  }),
  createBadgesColumn(tableConfiguration),
  createActionsColumn('data-products', tableConfiguration),
];

// ============================================================================
// COLUMN GETTER BY COLLECTION TYPE
// ============================================================================
export const getDiscoverColumns = (collectionType: CollectionType, tableConfiguration: TableConfiguration) => {
  switch (collectionType) {
    case 'agents':
      return getAgentColumns(tableConfiguration);
    case 'adrs':
      return getAdrColumns(tableConfiguration);
    case 'proposals':
      return getProposalColumns(tableConfiguration);
    case 'events':
      return getEventColumns(tableConfiguration);
    case 'commands':
      return getCommandColumns(tableConfiguration);
    case 'queries':
      return getQueryColumns(tableConfiguration);
    case 'services':
    case 'external-systems':
      return getServiceColumns(tableConfiguration);
    case 'domains':
      return getDomainColumns(tableConfiguration);
    case 'systems':
      return getSystemColumns(tableConfiguration);
    case 'flows':
      return getFlowColumns(tableConfiguration);
    case 'containers':
      return getContainerColumns(tableConfiguration);
    case 'data-products':
      return getDataProductColumns(tableConfiguration);
    default:
      return [];
  }
};
