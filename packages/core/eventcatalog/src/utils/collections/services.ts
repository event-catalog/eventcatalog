import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import type { CollectionMessageTypes, CollectionTypes } from '@types';
import { getDomains, getDomainsForService } from './domains';
import {
  createVersionedMap,
  findInMap,
  versionMatches,
  processSpecifications,
  getItemsFromCollectionByIdAndSemverOrLatest,
  isArchivedVersion,
} from '@utils/collections/util';
import { getChannels } from './channels';

export type Service = CollectionEntry<'services'>;

const CACHE_ENABLED = process.env.DISABLE_EVENTCATALOG_CACHE !== 'true';
interface Props {
  getAllVersions?: boolean;
  returnBody?: boolean;
}

// Simple in-memory cache
let memoryCache: Record<string, Service[]> = {};

export const getServices = async ({ getAllVersions = true, returnBody = false }: Props = {}): Promise<Service[]> => {
  // console.time('✅ New getServices');
  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${returnBody ? 'withBody' : 'noBody'}`;

  // Check if we have cached services
  if (memoryCache[cacheKey] && memoryCache[cacheKey].length > 0 && CACHE_ENABLED) {
    // console.timeEnd('✅ New getServices');
    return memoryCache[cacheKey];
  }

  // 1. Fetch all collections in parallel
  const [allServices, allEvents, allCommands, allQueries, allEntities, allContainers, allFlows] = await Promise.all([
    getCollection('services'),
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('entities'),
    getCollection('containers'),
    getCollection('flows'),
  ]);

  const allMessages = [...allEvents, ...allCommands, ...allQueries];

  // 2. Build optimized maps
  const serviceMap = createVersionedMap(allServices);
  const messageMap = createVersionedMap(allMessages);
  const entityMap = createVersionedMap(allEntities);
  const containerMap = createVersionedMap(allContainers);
  const flowMap = createVersionedMap(allFlows);

  // 3. Filter services
  const targetServices = allServices.filter((service) => {
    if (!getAllVersions && isArchivedVersion(service.filePath)) return false;
    return true;
  });

  // 4. Enrich services using Map lookups (O(1))
  const processedServices = await Promise.all(
    targetServices.map(async (service) => {
      // Version info
      const serviceVersions = serviceMap.get(service.data.id) || [];
      const latestVersion = serviceVersions[0]?.data.version || service.data.version;
      const versions = serviceVersions.map((s) => s.data.version);

      const sends = (service.data.sends || [])
        .map((m) => findInMap(messageMap, m.id, m.version))
        .filter((e): e is CollectionEntry<CollectionMessageTypes> => !!e);

      const receives = (service.data.receives || [])
        .map((m) => findInMap(messageMap, m.id, m.version))
        .filter((e): e is CollectionEntry<CollectionMessageTypes> => !!e);

      const mappedEntities = (service.data.entities || [])
        .map((e) => findInMap(entityMap, e.id, e.version))
        .filter((e): e is CollectionEntry<'entities'> => !!e);

      const mappedWritesTo = (service.data.writesTo || [])
        .map((c) => findInMap(containerMap, c.id, c.version))
        .filter((e): e is CollectionEntry<'containers'> => !!e);

      const mappedReadsFrom = (service.data.readsFrom || [])
        .map((c) => findInMap(containerMap, c.id, c.version))
        .filter((e): e is CollectionEntry<'containers'> => !!e);

      const mappedFlows = (service.data.flows || [])
        .map((f) => findInMap(flowMap, f.id, f.version))
        .filter((f): f is CollectionEntry<'flows'> => !!f);

      return {
        ...service,
        data: {
          ...service.data,
          writesTo: mappedWritesTo as any,
          readsFrom: mappedReadsFrom as any,
          flows: mappedFlows as any,
          receives: receives as any,
          sends: sends as any,
          versions,
          latestVersion,
          entities: mappedEntities as any,
        },
        // TODO: verify if it could be deleted.
        nodes: {
          receives: receives as any,
          sends: sends as any,
        },
        body: returnBody ? service.body : undefined,
      };
    })
  );

  // order them by the name of the service
  processedServices.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  memoryCache[cacheKey] = processedServices;
  // console.timeEnd('✅ New getServices');

  return processedServices;
};

/** What sends or receives messages itself: a service, or a container (e.g. change data capture, a sink connector) */
type SendsAndReceivesMessages = Service | CollectionEntry<'containers'>;

export const getProducersOfMessage = <T extends SendsAndReceivesMessages>(
  services: T[],
  message: CollectionEntry<'events' | 'commands' | 'queries'>
) => {
  return services.filter((service) => {
    return service.data.sends?.some((send) => {
      const idMatch = send.id === message.data.id;

      // If no version specified in send, treat as 'latest'
      if (!send.version) return idMatch;

      // If version is 'latest', match any version
      if (send.version === 'latest') return idMatch;

      // Use versionMatches to support semver ranges and x-patterns
      return idMatch && versionMatches(message.data.version, send.version);
    });
  });
};

export const getConsumersOfMessage = <T extends SendsAndReceivesMessages>(
  services: T[],
  message: CollectionEntry<'events' | 'commands' | 'queries'>
) => {
  return services.filter((service) => {
    return service.data.receives?.some((receive) => {
      const idMatch = receive.id === message.data.id;

      // If no version specified in receive, treat as 'latest'
      if (!receive.version) return idMatch;

      // If version is 'latest', match any version
      if (receive.version === 'latest') return idMatch;

      // Use versionMatches to support semver ranges and x-patterns
      return idMatch && versionMatches(message.data.version, receive.version);
    });
  });
};

export const getSpecificationsForService = (service: CollectionEntry<CollectionTypes>) => {
  return processSpecifications((service.data as any).specifications as any);
};
// Get services for channel
export const getProducersAndConsumersForChannel = async (channel: CollectionEntry<'channels'>) => {
  const messages = channel.data.messages ?? [];
  const services = await getServices({ getAllVersions: false });

  const producers = services.filter((service) => {
    const sends = service.data.sends ?? [];
    return sends.some((send) => {
      // @ts-ignore
      return messages.some((m) => m.id === send.data.id);
    });
  });

  const consumers = services.filter((service) => {
    const receives = service.data.receives ?? [];
    return receives.some((receive) => {
      // @ts-ignore
      return messages.some((m) => m.id === receive.data.id);
    });
  });

  return {
    producers: producers ?? [],
    consumers: consumers ?? [],
  };
};
export const getChannelsForService = async (serviceId: string, version?: string): Promise<CollectionEntry<'channels'>[]> => {
  const allServices = await getCollection('services');
  const allChannels = await getChannels({ getAllVersions: true });

  const matched = getItemsFromCollectionByIdAndSemverOrLatest(allServices, serviceId, version);
  const service = matched[0];
  if (!service) return [];

  const sends = service.data.sends ?? [];
  const receives = service.data.receives ?? [];

  const channelPointers: Array<{ id: string; version?: string }> = [];

  for (const send of sends) {
    for (const channel of send.to ?? []) {
      channelPointers.push({ id: channel.id, version: channel.version });
    }
  }

  for (const receive of receives) {
    for (const channel of receive.from ?? []) {
      channelPointers.push({ id: channel.id, version: channel.version });
    }
  }

  const channelMap = createVersionedMap(allChannels);
  const seen = new Set<string>();
  const channels: CollectionEntry<'channels'>[] = [];

  for (const pointer of channelPointers) {
    const key = `${pointer.id}-${pointer.version ?? 'latest'}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const match = findInMap(channelMap, pointer.id, pointer.version);
    if (match) channels.push(match as CollectionEntry<'channels'>);
  }

  return channels;
};

export const getServicesNotInAnyDomain = async (): Promise<Service[]> => {
  const services = await getServices({ getAllVersions: false });

  // We need an async-aware filter: run all lookups, then filter by the results
  const domainCountsForServices = await Promise.all(
    services.map(async (service) => {
      const domainsForService = await getDomainsForService(service);
      return domainsForService.length;
    })
  );

  return services.filter((_, index) => domainCountsForServices[index] === 0);
};
