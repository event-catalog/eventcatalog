import {
  flexRender,
  getCoreRowModel,
  getFacetedMinMaxValues,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, RotateCcw, SearchX, X, Search, Users } from 'lucide-react';
import { UserIcon } from '@heroicons/react/24/outline';
import { useEffect, useMemo, useState } from 'react';
import type { TableConfiguration } from '@types';
import { isSameVersion } from '@utils/collections/version-compare';
import { resolveIconUrl } from '@utils/icon';
import { FilterDropdown, CheckboxItem } from './FilterComponents';
import { getDiscoverColumns } from './columns';
import { TablePagination, useStoredPageSize } from '../TablePagination';
import { formatAdrStatus, type AdrStatus } from '@utils/collections/adr-constants';
import { formatProposalStatus, type ProposalStatus } from '@utils/collections/proposal-constants';
import { buildDiscoverFilterSearch, filterKnownValues, parseDiscoverFilterSearch } from './url-filters';

export type CollectionType =
  | 'agents'
  | 'events'
  | 'commands'
  | 'queries'
  | 'adrs'
  | 'proposals'
  | 'services'
  | 'external-systems'
  | 'domains'
  | 'systems'
  | 'flows'
  | 'containers'
  | 'data-products';

export interface DiscoverTableData {
  collection: string;
  domains?: Array<{ id: string; name: string; version: string }>;
  owners?: Array<{ id: string; name: string; type?: 'user' | 'team' }>;
  hasSpecifications?: boolean;
  hasOwners?: boolean;
  hasRepository?: boolean;
  isDeprecated?: boolean;
  hasDataDependencies?: boolean;
  hasTools?: boolean;
  hasModel?: boolean;
  hasAppliesTo?: boolean;
  hasDecisionMakers?: boolean;
  hasAuthors?: boolean;
  hasImpacts?: boolean;
  hasDecisions?: boolean;
  hasInputs?: boolean;
  hasOutputs?: boolean;
  hasServices?: boolean;
  hasFlows?: boolean;
  isSubdomain?: boolean;
  parentDomains?: Array<{ id: string; name: string; version: string }>;
  data: {
    id: string;
    name: string;
    summary?: string;
    icon?: string;
    version: string;
    latestVersion?: string;
    draft?: boolean | { title?: string; message: string };
    badges?: Array<{
      id?: string;
      content: string;
      backgroundColor?: string;
      textColor?: string;
      url?: string;
      /** Its icon as SVG markup, rendered on the server (see getIconSvg) */
      iconSvg?: string;
    }>;
    status?: string;
    date?: string | Date;
    statusBadge?: {
      content: string;
      backgroundColor?: string;
      textColor?: string;
    };
    producers?: Array<any>;
    consumers?: Array<any>;
    receives?: Array<any>;
    sends?: Array<any>;
    tools?: Array<any>;
    model?: any;
    agents?: Array<any>;
    services?: Array<any>;
    domains?: Array<any>;
    flows?: Array<any>;
    servicesThatWriteToContainer?: Array<any>;
    servicesThatReadFromContainer?: Array<any>;
    inputs?: Array<any>;
    outputs?: Array<any>;
  };
}

export interface PropertyOption {
  id: string;
  label: string;
}

export interface CollectionKindOption {
  id: CollectionType;
  label: string;
  href: string;
  count: number;
}

export interface DiscoverTableProps<T extends DiscoverTableData> {
  data: T[];
  collectionType: CollectionType;
  collectionLabel: string;
  collectionDescription?: string;
  collectionKinds?: CollectionKindOption[];
  domains?: Array<{ id: string; name: string; version: string }>;
  owners?: Array<{ id: string; name: string; type?: 'user' | 'team' }>;
  producers?: Array<{ id: string; name: string }>;
  consumers?: Array<{ id: string; name: string }>;
  agentProviders?: Array<{ id: string; name: string }>;
  agentModels?: Array<{ id: string; name: string }>;
  propertyOptions?: PropertyOption[];
  tableConfiguration?: TableConfiguration;
  showDomainsFilter?: boolean;
  showOwnersFilter?: boolean;
  showProducersFilter?: boolean;
  showConsumersFilter?: boolean;
}

const getAgentModelId = (model: any) => [model?.name, model?.version].filter(Boolean).join(':');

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

