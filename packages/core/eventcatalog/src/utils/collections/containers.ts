import { createCollectionCache } from './collection-cache';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { createVersionedMap, satisfies, isArchivedVersion, findInMap } from './util';

export type Entity = CollectionEntry<'containers'>;

interface Props {
  getAllVersions?: boolean;
}

const cached = createCollectionCache<Entity[]>();

export const getContainers = ({ getAllVersions = true }: Props = {}): Promise<Entity[]> => {
  const cacheKey = getAllVersions ? 'allVersions' : 'currentVersions';
  return cached(cacheKey, () => loadContainers(getAllVersions));
};

async function loadContainers(getAllVersions: boolean): Promise<Entity[]> {
  // 1. Fetch collections in parallel
  const [allContainers, allServices, allDataProducts, allEvents, allCommands, allQueries] = await Promise.all([
    getCollection('containers'),
    getCollection('services'),
    getCollection('data-products'),
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
  ]);

  // 2. Build optimized maps
  const containerMap = createVersionedMap(allContainers);
  const messageMap = createVersionedMap([...allEvents, ...allCommands, ...allQueries]);
  // The messages a container sends and receives itself, as services' are hydrated. Their channels (`to`/`from`) are
  // on the raw collection entry
  const hydrateMessages = (pointers: { id: string; version?: string }[] = []) =>
    pointers.map((pointer) => findInMap(messageMap, pointer.id, pointer.version)).filter((message) => !!message);

  // 3. Filter containers
  const targetContainers = allContainers.filter((container) => {
    if (!getAllVersions && isArchivedVersion(container.filePath)) return false;
    return true;
  });

  // 4. Enrich containers
  const processedContainers = await Promise.all(
    targetContainers.map(async (container) => {
      // Version info
      const containerVersions = containerMap.get(container.data.id) || [];
      const latestVersion = containerVersions[0]?.data.version || container.data.version;
      const versions = containerVersions.map((c) => c.data.version);

      // Find Services that write to this container
      const servicesThatWriteToContainer = allServices.filter((service) => {
        return service.data?.writesTo?.some((item) => {
          if (item.id !== container.data.id) return false;
          if (item.version === 'latest' || item.version === undefined) return container.data.version === latestVersion;
          return satisfies(container.data.version, item.version);
        });
      });

      // Find Services that read from this container
      const servicesThatReadFromContainer = allServices.filter((service) => {
        return service.data?.readsFrom?.some((item) => {
          if (item.id !== container.data.id) return false;
          if (item.version === 'latest' || item.version === undefined) return container.data.version === latestVersion;
          return satisfies(container.data.version, item.version);
        });
      });

      // Find Data Products that write to this container (have it in outputs)
      const dataProductsThatWriteToContainer = allDataProducts.filter((dataProduct) => {
        return dataProduct.data?.outputs?.some((item) => {
          if (item.id !== container.data.id) return false;
          if (item.version === 'latest' || item.version === undefined) return container.data.version === latestVersion;
          return satisfies(container.data.version, item.version);
        });
      });

      // Find Data Products that read from this container (have it in inputs)
      const dataProductsThatReadFromContainer = allDataProducts.filter((dataProduct) => {
        return dataProduct.data?.inputs?.some((item) => {
          if (item.id !== container.data.id) return false;
          if (item.version === 'latest' || item.version === undefined) return container.data.version === latestVersion;
          return satisfies(container.data.version, item.version);
        });
      });

      // Combine references
      const servicesThatReferenceContainer = [...new Set([...servicesThatWriteToContainer, ...servicesThatReadFromContainer])];

      return {
        ...container,
        data: {
          ...container.data,
          sends: hydrateMessages(container.data.sends) as any,
          receives: hydrateMessages(container.data.receives) as any,
          versions,
          latestVersion,
          services: servicesThatReferenceContainer,
          servicesThatWriteToContainer,
          servicesThatReadFromContainer,
          dataProductsThatWriteToContainer,
          dataProductsThatReadFromContainer,
        },
      };
    })
  );

  // order them by the name of the container
  processedContainers.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedContainers;
}
