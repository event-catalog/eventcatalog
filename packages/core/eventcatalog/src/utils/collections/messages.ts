// Exporting getCommands and getEvents directly
import { getCommands } from '@utils/collections/commands';
import { getEvents } from '@utils/collections/events';
import { getQueries } from './queries';
import { getCollection, type CollectionEntry } from 'astro:content';
import { createCollectionCache } from './collection-cache';
import { satisfies } from './util';
export { getCommands } from '@utils/collections/commands';
export { getEvents } from '@utils/collections/events';

interface Props {
  getAllVersions?: boolean;
  hydrateServices?: boolean;
}

/** What can produce or consume a message */
type MessageParticipant =
  | CollectionEntry<'agents'>
  | CollectionEntry<'services'>
  | CollectionEntry<'data-products'>
  | CollectionEntry<'containers'>;

interface HydrateProducersAndConsumersProps {
  message: {
    data: {
      id: string;
      version: string;
      latestVersion?: string;
    };
  };
  agents?: CollectionEntry<'agents'>[];
  services: CollectionEntry<'services'>[];
  dataProducts: CollectionEntry<'data-products'>[];
  containers?: CollectionEntry<'containers'>[];
  hydrate?: boolean;
}

/**
 * Hydrates producers and consumers for a message (event, command, or query).
 * Finds agents, services, data products and containers that produce or consume the given message.
 */