const areStringArraysEqual = (left: string[], right: string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const DOMAIN_TYPE_OPTIONS = [
  { id: 'root', label: 'Root domains' },
  { id: 'subdomain', label: 'Subdomains' },
];

export function DiscoverTable<T extends DiscoverTableData>({
  data: initialData,
  collectionType,
  collectionLabel,
  collectionDescription,
  collectionKinds = [],
  domains = [],
  owners = [],
  producers = [],
  consumers = [],
  agentProviders = [],
  agentModels = [],
  propertyOptions = [],
  tableConfiguration,
  showDomainsFilter = true,
  showOwnersFilter = true,
  showProducersFilter = false,
  showConsumersFilter = false,
}: DiscoverTableProps<T>) {
  // Generate columns inside the React component to avoid hydration issues
  const columns = useMemo(
    () => getDiscoverColumns(collectionType, tableConfiguration ?? { columns: {} }),
    [collectionType, tableConfiguration]
  );
  // Collect unique badges from all items
  const allBadges = useMemo(() => {
    const badgeMap = new Map<string, { content: string; backgroundColor?: string; textColor?: string; count: number }>();
    initialData.forEach((item) => {
      const badges = item.data?.badges || [];
      badges.forEach((badge: any) => {
        const existing = badgeMap.get(badge.content);
        if (existing) {
          existing.count++;
        } else {
          badgeMap.set(badge.content, {
            content: badge.content,
            backgroundColor: badge.backgroundColor,
            textColor: badge.textColor,
            count: 1,
          });
        }
      });
    });
    return Array.from(badgeMap.values()).sort((a, b) => b.count - a.count);
  }, [initialData]);
  // Decision records and proposals have a status to filter by
  const hasStatusFilter = collectionType === 'adrs' || collectionType === 'proposals';
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const status = item.data.status;
      if (status) counts[status] = (counts[status] || 0) + 1;
    });
    return counts;
  }, [initialData]);

  const statusOptions = useMemo(
    () =>
      Object.keys(statusCounts)
        .map((status) => ({
          id: status,
          name:
            collectionType === 'proposals'
              ? formatProposalStatus(status as ProposalStatus)
              : formatAdrStatus(status as AdrStatus),
          count: statusCounts[status],
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [collectionType, statusCounts]
  );
  const [initialUrlFilters] = useState(() =>
    parseDiscoverFilterSearch(typeof window === 'undefined' ? '' : window.location.search)
  );
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [tableFilter, setTableFilter] = useState(initialUrlFilters.q);
  const [pageSize, setPageSize] = useStoredPageSize('eventcatalog-discover-page-size');
  const [showOnlyLatest, setShowOnlyLatest] = useState(initialUrlFilters.showOnlyLatest);
  const [onlyShowDrafts, setOnlyShowDrafts] = useState(initialUrlFilters.onlyShowDrafts);
  const [selectedDomains, setSelectedDomains] = useState<string[]>(() =>
    showDomainsFilter ? filterKnownValues(initialUrlFilters.domains, new Set(domains.map((domain) => domain.id))) : []
  );
  const [selectedOwners, setSelectedOwners] = useState<string[]>(() =>
    showOwnersFilter ? filterKnownValues(initialUrlFilters.owners, new Set(owners.map((owner) => owner.id))) : []
  );
  const [selectedProducers, setSelectedProducers] = useState<string[]>(() =>
    showProducersFilter ? filterKnownValues(initialUrlFilters.producers, new Set(producers.map((producer) => producer.id))) : []
  );
  const [selectedConsumers, setSelectedConsumers] = useState<string[]>(() =>
    showConsumersFilter ? filterKnownValues(initialUrlFilters.consumers, new Set(consumers.map((consumer) => consumer.id))) : []
  );
  const [selectedAgentProviders, setSelectedAgentProviders] = useState<string[]>(() =>
    collectionType === 'agents'
      ? filterKnownValues(initialUrlFilters.agentProviders, new Set(agentProviders.map((provider) => provider.id)))
      : []
  );
  const [selectedAgentModels, setSelectedAgentModels] = useState<string[]>(() =>
    collectionType === 'agents'
      ? filterKnownValues(initialUrlFilters.agentModels, new Set(agentModels.map((model) => model.id)))
      : []
  );
  const [selectedDomainTypes, setSelectedDomainTypes] = useState<string[]>(() =>
    collectionType === 'domains'
      ? initialUrlFilters.domainTypes.length > 0
        ? filterKnownValues(initialUrlFilters.domainTypes, new Set(DOMAIN_TYPE_OPTIONS.map((option) => option.id)))
        : ['root']
      : []
  );
  const [selectedBadges, setSelectedBadges] = useState<string[]>(() =>
    filterKnownValues(initialUrlFilters.badges, new Set(allBadges.map((badge) => badge.content)))
  );
  const [selectedProperties, setSelectedProperties] = useState<string[]>(() =>
    filterKnownValues(initialUrlFilters.properties, new Set(propertyOptions.map((property) => property.id)))
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(() =>
    hasStatusFilter ? filterKnownValues(initialUrlFilters.statuses, new Set(statusOptions.map((status) => status.id))) : []
  );
  const selectedKind = collectionKinds.find((kind) => kind.id === collectionType);
  const knownFilterValues = useMemo(
    () => ({
      domains: showDomainsFilter ? new Set(domains.map((domain) => domain.id)) : new Set<string>(),
      owners: showOwnersFilter ? new Set(owners.map((owner) => owner.id)) : new Set<string>(),
      producers: showProducersFilter ? new Set(producers.map((producer) => producer.id)) : new Set<string>(),
      consumers: showConsumersFilter ? new Set(consumers.map((consumer) => consumer.id)) : new Set<string>(),
      agentProviders: collectionType === 'agents' ? new Set(agentProviders.map((provider) => provider.id)) : new Set<string>(),
      agentModels: collectionType === 'agents' ? new Set(agentModels.map((model) => model.id)) : new Set<string>(),
      domainTypes: collectionType === 'domains' ? new Set(DOMAIN_TYPE_OPTIONS.map((option) => option.id)) : new Set<string>(),
      badges: new Set(allBadges.map((badge) => badge.content)),
      properties: new Set(propertyOptions.map((property) => property.id)),
      statuses: hasStatusFilter ? new Set(statusOptions.map((status) => status.id)) : new Set<string>(),
    }),
    [
      agentModels,
      agentProviders,
      allBadges,
      collectionType,
      consumers,
      domains,
      owners,
      producers,
      propertyOptions,
      showConsumersFilter,
      showDomainsFilter,
      showOwnersFilter,
      showProducersFilter,
      statusOptions,
    ]
  );
  const currentUrlFilters = useMemo(
    () => ({
      q: tableFilter,
      domains: selectedDomains,
      owners: selectedOwners,
      producers: selectedProducers,
      consumers: selectedConsumers,
      agentProviders: selectedAgentProviders,
      agentModels: selectedAgentModels,
      badges: selectedBadges,
      properties: selectedProperties,
      statuses: selectedStatuses,
      domainTypes: selectedDomainTypes,
      showOnlyLatest,
      onlyShowDrafts,
    }),
    [
      onlyShowDrafts,
      selectedAgentModels,
      selectedAgentProviders,
      selectedBadges,
      selectedConsumers,
      selectedDomainTypes,
      selectedDomains,
      selectedOwners,
      selectedProducers,
      selectedProperties,
      selectedStatuses,
      showOnlyLatest,
      tableFilter,
    ]
  );

  useEffect(() => {
    const pruneState = (values: string[], knownValues: Set<string>) => {
      const nextValues = filterKnownValues(values, knownValues);
      return areStringArraysEqual(values, nextValues) ? values : nextValues;
    };

    setSelectedDomains((values) => pruneState(values, knownFilterValues.domains));
    setSelectedOwners((values) => pruneState(values, knownFilterValues.owners));
    setSelectedProducers((values) => pruneState(values, knownFilterValues.producers));
    setSelectedConsumers((values) => pruneState(values, knownFilterValues.consumers));
    setSelectedAgentProviders((values) => pruneState(values, knownFilterValues.agentProviders));
    setSelectedAgentModels((values) => pruneState(values, knownFilterValues.agentModels));
    setSelectedDomainTypes((values) => pruneState(values, knownFilterValues.domainTypes));
    setSelectedBadges((values) => pruneState(values, knownFilterValues.badges));
    setSelectedProperties((values) => pruneState(values, knownFilterValues.properties));
    setSelectedStatuses((values) => pruneState(values, knownFilterValues.statuses));
  }, [knownFilterValues]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const nextSearch = buildDiscoverFilterSearch(currentUrlFilters, window.location.search);
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [currentUrlFilters]);

  // Filter data based on all filter states
  const filteredData = useMemo(() => {
    return initialData.filter((row) => {
      // Check if item is a draft
      const isDraft = row.data.draft === true || (typeof row.data.draft === 'object' && row.data.draft !== null);

      // Draft filter
      if (onlyShowDrafts && !isDraft) {
        return false;
      }

      if (onlyShowDrafts) {
        return true;
      }

      // Latest version filter
      if (showOnlyLatest && !isSameVersion(row.data.version, row.data.latestVersion)) {
        return false;
      }

      // Domain filter
      if (selectedDomains.length > 0) {
        const itemDomains = row.domains || [];
        const hasMatchingDomain = itemDomains.some((d) => selectedDomains.includes(d.id));
        if (!hasMatchingDomain) {
          return false;
        }
      }

      // Domain type filter
      if (collectionType === 'domains' && selectedDomainTypes.length > 0) {
        const matchesRoot = selectedDomainTypes.includes('root') && !row.isSubdomain;
        const matchesSubdomain = selectedDomainTypes.includes('subdomain') && row.isSubdomain;
        if (!matchesRoot && !matchesSubdomain) {
          return false;
        }
      }

      // Owner filter
      if (selectedOwners.length > 0) {
        const itemOwners = row.owners || [];
        const hasMatchingOwner = itemOwners.some((o) => selectedOwners.includes(o.id));
        if (!hasMatchingOwner) {
          return false;
        }
      }

      // Producer filter
      if (selectedProducers.length > 0) {
        const itemProducers = row.data.producers || [];
        const hasMatchingProducer = itemProducers.some((p: any) => selectedProducers.includes(p.data?.id || p.id));
        if (!hasMatchingProducer) {
          return false;
        }
      }

      // Consumer filter
      if (selectedConsumers.length > 0) {
        const itemConsumers = row.data.consumers || [];
        const hasMatchingConsumer = itemConsumers.some((c: any) => selectedConsumers.includes(c.data?.id || c.id));
        if (!hasMatchingConsumer) {
          return false;
        }
      }

      // Agent provider filter
      if (selectedAgentProviders.length > 0) {
        const provider = row.data.model?.provider;
        if (!provider || !selectedAgentProviders.includes(provider)) {
          return false;
        }
      }

      // Agent model filter
      if (selectedAgentModels.length > 0) {
        const modelId = getAgentModelId(row.data.model);
        if (!modelId || !selectedAgentModels.includes(modelId)) {
          return false;
        }
      }

      // Badge filter
      if (selectedBadges.length > 0) {
        const itemBadges = row.data?.badges || [];
        const hasMatchingBadge = itemBadges.some((badge: any) => selectedBadges.includes(badge.content));
        if (!hasMatchingBadge) {
          return false;
        }
      }

      // ADR status filter
      if (selectedStatuses.length > 0) {
        const status = row.data.status;
        if (!status || !selectedStatuses.includes(status)) {
          return false;
        }
      }

      // Property filters
      if (selectedProperties.length > 0) {
        for (const prop of selectedProperties) {
          // Generic property checks
          if (prop === 'hasSpecifications' && !row.hasSpecifications) return false;
          if (prop === 'hasOwners' && !row.hasOwners) return false;
          if (prop === 'hasRepository' && !row.hasRepository) return false;
          if (prop === 'hasDataDependencies' && !row.hasDataDependencies) return false;
          if (prop === 'hasModel' && !row.hasModel) return false;
          if (prop === 'hasTools' && !row.hasTools) return false;
          if (prop === 'isDeprecated' && !row.isDeprecated) return false;
          // Decision record and proposal checks
          if (prop === 'hasAppliesTo' && !row.hasAppliesTo) return false;
          if (prop === 'hasDecisionMakers' && !row.hasDecisionMakers) return false;
          if (prop === 'hasAuthors' && !row.hasAuthors) return false;
          if (prop === 'hasImpacts' && !row.hasImpacts) return false;
          if (prop === 'hasDecisions' && !row.hasDecisions) return false;

          // Message-specific checks
          if (prop === 'hasProducers') {
            const producers = row.data.producers || [];
            if (producers.length === 0) return false;
          }
          if (prop === 'hasConsumers') {
            const consumers = row.data.consumers || [];
            if (consumers.length === 0) return false;
          }
          if (prop === 'hasMessages') {
            const sends = row.data.sends || [];
            const receives = row.data.receives || [];
            if (sends.length === 0 && receives.length === 0) return false;
          }

          // Service-specific checks
          if (prop === 'hasServices') {
            const services = row.data.services || [];
            if (services.length === 0) return false;
          }
          if (prop === 'hasFlows') {
            const flows = row.data.flows || [];
            if (flows.length === 0) return false;
          }

          // Container-specific checks
          if (prop === 'hasWriters') {
            const writers = row.data.servicesThatWriteToContainer || [];
            if (writers.length === 0) return false;
          }
          if (prop === 'hasReaders') {
            const readers = row.data.servicesThatReadFromContainer || [];
            if (readers.length === 0) return false;
          }

          // Data-product-specific checks
          if (prop === 'hasInputs') {
            const inputs = row.data.inputs || [];
            if (inputs.length === 0) return false;
          }
          if (prop === 'hasOutputs') {
            const outputs = row.data.outputs || [];
            if (outputs.length === 0) return false;
          }
        }
      }

      // Table filter (header)
      if (tableFilter) {
        const searchLower = tableFilter.toLowerCase();
        const nameMatch = row.data.name.toLowerCase().includes(searchLower);
        const summaryMatch = row.data.summary?.toLowerCase().includes(searchLower);
        if (!nameMatch && !summaryMatch) {
          return false;
        }
      }

      return true;
    });
  }, [
    initialData,
    showOnlyLatest,
    onlyShowDrafts,
    selectedDomains,
    selectedOwners,
    selectedProducers,
    selectedConsumers,
    selectedDomainTypes,
    selectedAgentProviders,
    selectedAgentModels,
    selectedBadges,
    selectedStatuses,
    selectedProperties,
    tableFilter,
  ]);

  const columnVisibility = useMemo(
    () =>
      Object.fromEntries(Object.entries(tableConfiguration?.columns ?? {}).map(([key, value]) => [key, value.visible ?? true])),
    [tableConfiguration]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getFacetedMinMaxValues: getFacetedMinMaxValues(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      columnFilters,
      sorting,
      columnVisibility,
    },
    initialState: {
      pagination: { pageIndex: 0, pageSize },
    },
  });

  useEffect(() => {
    table.setPageSize(pageSize);
  }, [pageSize, table]);

  const totalResults = table.getPrePaginationRowModel().rows.length;
  const hasResults = table.getRowModel().rows.length > 0;

  // Count items per domain for the filter
  const domainCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const itemDomains = item.domains || [];
      itemDomains.forEach((d) => {
        counts[d.id] = (counts[d.id] || 0) + 1;
      });
    });
    return counts;
  }, [initialData]);

  // Count items per owner for the filter
  const ownerCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const itemOwners = item.owners || [];
      itemOwners.forEach((o) => {
        counts[o.id] = (counts[o.id] || 0) + 1;
      });
    });
    return counts;
  }, [initialData]);

  // Count items per producer for the filter
  const producerCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const itemProducers = item.data.producers || [];
      itemProducers.forEach((p: any) => {
        const id = p.data?.id || p.id;
        if (id) counts[id] = (counts[id] || 0) + 1;
      });
    });
    return counts;
  }, [initialData]);

  // Count items per consumer for the filter
  const consumerCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const itemConsumers = item.data.consumers || [];
      itemConsumers.forEach((c: any) => {
        const id = c.data?.id || c.id;
        if (id) counts[id] = (counts[id] || 0) + 1;
      });
    });
    return counts;
  }, [initialData]);

  const agentProviderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const provider = item.data.model?.provider;
      if (provider) counts[provider] = (counts[provider] || 0) + 1;
    });
    return counts;
  }, [initialData]);

  const agentModelCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialData.forEach((item) => {
      const modelId = getAgentModelId(item.data.model);
      if (modelId) counts[modelId] = (counts[modelId] || 0) + 1;
    });
    return counts;
  }, [initialData]);

  const domainTypeCounts = useMemo(() => {
    const counts: Record<string, number> = { root: 0, subdomain: 0 };
    initialData.forEach((item) => {
      if (item.isSubdomain) {
        counts.subdomain++;
      } else {
        counts.root++;
      }
    });
    return counts;
  }, [initialData]);

  const toggleDomain = (domainId: string) => {
    setSelectedDomains((prev) => (prev.includes(domainId) ? prev.filter((id) => id !== domainId) : [...prev, domainId]));
  };

  const toggleOwner = (ownerId: string) => {
    setSelectedOwners((prev) => (prev.includes(ownerId) ? prev.filter((id) => id !== ownerId) : [...prev, ownerId]));
  };

  const toggleProducer = (producerId: string) => {
    setSelectedProducers((prev) => (prev.includes(producerId) ? prev.filter((id) => id !== producerId) : [...prev, producerId]));
  };

  const toggleConsumer = (consumerId: string) => {
    setSelectedConsumers((prev) => (prev.includes(consumerId) ? prev.filter((id) => id !== consumerId) : [...prev, consumerId]));
  };

  const toggleAgentProvider = (providerId: string) => {
    setSelectedAgentProviders((prev) =>
      prev.includes(providerId) ? prev.filter((id) => id !== providerId) : [...prev, providerId]
    );
  };

  const toggleAgentModel = (modelId: string) => {
    setSelectedAgentModels((prev) => (prev.includes(modelId) ? prev.filter((id) => id !== modelId) : [...prev, modelId]));
  };

  const toggleDomainType = (domainType: string) => {
    setSelectedDomainTypes((prev) =>
      prev.includes(domainType) ? prev.filter((id) => id !== domainType) : [...prev, domainType]
    );
  };

  const toggleBadge = (badgeContent: string) => {
    setSelectedBadges((prev) => (prev.includes(badgeContent) ? prev.filter((b) => b !== badgeContent) : [...prev, badgeContent]));
  };

  const toggleStatus = (status: string) => {
    setSelectedStatuses((prev) => (prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status]));
  };

  const toggleProperty = (propertyId: string) => {
    setSelectedProperties((prev) => (prev.includes(propertyId) ? prev.filter((p) => p !== propertyId) : [...prev, propertyId]));
  };

  const navigateToKind = (kindId: CollectionType) => {
    const selectedKind = collectionKinds.find((kind) => kind.id === kindId);
    if (!selectedKind || selectedKind.id === collectionType) return;
    window.location.href = `${selectedKind.href}${buildDiscoverFilterSearch(currentUrlFilters)}`;
  };

  const clearAllFilters = () => {
    setSelectedDomains([]);
    setSelectedOwners([]);
    setSelectedProducers([]);
    setSelectedConsumers([]);
    setSelectedAgentProviders([]);
    setSelectedAgentModels([]);
    setSelectedDomainTypes(collectionType === 'domains' ? ['root'] : []);
    setSelectedBadges([]);
    setSelectedStatuses([]);
    setSelectedProperties([]);
    setShowOnlyLatest(true);
    setOnlyShowDrafts(false);
    setTableFilter('');
    setColumnFilters([]);
  };

  const activeFilterCount =
    selectedDomains.length +
    selectedOwners.length +
    selectedProducers.length +
    selectedConsumers.length +
    selectedAgentProviders.length +
    selectedAgentModels.length +
    selectedDomainTypes.length +
    selectedBadges.length +
    selectedStatuses.length +
    selectedProperties.length +
    (!showOnlyLatest ? 1 : 0) +
    (onlyShowDrafts ? 1 : 0) +
    (tableFilter ? 1 : 0);

  // Get selected domain names for display
  const selectedDomainNames = selectedDomains.map((id) => domains.find((d) => d.id === id)?.name || id);

  // Get selected owner names for display
  const selectedOwnerNames = selectedOwners.map((id) => owners.find((o) => o.id === id)?.name || id);

  // Get selected producer names for display
  const selectedProducerNames = selectedProducers.map((id) => producers.find((p) => p.id === id)?.name || id);

  // Get selected consumer names for display
  const selectedConsumerNames = selectedConsumers.map((id) => consumers.find((c) => c.id === id)?.name || id);

  const selectedAgentProviderNames = selectedAgentProviders.map(
    (id) => agentProviders.find((provider) => provider.id === id)?.name || id
  );
  const selectedAgentModelNames = selectedAgentModels.map((id) => agentModels.find((model) => model.id === id)?.name || id);
  const selectedDomainTypeNames = selectedDomainTypes.map(
    (id) => DOMAIN_TYPE_OPTIONS.find((option) => option.id === id)?.label || id
  );
  const selectedStatusNames = selectedStatuses.map((id) => statusOptions.find((status) => status.id === id)?.name || id);

  // Filter producers/consumers to only show those with count > 0
  const filteredProducers = producers.filter((p) => (producerCounts[p.id] || 0) > 0);
  const filteredConsumers = consumers.filter((c) => (consumerCounts[c.id] || 0) > 0);
  const filteredAgentProviders = agentProviders.filter((provider) => (agentProviderCounts[provider.id] || 0) > 0);
  const filteredAgentModels = agentModels.filter((model) => (agentModelCounts[model.id] || 0) > 0);

  // Split owners into users and teams for the filter dropdown
  const ownerUsers = owners.filter((o) => o.type !== 'team');
  const ownerTeams = owners.filter((o) => o.type === 'team');

  // Get selected property labels for display
  const selectedPropertyLabels = selectedProperties.map((id) => propertyOptions.find((p) => p.id === id)?.label || id);

  return (
    <div className="flex h-full min-h-0" style={{ ['--ec-discover-sidebar-width' as any]: '320px' }}>
      {/* Filter Sidebar */}
      <div
        id="discover-filter-sidebar"
        className="fixed left-[var(--ec-vertical-nav-width)] top-[var(--ec-banner-height,0px)] z-20 flex h-[calc(100vh-var(--ec-banner-height,0px))] w-[320px] flex-shrink-0 flex-col border-r border-[rgb(var(--ec-content-border))] bg-[rgb(var(--ec-rail-bg))]"
        style={{ width: 'var(--ec-discover-sidebar-width, 320px)' }}
      >
        {/* Filters, how many match, and a reset once anything's picked */}
        <div className="flex h-[var(--ec-header-height)] flex-shrink-0 items-center justify-between gap-3 border-b border-[rgb(var(--ec-page-border))] px-4">
          <h2 className="text-[13px] font-semibold text-[rgb(var(--ec-page-text))]">Filters</h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="font-mono text-[11px] tabular-nums text-[rgb(var(--ec-page-text-muted))]">
              {totalResults} {totalResults === 1 ? 'result' : 'results'}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="rounded-md border border-[rgb(var(--ec-page-border))] px-2 py-0.5 font-medium text-[rgb(var(--ec-page-text))] transition-colors hover:bg-[rgb(var(--ec-page-text)/0.045)]"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter sections */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {collectionKinds.length > 1 && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Kind</label>
              <FilterDropdown
                label="All"
                selectedItems={selectedKind ? [selectedKind.label] : []}
                onClear={() => {}}
                clearable={false}
              >
                {collectionKinds.map((kind) => (
                  <CheckboxItem
                    key={kind.id}
                    label={kind.label}
                    checked={kind.id === collectionType}
                    onChange={() => navigateToKind(kind.id)}
                    variant="radio"
                    count={kind.count}
                  />
                ))}
              </FilterDropdown>
            </div>
          )}

          {/* Message Filters Section */}
          {(showProducersFilter || showConsumersFilter) && (filteredProducers.length > 0 || filteredConsumers.length > 0) && (
            <div className="space-y-4">
              {/* Producers Filter */}
              {showProducersFilter && filteredProducers.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Producers</label>
                  <FilterDropdown
                    label="All"
                    selectedItems={selectedProducerNames}
                    onClear={() => setSelectedProducers([])}
                    onRemoveItem={(name) => {
                      const producer = filteredProducers.find((p) => p.name === name);
                      if (producer) toggleProducer(producer.id);
                    }}
                  >
                    {filteredProducers.map((producer) => (
                      <CheckboxItem
                        key={producer.id}
                        label={producer.name}
                        checked={selectedProducers.includes(producer.id)}
                        onChange={() => toggleProducer(producer.id)}
                        count={producerCounts[producer.id] || 0}
                      />
                    ))}
                  </FilterDropdown>
                </div>
              )}

              {/* Consumers Filter */}
              {showConsumersFilter && filteredConsumers.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Consumers</label>
                  <FilterDropdown
                    label="All"
                    selectedItems={selectedConsumerNames}
                    onClear={() => setSelectedConsumers([])}
                    onRemoveItem={(name) => {
                      const consumer = filteredConsumers.find((c) => c.name === name);
                      if (consumer) toggleConsumer(consumer.id);
                    }}
                  >
                    {filteredConsumers.map((consumer) => (
                      <CheckboxItem
                        key={consumer.id}
                        label={consumer.name}
                        checked={selectedConsumers.includes(consumer.id)}
                        onChange={() => toggleConsumer(consumer.id)}
                        count={consumerCounts[consumer.id] || 0}
                      />
                    ))}
                  </FilterDropdown>
                </div>
              )}
            </div>
          )}

          {/* Catalog Filters Section */}
          <div className="space-y-4">
            {collectionType === 'domains' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Domain type</label>
                <FilterDropdown
                  label="All domains"
                  selectedItems={selectedDomainTypeNames}
                  onClear={() => setSelectedDomainTypes([])}
                  onRemoveItem={(label) => {
                    const option = DOMAIN_TYPE_OPTIONS.find((item) => item.label === label);
                    if (option) toggleDomainType(option.id);
                  }}
                >
                  {DOMAIN_TYPE_OPTIONS.map((option) => (
                    <CheckboxItem
                      key={option.id}
                      label={option.label}
                      checked={selectedDomainTypes.includes(option.id)}
                      onChange={() => toggleDomainType(option.id)}
                      count={domainTypeCounts[option.id] || 0}
                    />
                  ))}
                </FilterDropdown>
              </div>
            )}

            {collectionType === 'agents' && (filteredAgentProviders.length > 0 || filteredAgentModels.length > 0) && (
              <>
                {filteredAgentProviders.length > 0 && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Provider</label>
                    <FilterDropdown
                      label="All"
                      selectedItems={selectedAgentProviderNames}
                      onClear={() => setSelectedAgentProviders([])}
                      onRemoveItem={(name) => {
                        const provider = filteredAgentProviders.find((p) => p.name === name);
                        if (provider) toggleAgentProvider(provider.id);
                      }}
                    >
                      {filteredAgentProviders.map((provider) => (
                        <CheckboxItem
                          key={provider.id}
                          label={provider.name}
                          checked={selectedAgentProviders.includes(provider.id)}
                          onChange={() => toggleAgentProvider(provider.id)}
                          count={agentProviderCounts[provider.id] || 0}
                          icon={<AgentProviderIcon provider={provider.name} className="h-3 w-3 rounded-sm object-contain" />}
                        />
                      ))}
                    </FilterDropdown>
                  </div>
                )}

                {filteredAgentModels.length > 0 && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Model</label>
                    <FilterDropdown
                      label="All"
                      selectedItems={selectedAgentModelNames}
                      onClear={() => setSelectedAgentModels([])}
                      onRemoveItem={(name) => {
                        const model = filteredAgentModels.find((m) => m.name === name);
                        if (model) toggleAgentModel(model.id);
                      }}
                    >
                      {filteredAgentModels.map((model) => (
                        <CheckboxItem
                          key={model.id}
                          label={model.name}
                          checked={selectedAgentModels.includes(model.id)}
                          onChange={() => toggleAgentModel(model.id)}
                          count={agentModelCounts[model.id] || 0}
                        />
                      ))}
                    </FilterDropdown>
                  </div>
                )}
              </>
            )}

            {/* Domains Filter */}
            {showDomainsFilter && domains.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Domains</label>
                <FilterDropdown
                  label="All"
                  selectedItems={selectedDomainNames}
                  onClear={() => setSelectedDomains([])}
                  onRemoveItem={(name) => {
                    const domain = domains.find((d) => d.name === name);
                    if (domain) toggleDomain(domain.id);
                  }}
                >
                  {domains.map((domain) => (
                    <CheckboxItem
                      key={domain.id}
                      label={domain.name}
                      checked={selectedDomains.includes(domain.id)}
                      onChange={() => toggleDomain(domain.id)}
                      count={domainCounts[domain.id] || 0}
                    />
                  ))}
                </FilterDropdown>
              </div>
            )}

            {/* Owners Filter */}
            {showOwnersFilter && owners.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Owners</label>
                <FilterDropdown
                  label="All"
                  selectedItems={selectedOwnerNames}
                  onClear={() => setSelectedOwners([])}
                  onRemoveItem={(name) => {
                    const owner = owners.find((o) => o.name === name);
                    if (owner) toggleOwner(owner.id);
                  }}
                >
                  {/* Users section */}
                  {ownerUsers.length > 0 && (
                    <>
                      <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-1 text-xs text-[rgb(var(--ec-page-text-muted))]">
                        <UserIcon className="w-3 h-3" />
                        Users
                      </div>
                      {ownerUsers.map((owner) => (
                        <CheckboxItem
                          key={owner.id}
                          label={owner.name}
                          checked={selectedOwners.includes(owner.id)}
                          onChange={() => toggleOwner(owner.id)}
                          count={ownerCounts[owner.id] || 0}
                        />
                      ))}
                    </>
                  )}
                  {/* Teams section */}
                  {ownerTeams.length > 0 && (
                    <>
                      <div
                        className={`flex items-center gap-1.5 px-2 pb-1 text-xs text-[rgb(var(--ec-page-text-muted))] ${
                          ownerUsers.length > 0 ? 'mt-1 border-t border-[rgb(var(--ec-page-border))] pt-2' : 'pt-1.5'
                        }`}
                      >
                        <Users className="w-3 h-3" />
                        Teams
                      </div>
                      {ownerTeams.map((owner) => (
                        <CheckboxItem
                          key={owner.id}
                          label={owner.name}
                          checked={selectedOwners.includes(owner.id)}
                          onChange={() => toggleOwner(owner.id)}
                          count={ownerCounts[owner.id] || 0}
                        />
                      ))}
                    </>
                  )}
                </FilterDropdown>
              </div>
            )}

            {/* Status filter (decision records and proposals) */}
            {hasStatusFilter && statusOptions.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Status</label>
                <FilterDropdown
                  label="All"
                  selectedItems={selectedStatusNames}
                  onClear={() => setSelectedStatuses([])}
                  onRemoveItem={(name) => {
                    const status = statusOptions.find((item) => item.name === name);
                    if (status) toggleStatus(status.id);
                  }}
                >
                  {statusOptions.map((status) => (
                    <CheckboxItem
                      key={status.id}
                      label={status.name}
                      checked={selectedStatuses.includes(status.id)}
                      onChange={() => toggleStatus(status.id)}
                      count={status.count}
                    />
                  ))}
                </FilterDropdown>
              </div>
            )}

            {/* Badges Filter */}
            {allBadges.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Badges</label>
                <FilterDropdown
                  label="All"
                  selectedItems={selectedBadges}
                  onClear={() => setSelectedBadges([])}
                  onRemoveItem={(badge) => toggleBadge(badge)}
                >
                  {allBadges.map((badge) => (
                    <CheckboxItem
                      key={badge.content}
                      label={badge.content}
                      checked={selectedBadges.includes(badge.content)}
                      onChange={() => toggleBadge(badge.content)}
                      count={badge.count}
                    />
                  ))}
                </FilterDropdown>
              </div>
            )}

            {/* Properties Filter */}
            {propertyOptions.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Properties</label>
                <FilterDropdown
                  label="All"
                  selectedItems={selectedPropertyLabels}
                  onClear={() => setSelectedProperties([])}
                  onRemoveItem={(label) => {
                    const prop = propertyOptions.find((p) => p.label === label);
                    if (prop) toggleProperty(prop.id);
                  }}
                >
                  {propertyOptions.map((option) => (
                    <CheckboxItem
                      key={option.id}
                      label={option.label}
                      checked={selectedProperties.includes(option.id)}
                      onChange={() => toggleProperty(option.id)}
                    />
                  ))}
                </FilterDropdown>
              </div>
            )}

            {/* Version Filter */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[rgb(var(--ec-page-text-muted))]">Version</label>
              <FilterDropdown
                label="All"
                selectedItems={[...(showOnlyLatest ? ['Latest only'] : []), ...(onlyShowDrafts ? ['Drafts only'] : [])]}
                onClear={() => {
                  setShowOnlyLatest(true);
                  setOnlyShowDrafts(false);
                }}
                onRemoveItem={(item) => {
                  if (item === 'Latest only') setShowOnlyLatest(false);
                  if (item === 'Drafts only') setOnlyShowDrafts(false);
                }}
              >
                <CheckboxItem
                  label="Latest version only"
                  checked={showOnlyLatest}
                  onChange={() => setShowOnlyLatest(!showOnlyLatest)}
                />
                <CheckboxItem label="Drafts only" checked={onlyShowDrafts} onChange={() => setOnlyShowDrafts(!onlyShowDrafts)} />
              </FilterDropdown>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div
        id="discover-results"
        className="flex-1 min-w-0 flex flex-col overflow-hidden"
        style={{ marginLeft: 'var(--ec-discover-sidebar-width, 320px)' }}
      >
        {/* Table Header: the title and summary as the docs pages set them, the filter field on the right */}
        <div className="flex items-end justify-between gap-6 px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-[rgb(var(--ec-page-text))] md:text-[34px]">
              {collectionLabel}
            </h2>
            {collectionDescription && <p className="ec-docs-summary">{collectionDescription}</p>}
          </div>
          <div className="relative shrink-0">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[rgb(var(--ec-page-text-muted))]" />
            <input
              type="text"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder={`Filter ${collectionLabel.toLowerCase()}...`}
              className="h-8 w-64 rounded-md border border-[rgb(var(--ec-page-border))] bg-[rgb(var(--ec-page-text)/0.025)] pl-8 pr-7 text-[13px] text-[rgb(var(--ec-page-text))] outline-hidden transition-[border-color,box-shadow] placeholder:text-[rgb(var(--ec-page-text-muted))] hover:border-[rgb(var(--ec-page-text)/0.2)] focus:border-[rgb(var(--ec-page-text)/0.3)] focus:shadow-[0_0_0_3px_rgb(var(--ec-page-text)/0.06)]"
            />
            {tableFilter && (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => setTableFilter('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Table: a plain card with hairline rows */}
        <div className="min-h-0 flex-1 overflow-auto px-6 pb-5">
          <div className="overflow-hidden rounded-lg border border-[rgb(var(--ec-page-border))] bg-[rgb(var(--ec-page-bg))]">
            <table className="min-w-full divide-y divide-[rgb(var(--ec-page-border))]">
              <thead className="sticky top-0 z-10 bg-[rgb(var(--ec-page-bg))] [&_tr]:bg-[rgb(var(--ec-page-text)/0.025)]">
                {table.getHeaderGroups().map((headerGroup, index) => (
                  <tr key={`${headerGroup}-${index}`}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={`${header.id}`}
                        className="h-10 px-4 text-left text-xs font-medium text-[rgb(var(--ec-page-text-muted))]"
                      >
                        {header.isPlaceholder ? null : header.column.id === 'date' && header.column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="flex items-center gap-1.5 rounded-sm text-left hover:text-[rgb(var(--ec-page-text))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--ec-page-text)/0.2)]"
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {header.column.getIsSorted() === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5" />
                            ) : header.column.getIsSorted() === 'desc' ? (
                              <ArrowDown className="h-3.5 w-3.5" />
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-[rgb(var(--ec-page-border))]">
                {hasResults ? (
                  table.getRowModel().rows.map((row, index) => (
                    <tr
                      key={`${row.id}-${index}`}
                      className="group bg-transparent transition-colors hover:bg-[rgb(var(--ec-page-text)/0.02)]"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td
                          key={cell.id}
                          className={`px-4 py-3 align-middle text-[13px] text-[rgb(var(--ec-page-text))] ${cell.column.columnDef.meta?.className || ''}`}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={table.getAllColumns().length} className="px-4 py-16 text-center">
                      {/* As Vercel's: the icon in a small outlined square, a heading, a muted line, then what to do */}
                      <div className="flex flex-col items-center justify-center">
                        <span
                          className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[rgb(var(--ec-page-border))] bg-[rgb(var(--ec-page-text)/0.03)] text-[rgb(var(--ec-page-text-muted))]"
                          aria-hidden="true"
                        >
                          <SearchX className="h-[18px] w-[18px]" />
                        </span>
                        <p className="text-sm font-medium text-[rgb(var(--ec-page-text))]">No results found</p>
                        <p className="mt-1 text-[13px] text-[rgb(var(--ec-page-text-muted))]">
                          Try adjusting your search or filters
                        </p>
                        {activeFilterCount > 0 && (
                          <button
                            type="button"
                            onClick={clearAllFilters}
                            className="mt-5 inline-flex h-8 items-center gap-1.5 rounded-md border border-[rgb(var(--ec-page-border))] bg-[rgb(var(--ec-page-bg))] px-3 text-[13px] font-medium text-[rgb(var(--ec-page-text))] transition-colors hover:bg-[rgb(var(--ec-page-text)/0.05)]"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-[rgb(var(--ec-page-text-muted))]" aria-hidden="true" />
                            Clear all filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <TablePagination table={table} pageSize={pageSize} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
}
