import { createCollectionCache } from './collection-cache';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { createVersionedMap, isArchivedVersion } from './util';
import { getMessageIndexes, lookupProducersAndConsumers } from './messages';

type Event = CollectionEntry<'events'>;

interface Props {
  getAllVersions?: boolean;
  hydrateServices?: boolean;
}

const cached = createCollectionCache<Event[]>();

export const getEvents = ({ getAllVersions = true, hydrateServices = true }: Props = {}): Promise<Event[]> => {
  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${hydrateServices ? 'hydrated' : 'minimal'}`;
  return cached(cacheKey, () => loadEvents(getAllVersions, hydrateServices));
};

async function loadEvents(getAllVersions: boolean, hydrateServices: boolean): Promise<Event[]> {
  const [allEvents, { pcIndex, channelById }] = await Promise.all([getCollection('events'), getMessageIndexes()]);
  const eventMap = createVersionedMap(allEvents);

  const targetEvents = allEvents.filter((event) => {
    if (!getAllVersions && isArchivedVersion(event.filePath)) return false;
    return true;
  });

  // Enrich events
  const processedEvents = await Promise.all(
    targetEvents.map(async (event) => {
      // Version info
      const eventVersions = eventMap.get(event.data.id) || [];
      const latestVersion = eventVersions.find((v) => !v.data.draft)?.data.version || event.data.version;
      const versions = eventVersions.map((e) => e.data.version);

      // Find producers and consumers via reverse index
      const { producers, consumers } = lookupProducersAndConsumers({
        message: { data: { ...event.data, latestVersion } },
        index: pcIndex,
        hydrate: hydrateServices,
      });

      // Find Channels via map lookup
      const messageChannels = event.data.channels || [];
      const channelsForEvent = messageChannels.flatMap((channel) => channelById.get(channel.id) || []);

      return {
        ...event,
        data: {
          ...event.data,
          messageChannels: channelsForEvent,
          producers: producers as any,
          consumers: consumers as any,
          versions,
          latestVersion,
        },
      };
    })
  );

  // order them by the name of the event
  processedEvents.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedEvents;
}