export const hydrateProducersAndConsumers = ({
  message,
  agents = [],
  services = [],
  dataProducts = [],
  containers = [],
  hydrate = true,
}: HydrateProducersAndConsumersProps) => {
  const { id: messageId, version: messageVersion, latestVersion = messageVersion } = message.data;

  const matchesVersion = (pointerVersion: string | undefined) => {
    if (pointerVersion === 'latest' || pointerVersion === undefined) {
      return messageVersion === latestVersion;
    }
    return satisfies(messageVersion, pointerVersion);
  };

  const toResult = <T extends MessageParticipant>(resource: T) => {
    if (!hydrate) return { id: resource.data.id, version: resource.data.version, collection: resource.collection };
    return resource;
  };

  // Agents that send this message (producers)
  const agentProducers = agents
    .filter((a) => a.data.sends?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Agents that receive this message (consumers)
  const agentConsumers = agents
    .filter((a) => a.data.receives?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Services that send this message (producers)
  const serviceProducers = services
    .filter((s) => s.data.sends?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Services that receive this message (consumers)
  const serviceConsumers = services
    .filter((s) => s.data.receives?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Data products that output this message (producers)
  const dataProductProducers = dataProducts
    .filter((dp) => dp.data.outputs?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Data products that input this message (consumers)
  const dataProductConsumers = dataProducts
    .filter((dp) => dp.data.inputs?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Containers that send this message themselves, e.g. change data capture (producers)
  const containerProducers = containers
    .filter((c) => c.data.sends?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  // Containers that receive this message themselves, e.g. a sink connector (consumers)
  const containerConsumers = containers
    .filter((c) => c.data.receives?.some((p) => p.id === messageId && matchesVersion(p.version)))
    .map(toResult);

  return {
    producers: [...agentProducers, ...serviceProducers, ...dataProductProducers, ...containerProducers],
    consumers: [...agentConsumers, ...serviceConsumers, ...dataProductConsumers, ...containerConsumers],
  };
};

// --- Reverse Index for O(1) producer/consumer lookups ---

interface IndexEntry {
  resource: MessageParticipant;
  pointerVersion?: string;
}

export interface ProducerConsumerIndex {
  producers: Map<string, IndexEntry[]>;
  consumers: Map<string, IndexEntry[]>;
}

const cachedIndexes = createCollectionCache<{
  pcIndex: ProducerConsumerIndex;
  channelById: Map<string, CollectionEntry<'channels'>[]>;
}>();

export function getMessageIndexes() {
  return cachedIndexes('messages', async () => {
    const [agents, services, dataProducts, containers, channels] = await Promise.all([
      getCollection('agents'),
      getCollection('services'),
      getCollection('data-products'),
      getCollection('containers'),
      getCollection('channels'),
    ]);
    const channelById = new Map<string, typeof channels>();
    for (const channel of channels) {
      const versions = channelById.get(channel.data.id);
      if (versions) versions.push(channel);
      else channelById.set(channel.data.id, [channel]);
    }
    return { pcIndex: buildProducerConsumerIndex(agents, services, dataProducts, containers), channelById };
  });
}

/**
 * Builds a reverse index from message ID → agents/services/data-products/containers that send/receive it.
 * Call once before the enrichment loop, then use lookupProducersAndConsumers per message.
 */
export const buildProducerConsumerIndex = (
  agents: CollectionEntry<'agents'>[],
  services: CollectionEntry<'services'>[],
  dataProducts: CollectionEntry<'data-products'>[],
  containers: CollectionEntry<'containers'>[] = []
): ProducerConsumerIndex => {
  const producers = new Map<string, IndexEntry[]>();
  const consumers = new Map<string, IndexEntry[]>();

  const addEntry = (map: Map<string, IndexEntry[]>, messageId: string, entry: IndexEntry) => {
    let list = map.get(messageId);
    if (!list) {
      list = [];
      map.set(messageId, list);
    }
    list.push(entry);
  };

  for (const agent of agents || []) {
    if (agent.data.sends) {
      for (const p of agent.data.sends) {
        addEntry(producers, p.id, { resource: agent, pointerVersion: p.version });
      }
    }
    if (agent.data.receives) {
      for (const p of agent.data.receives) {
        addEntry(consumers, p.id, { resource: agent, pointerVersion: p.version });
      }
    }
  }

  for (const resource of [...(services || []), ...(containers || [])]) {
    if (resource.data.sends) {
      for (const p of resource.data.sends) {
        addEntry(producers, p.id, { resource, pointerVersion: p.version });
      }
    }
    if (resource.data.receives) {
      for (const p of resource.data.receives) {
        addEntry(consumers, p.id, { resource, pointerVersion: p.version });
      }
    }
  }

  for (const dp of dataProducts || []) {
    if (dp.data.outputs) {
      for (const p of dp.data.outputs) {
        addEntry(producers, p.id, { resource: dp, pointerVersion: p.version });
      }
    }
    if (dp.data.inputs) {
      for (const p of dp.data.inputs) {
        addEntry(consumers, p.id, { resource: dp, pointerVersion: p.version });
      }
    }
  }

  return { producers, consumers };
};

interface LookupProps {
  message: {
    data: {
      id: string;
      version: string;
      latestVersion?: string;
    };
  };
  index: ProducerConsumerIndex;
  hydrate?: boolean;
}

/**
 * Looks up producers and consumers for a message using the pre-built reverse index.
 * Only runs version matching on the candidate set instead of all services.
 */
export const lookupProducersAndConsumers = ({ message, index, hydrate = true }: LookupProps) => {
  const { id: messageId, version: messageVersion, latestVersion = messageVersion } = message.data;

  const matchesVersion = (pointerVersion: string | undefined) => {
    if (pointerVersion === 'latest' || pointerVersion === undefined) {
      return messageVersion === latestVersion;
    }
    return satisfies(messageVersion, pointerVersion);
  };

  const toResult = <T extends MessageParticipant>(resource: T) => {
    if (!hydrate) return { id: resource.data.id, version: resource.data.version, collection: resource.collection };
    return resource;
  };

  const candidateProducers = index.producers.get(messageId) || [];
  const candidateConsumers = index.consumers.get(messageId) || [];

  const producers = candidateProducers.filter((e) => matchesVersion(e.pointerVersion)).map((e) => toResult(e.resource));

  const consumers = candidateConsumers.filter((e) => matchesVersion(e.pointerVersion)).map((e) => toResult(e.resource));

  return { producers, consumers };
};

type Messages = {
  commands: CollectionEntry<'commands'>[];
  events: CollectionEntry<'events'>[];
  queries: CollectionEntry<'queries'>[];
};

export const pluralizeMessageType = (message: CollectionEntry<'events' | 'commands' | 'queries'>) => {
  const typeMap: Record<string, string> = {
    events: 'event',
    commands: 'command',
    queries: 'query',
  };
  return typeMap[message.collection] || 'message';
};

// Main function that uses the imported functions
export const getMessages = async ({ getAllVersions = true, hydrateServices = true }: Props = {}): Promise<Messages> => {
  const [commands, events, queries] = await Promise.all([
    getCommands({ getAllVersions, hydrateServices }),
    getEvents({ getAllVersions, hydrateServices }),
    getQueries({ getAllVersions, hydrateServices }),
  ]);

  return {
    commands,
    events,
    queries,
  };
};

export const isCollectionAMessage = (collection: string): boolean => {
  return ['events', 'commands', 'queries'].includes(collection);
};
