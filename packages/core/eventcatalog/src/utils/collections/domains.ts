import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import path from 'path';
import type { CollectionMessageTypes } from '@types';
import type { Agent, Service } from './types';
import { createVersionedMap, findInMap, processSpecifications, isArchivedVersion } from '@utils/collections/util';
import { hydrateAgents, hydrateServices } from '@utils/collections/hydrate-services';

const CACHE_ENABLED = process.env.DISABLE_EVENTCATALOG_CACHE !== 'true';

export type Domain = CollectionEntry<'domains'>;
export type UbiquitousLanguage = CollectionEntry<'ubiquitousLanguages'>;

interface Props {
  getAllVersions?: boolean;
  includeServicesInSubdomains?: boolean;
  enrichServices?: boolean;
}

// Simple in-memory cache variable
let memoryCache: Record<string, Domain[]> = {};

// --- MAIN FUNCTION ---

export const getDomains = async ({
  getAllVersions = true,
  includeServicesInSubdomains = true,
  enrichServices = false,
}: Props = {}): Promise<Domain[]> => {
  // console.time('✅ New getDomains');

  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${includeServicesInSubdomains ? 'true' : 'false'}-${enrichServices ? 'enriched' : 'simple'}`;

  // Check cache
  if (CACHE_ENABLED && memoryCache[cacheKey] !== undefined) {
    // console.timeEnd('✅ New getDomains');
    return memoryCache[cacheKey];
  }

  // 1. Fetch collections (always fetch messages to hydrate domain-level sends/receives)
  const [
    allDomains,
    allAgents,
    allServices,
    allEntities,
    allFlows,
    allSystems,
    allEvents,
    allCommands,
    allQueries,
    allContainers,
    allDataProducts,
  ] = await Promise.all([
    getCollection('domains'),
    getCollection('agents'),
    getCollection('services'),
    getCollection('entities'),
    getCollection('flows'),
    getCollection('systems'),
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('containers'),
    getCollection('data-products'),
  ]);

  const allMessages = [...allEvents, ...allCommands, ...allQueries];
  const messageMap = createVersionedMap(allMessages);
  const containerMap = createVersionedMap(allContainers);

  // 2. Build optimized maps
  const domainMap = createVersionedMap(allDomains);
  const agentMap = createVersionedMap(allAgents);
  const serviceMap = createVersionedMap(allServices);
  const entityMap = createVersionedMap(allEntities);
  const flowMap = createVersionedMap(allFlows);
  const systemMap = createVersionedMap(allSystems);
  const dataProductMap = createVersionedMap(allDataProducts);

  // 3. Filter the domains we actually want to process/return
  const targetDomains = allDomains.filter((domain: Domain) => {
    // Handle version filtering
    if (!getAllVersions && isArchivedVersion(domain.filePath)) return false;
    return true;
  });

  // 4. Process domains using Map lookups (O(1))
  const processedDomains = await Promise.all(
    targetDomains.map(async (domain: Domain) => {
      // Get version info from the map
      const domainVersions = domainMap.get(domain.data.id) || [];
      const latestVersion = domainVersions[0]?.data.version || domain.data.version;
      const versions = domainVersions.map((d) => d.data.version);

      // Resolve Subdomains
      const subDomainsInDomain = domain.data.domains || [];
      const subDomains = subDomainsInDomain
        .map((sd: { id: string; version: string | undefined }) => findInMap(domainMap, sd.id, sd.version))
        .filter((sd): sd is Domain => !!sd && sd.data.id !== domain.data.id) // Filter nulls and self-refs
        .map((subDomain: any) => {
          // Hydrate services for the subdomain
          let hydratedServices = subDomain.data.services || [];
          let hydratedAgents = subDomain.data.agents || [];
          if (enrichServices) {
            hydratedServices = hydrateServices(subDomain.data.services || [], serviceMap, messageMap, containerMap);
            hydratedAgents = hydrateAgents(subDomain.data.agents || [], agentMap, messageMap, containerMap);
          } else {
            // Just resolve the service objects without enrichment
            hydratedServices = (subDomain.data.services || [])
              .map((service: { id: string; version: string | undefined }) => findInMap(serviceMap, service.id, service.version))
              .filter((s: any) => !!s);
            hydratedAgents = (subDomain.data.agents || [])
              .map((agent: { id: string; version: string | undefined }) => findInMap(agentMap, agent.id, agent.version))
              .filter((a: any) => !!a);
          }

          // Hydrate data products for the subdomain
          const subdomainDataProducts = (subDomain.data['data-products'] || [])
            .map((dp: { id: string; version: string | undefined }) => findInMap(dataProductMap, dp.id, dp.version))
            .filter((dp: any) => !!dp);

          return {
            ...subDomain,
            data: {
              ...subDomain.data,
              services: hydratedServices as any,
              agents: hydratedAgents as any,
              'data-products': subdomainDataProducts as any,
            },
          };
        });

      // Resolve Entities
      const entitiesInDomain = domain.data.entities || [];
      const entities = entitiesInDomain
        .map((entity: { id: string; version: string | undefined }) => findInMap(entityMap, entity.id, entity.version))
        .filter((e): e is CollectionEntry<'entities'> => !!e);

      // Resolve Flows
      const flowsInDomain = domain.data.flows || [];
      const flows = flowsInDomain
        .map((flow: { id: string; version: string | undefined }) => findInMap(flowMap, flow.id, flow.version))
        .filter((f): f is CollectionEntry<'flows'> => !!f);

      // Resolve Systems (and hydrate each system's services so they can be
      // rendered in the domain's architecture view, like subdomains)
      const systemsInDomain = domain.data.systems || [];
      const systems = systemsInDomain
        .map((system: { id: string; version: string | undefined }) => findInMap(systemMap, system.id, system.version))
        .filter((s): s is CollectionEntry<'systems'> => !!s)
        .map((system: any) => {
          const systemServices = enrichServices
            ? hydrateServices(system.data.services || [], serviceMap, messageMap, containerMap)
            : (system.data.services || [])
                .map((service: { id: string; version: string | undefined }) => findInMap(serviceMap, service.id, service.version))
                .filter((s: any) => !!s);

          // Hydrate the system's data stores (containers) so they can be
          // rendered in the domain's architecture view.
          const systemContainers = (system.data.containers || [])
            .map((container: { id: string; version: string | undefined }) =>
              findInMap(containerMap, container.id, container.version)
            )
            .filter((c: any) => !!c);

          return {
            ...system,
            data: {
              ...system.data,
              services: systemServices as any,
              containers: systemContainers as any,
            },
          };
        });

      // Resolve Data Products
      const dataProductsInDomain = domain.data['data-products'] || [];
      const dataProducts = dataProductsInDomain
        .map((dataProduct: { id: string; version: string | undefined }) =>
          findInMap(dataProductMap, dataProduct.id, dataProduct.version)
        )
        .filter((dp): dp is CollectionEntry<'data-products'> => !!dp);

      // Resolve Services for Main Domain
      const servicesInDomain = domain.data.services || [];
      const agentsInDomain = domain.data.agents || [];

      // Hydrate main domain services
      let hydratedMainServices = [];
      let hydratedMainAgents = [];
      if (enrichServices) {
        hydratedMainServices = hydrateServices(servicesInDomain, serviceMap, messageMap, containerMap);
        hydratedMainAgents = hydrateAgents(agentsInDomain, agentMap, messageMap, containerMap);
      } else {
        hydratedMainServices = servicesInDomain
          .map((service: { id: string; version: string | undefined }) => findInMap(serviceMap, service.id, service.version))
          .filter((s) => !!s);
        hydratedMainAgents = agentsInDomain
          .map((agent: { id: string; version: string | undefined }) => findInMap(agentMap, agent.id, agent.version))
          .filter((a) => !!a);
      }

      // Get already-hydrated subdomain services
      const hydratedSubdomainServices = subDomains.flatMap((subDomain: any) => subDomain.data.services || []);
      const hydratedSubdomainAgents = subDomains.flatMap((subDomain: any) => subDomain.data.agents || []);

      const services = includeServicesInSubdomains
        ? [...(hydratedMainServices as any), ...(hydratedSubdomainServices as any)]
        : (hydratedMainServices as any);
      const agents = includeServicesInSubdomains
        ? [...(hydratedMainAgents as any), ...(hydratedSubdomainAgents as any)]
        : (hydratedMainAgents as any);

      // Hydrate domain-level sends and receives
      const domainSends = (domain.data.sends || [])
        .map((m: { id: string; version: string | undefined }) => findInMap(messageMap, m.id, m.version))
        .filter((e): e is CollectionEntry<CollectionMessageTypes> => !!e);

      const domainReceives = (domain.data.receives || [])
        .map((m: { id: string; version: string | undefined }) => findInMap(messageMap, m.id, m.version))
        .filter((e): e is CollectionEntry<CollectionMessageTypes> => !!e);

      return {
        ...domain,
        data: {
          ...domain.data,
          agents: agents as any,
          services: services as any, // Cast to avoid deep type issues with enriched data
          domains: subDomains as any,
          systems: systems as any,
          entities: entities as any,
          flows: flows as any,
          'data-products': dataProducts as any,
          sends: domainSends as any,
          receives: domainReceives as any,
          latestVersion,
          versions,
        },
      };
    })
  );

  // Sort by name
  processedDomains.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  // Cache result
  memoryCache[cacheKey] = processedDomains;

  // console.timeEnd('✅ New getDomains');

  return processedDomains;
};

export const getMessagesForDomain = async (
  domain: Domain
): Promise<{ sends: CollectionEntry<CollectionMessageTypes>[]; receives: CollectionEntry<CollectionMessageTypes>[] }> => {
  // We already have the services from the domain
  const services = domain.data.services as unknown as CollectionEntry<'services'>[];
  const agents = ((domain.data.agents as unknown as CollectionEntry<'agents'>[]) || []) as CollectionEntry<'agents'>[];

  const [events, commands, queries] = await Promise.all([
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
  ]);

  const allMessages = [...events, ...commands, ...queries];
  const messageMap = createVersionedMap(allMessages);

  // Get service-level sends/receives
  const serviceSends = services.flatMap((service) => service.data.sends || []);
  const serviceReceives = services.flatMap((service) => service.data.receives || []);
  const agentSends = agents.flatMap((agent) => agent.data.sends || []);
  const agentReceives = agents.flatMap((agent) => agent.data.receives || []);

  // Get domain-level sends/receives (already hydrated if domain came from getDomains)
  const domainSends = domain.data.sends || [];
  const domainReceives = domain.data.receives || [];

  // Combine and deduplicate - domain-level messages take priority
  const allSends = [...domainSends, ...serviceSends, ...agentSends];
  const allReceives = [...domainReceives, ...serviceReceives, ...agentReceives];

  const sendsMessages = allSends
    .map((send: any) => {
      // If already hydrated (has data property), return as-is
      if (send.data) return send;
      // Otherwise, resolve from map
      return findInMap(messageMap, send.id, send.version);
    })
    .filter((msg): msg is CollectionEntry<CollectionMessageTypes> => !!msg);

  const receivesMessages = allReceives
    .map((receive: any) => {
      // If already hydrated (has data property), return as-is
      if (receive.data) return receive;
      // Otherwise, resolve from map
      return findInMap(messageMap, receive.id, receive.version);
    })
    .filter((msg): msg is CollectionEntry<CollectionMessageTypes> => !!msg);

  // Deduplicate by id and version
  const uniqueSends = Array.from(new Map(sendsMessages.map((msg) => [`${msg.data.id}-${msg.data.version}`, msg])).values());
  const uniqueReceives = Array.from(new Map(receivesMessages.map((msg) => [`${msg.data.id}-${msg.data.version}`, msg])).values());

  return {
    sends: uniqueSends,
    receives: uniqueReceives,
  };
};

export const getUbiquitousLanguage = async (domain: Domain): Promise<UbiquitousLanguage[]> => {
  const ubiquitousLanguages = await getCollection('ubiquitousLanguages', (ubiquitousLanguage: UbiquitousLanguage) => {
    const domainFolder = path.dirname(domain.filePath || '');
    const ubiquitousLanguageFolder = path.dirname(ubiquitousLanguage.filePath || '');
    return domainFolder === ubiquitousLanguageFolder;
  });

  return ubiquitousLanguages;
};

export const hasUbiquitousLanguageTerms = (ubiquitousLanguage: UbiquitousLanguage | null | undefined): boolean =>
  (ubiquitousLanguage?.data?.dictionary?.length || 0) > 0;

export const getUbiquitousLanguageFromCollection = (
  domain: Domain,
  ubiquitousLanguages: UbiquitousLanguage[]
): UbiquitousLanguage[] => {
  const domainFolder = path.dirname(domain.filePath || '');

  return ubiquitousLanguages.filter((ubiquitousLanguage) => {
    const ubiquitousLanguageFolder = path.dirname(ubiquitousLanguage.filePath || '');
    return domainFolder === ubiquitousLanguageFolder;
  });
};

export const hasUbiquitousLanguageTermsInCollection = (domain: Domain, ubiquitousLanguages: UbiquitousLanguage[]): boolean =>
  getUbiquitousLanguageFromCollection(domain, ubiquitousLanguages).some(hasUbiquitousLanguageTerms);

export const hasUbiquitousLanguageTermsWithSubdomainsInCollection = (
  domain: Domain,
  ubiquitousLanguages: UbiquitousLanguage[]
): boolean => {
  const subdomains = (domain.data.domains as unknown as Domain[]) || [];

  return (
    hasUbiquitousLanguageTermsInCollection(domain, ubiquitousLanguages) ||
    subdomains.some((subdomain) => hasUbiquitousLanguageTermsInCollection(subdomain, ubiquitousLanguages))
  );
};

export const getUbiquitousLanguageWithSubdomains = async (
  domain: Domain
): Promise<{
  domain: UbiquitousLanguage | null;
  subdomains: Array<{ subdomain: Domain; ubiquitousLanguage: UbiquitousLanguage | null }>;
  duplicateTerms: Set<string>;
}> => {
  // Get domain's own ubiquitous language
  const domainUbiquitousLanguage = await getUbiquitousLanguage(domain);
  const domainUL = domainUbiquitousLanguage[0] || null;

  // Get all subdomains
  const subdomains = (domain.data.domains as unknown as Domain[]) || [];

  // Get ubiquitous language for each subdomain
  const subdomainULs = await Promise.all(
    subdomains.map(async (subdomain) => {
      const subdomainUL = await getUbiquitousLanguage(subdomain);
      return {
        subdomain,
        ubiquitousLanguage: subdomainUL[0] || null,
      };
    })
  );

  // Find duplicate terms across domain and subdomains
  const duplicateTerms = new Set<string>();
  const termCounts = new Map<string, number>();

  // Count terms from domain
  if (domainUL?.data?.dictionary) {
    domainUL.data.dictionary.forEach((term) => {
      const termName = term.name.toLowerCase();
      termCounts.set(termName, (termCounts.get(termName) || 0) + 1);
    });
  }

  // Count terms from subdomains
  subdomainULs.forEach(({ ubiquitousLanguage }) => {
    if (ubiquitousLanguage?.data?.dictionary) {
      ubiquitousLanguage.data.dictionary.forEach((term) => {
        const termName = term.name.toLowerCase();
        termCounts.set(termName, (termCounts.get(termName) || 0) + 1);
      });
    }
  });

  // Identify duplicates
  termCounts.forEach((count, termName) => {
    if (count > 1) {
      duplicateTerms.add(termName);
    }
  });

  return {
    domain: domainUL,
    subdomains: subdomainULs,
    duplicateTerms,
  };
};

export const hasUbiquitousLanguageTermsWithSubdomains = async (domain: Domain): Promise<boolean> => {
  const { domain: domainUbiquitousLanguage, subdomains } = await getUbiquitousLanguageWithSubdomains(domain);

  return (
    hasUbiquitousLanguageTerms(domainUbiquitousLanguage) ||
    subdomains.some(({ ubiquitousLanguage }) => hasUbiquitousLanguageTerms(ubiquitousLanguage))
  );
};

export const getParentDomains = async (domain: Domain): Promise<Domain[]> => {
  const domains = await getDomains({ getAllVersions: false });
  return domains.filter((d) => {
    const subDomains = (d.data.domains as unknown as Domain[]) || [];
    return subDomains.some((d) => d.data.id === domain.data.id);
  });
};

// Only return domains that are not found any any subdomain configuration
export const getRootDomains = async (): Promise<Domain[]> => {
  const domains = await getDomains({ getAllVersions: false });
  const allSubDomains = domains.flatMap((d) => d.data.domains as unknown as Domain[]);
  return domains.filter((d) => !allSubDomains.some((sd) => sd.data.id === d.data.id));
};

export type UbiquitousLanguageTerm = NonNullable<UbiquitousLanguage['data']['dictionary']>[number];

export type DomainGlossary = {
  id: string;
  version: string;
  name: string;
  terms: UbiquitousLanguageTerm[];
};

export type SubdomainGlossary = DomainGlossary & { parentId: string };

export type OrganizationGlossaryDomain = DomainGlossary & { subdomains: SubdomainGlossary[] };

/**
 * The ubiquitous language of the whole catalog: every domain with terms (or with a subdomain that has
 * them), with all of its subdomains, at any depth, listed under it. Terms stay with their domain and are
 * never merged, because the same word can mean something different in another domain.
 */
export const getUbiquitousLanguageGlossary = async (): Promise<OrganizationGlossaryDomain[]> => {
  const [domains, rootDomains, ubiquitousLanguages] = await Promise.all([
    getDomains({ getAllVersions: false }),
    getRootDomains(),
    getCollection('ubiquitousLanguages'),
  ]);
  const domainsById = new Map(domains.map((domain) => [domain.data.id, domain]));

  const toGlossary = (domain: Domain): DomainGlossary => ({
    id: domain.data.id,
    version: domain.data.version,
    name: domain.data.name || domain.data.id,
    terms: getUbiquitousLanguageFromCollection(domain, ubiquitousLanguages).flatMap(
      (ubiquitousLanguage) => ubiquitousLanguage.data.dictionary || []
    ),
  });

  // Each domain is only listed once, whether several domains share it or domains point at each other
  const listedDomains = new Set<string>();

  const getDescendants = (parent: Domain): SubdomainGlossary[] =>
    ((parent.data.domains as unknown as Domain[]) || []).flatMap((subdomain) => {
      if (listedDomains.has(subdomain.data.id)) return [];
      listedDomains.add(subdomain.data.id);

      // Use the current version even when the parent pins an old one: only current versions have glossaries,
      // and their own subdomains resolved
      const currentSubdomain = domainsById.get(subdomain.data.id) || subdomain;

      return [{ ...toGlossary(currentSubdomain), parentId: parent.data.id }, ...getDescendants(currentSubdomain)];
    });

  // Root domains go first. Any domain still not listed after them points in a loop, so has no root.
  return [...rootDomains, ...domains]
    .flatMap((domain) => {
      if (listedDomains.has(domain.data.id)) return [];
      listedDomains.add(domain.data.id);

      return [
        {
          ...toGlossary(domain),
          subdomains: getDescendants(domain).filter((subdomain) => subdomain.terms.length > 0),
        },
      ];
    })
    .filter((domain) => domain.terms.length > 0 || domain.subdomains.length > 0);
};

/** The terms defined in more than one domain, keyed by their lowercase name */
export const getTermsDefinedInSeveralDomains = (glossary: OrganizationGlossaryDomain[]) => {
  const definitions = new Map<string, { domain: DomainGlossary; term: UbiquitousLanguageTerm }[]>();

  for (const domain of glossary.flatMap((domain) => [domain, ...domain.subdomains])) {
    for (const term of domain.terms) {
      const key = term.name.toLowerCase();
      definitions.set(key, [...(definitions.get(key) || []), { domain, term }]);
    }
  }

  return new Map([...definitions].filter(([, termDefinitions]) => new Set(termDefinitions.map((d) => d.domain.id)).size > 1));
};

/** A term's definition on one line, for the text files we generate for LLMs */
export const getTermSummary = (term: UbiquitousLanguageTerm) =>
  (term.summary || term.description || '').replace(/\s+/g, ' ').trim();

// Discover lists multiple versions of a resource. Match by ID and count each domain once, in catalog order.
export const indexDomainsByMember = (domains: Domain[], collection: 'services' | 'agents') => {
  const index = new Map<string, { id: string; name: string; version: string }[]>();
  for (const { data } of domains) {
    const members = (data[collection] ?? []) as unknown as (Service | Agent)[];
    const summary = { id: data.id, name: data.name, version: data.version };
    for (const id of new Set(members.map((member) => member.data.id))) {
      const matches = index.get(id);
      if (matches) matches.push(summary);
      else index.set(id, [summary]);
    }
  }
  return index;
};

export const getDomainsForService = async (service: Service): Promise<Domain[]> => {
  const domains = await getDomains({ getAllVersions: false });
  return domains.filter((d) => {
    const services = d.data.services as unknown as Service[];
    return services.some((s) => s.data.id === service.data.id);
  });
};

export const getDomainsForAgent = async (agent: Agent): Promise<Domain[]> => {
  const domains = await getDomains({ getAllVersions: false });
  return domains.filter((d) => {
    const agents = ((d.data.agents as unknown as Agent[]) || []) as Agent[];
    return agents.some((a) => a.data.id === agent.data.id);
  });
};

export const domainHasEntities = (domain: Domain): boolean => {
  return (domain.data.entities && domain.data.entities.length > 0) || false;
};

export const getSpecificationsForDomain = (domain: Domain) => {
  return processSpecifications(domain.data.specifications as any);
};
