import { createCollectionCache } from './collection-cache';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { createVersionedMap, isArchivedVersion } from '@utils/collections/util';

export type Diagram = CollectionEntry<'diagrams'>;

interface Props {
  getAllVersions?: boolean;
}

const cached = createCollectionCache<Diagram[]>();

export const getDiagrams = ({ getAllVersions = true }: Props = {}): Promise<Diagram[]> => {
  const cacheKey = getAllVersions ? 'allVersions' : 'currentVersions';
  return cached(cacheKey, () => loadDiagrams(getAllVersions));
};

async function loadDiagrams(getAllVersions: boolean): Promise<Diagram[]> {
  const allDiagrams = await getCollection('diagrams');

  // Build optimized map for version lookups
  const diagramMap = createVersionedMap(allDiagrams);

  // Filter diagrams
  const targetDiagrams = allDiagrams.filter((diagram) => {
    if (!getAllVersions && isArchivedVersion(diagram.filePath)) return false;
    return true;
  });

  // Enrich diagrams with version info
  const processedDiagrams = targetDiagrams.map((diagram) => {
    const diagramVersions = diagramMap.get(diagram.data.id) || [];
    const latestVersion = diagramVersions[0]?.data.version || diagram.data.version;
    const versions = diagramVersions.map((d) => d.data.version);

    return {
      ...diagram,
      data: {
        ...diagram.data,
        versions,
        latestVersion,
      },
    };
  });

  // Sort by name
  processedDiagrams.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedDiagrams;
}
