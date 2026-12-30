import { createCollectionCache } from './collection-cache';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { createVersionedMap, isArchivedVersion } from './util';
import { getMessageIndexes, lookupProducersAndConsumers } from './messages';

type Command = CollectionEntry<'commands'>;

interface Props {
  getAllVersions?: boolean;
  hydrateServices?: boolean;
}

const cached = createCollectionCache<Command[]>();

export const getCommands = ({ getAllVersions = true, hydrateServices = true }: Props = {}): Promise<Command[]> => {
  const cacheKey = `${getAllVersions ? 'allVersions' : 'currentVersions'}-${hydrateServices ? 'hydrated' : 'minimal'}`;
  return cached(cacheKey, () => loadCommands(getAllVersions, hydrateServices));
};

async function loadCommands(getAllVersions: boolean, hydrateServices: boolean): Promise<Command[]> {
  const [allCommands, { pcIndex, channelById }] = await Promise.all([getCollection('commands'), getMessageIndexes()]);
  const commandMap = createVersionedMap(allCommands);

  const targetCommands = allCommands.filter((command) => {
    if (!getAllVersions && isArchivedVersion(command.filePath)) return false;
    return true;
  });

  // Enrich commands
  const processedCommands = await Promise.all(
    targetCommands.map(async (command) => {
      // Version info
      const commandVersions = commandMap.get(command.data.id) || [];
      const latestVersion = commandVersions.find((v) => !v.data.draft)?.data.version || command.data.version;
      const versions = commandVersions.map((e) => e.data.version);

      // Find producers and consumers via reverse index
      const { producers, consumers } = lookupProducersAndConsumers({
        message: { data: { ...command.data, latestVersion } },
        index: pcIndex,
        hydrate: hydrateServices,
      });

      // Find Channels via map lookup
      const messageChannels = command.data.channels || [];
      const channelsForCommand = messageChannels.flatMap((channel) => channelById.get(channel.id) || []);

      return {
        ...command,
        data: {
          ...command.data,
          messageChannels: channelsForCommand,
          producers: producers as any,
          consumers: consumers as any,
          versions,
          latestVersion,
        },
      };
    })
  );

  // order them by the name of the command
  processedCommands.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedCommands;
}
