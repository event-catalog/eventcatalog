import { createCollectionCache } from './collection-cache';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { createVersionedMap, isArchivedVersion } from './util';
import { getMessageIndexes, lookupProducersAndConsumers } from './messages';

type Query = CollectionEntry<'queries'>;

interface Props {
  getAllVersions?: boolean;
  hydrateServices?: boolean;
}

const cached = createCollectionCache<Query[]>();

export const getQueries = ({ getAllVersions = true, hydrateServices = true }: Props = {}): Promise<Query[]> => {
  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${hydrateServices ? 'hydrated' : 'minimal'}`;
  return cached(cacheKey, () => loadQueries(getAllVersions, hydrateServices));
};

async function loadQueries(getAllVersions: boolean, hydrateServices: boolean): Promise<Query[]> {
  const [allQueries, { pcIndex, channelById }] = await Promise.all([getCollection('queries'), getMessageIndexes()]);
  const queryMap = createVersionedMap(allQueries);

  const targetQueries = allQueries.filter((query) => {
    if (!getAllVersions && isArchivedVersion(query.filePath)) return false;
    return true;
  });

  // Enrich queries
  const processedQueries = await Promise.all(
    targetQueries.map(async (query) => {
      // Version info
      const queryVersions = queryMap.get(query.data.id) || [];
      const latestVersion = queryVersions.find((v) => !v.data.draft)?.data.version || query.data.version;
      const versions = queryVersions.map((e) => e.data.version);

      // Find producers and consumers via reverse index
      const { producers, consumers } = lookupProducersAndConsumers({
        message: { data: { ...query.data, latestVersion } },
        index: pcIndex,
        hydrate: hydrateServices,
      });

      // Find Channels via map lookup
      const messageChannels = query.data.channels || [];
      const channelsForQuery = messageChannels.flatMap((channel) => channelById.get(channel.id) || []);

      return {
        ...query,
        data: {
          ...query.data,
          messageChannels: channelsForQuery,
          producers: producers as any,
          consumers: consumers as any,
          versions,
          latestVersion,
        },
      };
    })
  );

  // order them by the name of the query
  processedQueries.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedQueries;
}
