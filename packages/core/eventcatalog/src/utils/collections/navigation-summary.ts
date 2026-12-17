import { getCollection } from 'astro:content';
import { createCollectionCache } from './collection-cache';
import { isCurrentVersion } from './util';

// The sidebar and Discover share this order, but Discover includes archived versions
// except for domains and systems. Data products have always included every version.
export const discoverKinds = [
  'domains',
  'systems',
  'services',
  'external-systems',
  'agents',
  'adrs',
  'proposals',
  'data-products',
  'containers',
  'events',
  'commands',
  'queries',
  'flows',
] as const;

type Kind = (typeof discoverKinds)[number];
type Counts = Record<Kind, number>;
const cached = createCollectionCache<{ counts: Counts; first: Kind | undefined }>();

export function getNavigationSummary() {
  return cached('navigation', async () => {
    const counts = {} as Counts;
    const available = new Set<Kind>();
    await Promise.all(
      discoverKinds.map(async (kind) => {
        if (kind === 'external-systems') return;
        if (kind === 'services') {
          counts.services = counts['external-systems'] = 0;
          for (const service of await getCollection('services')) {
            const key = service.data.externalSystem ? 'external-systems' : 'services';
            counts[key]++;
            if (isCurrentVersion(service)) available.add(key);
          }
          return;
        }

        const items = await getCollection(kind);
        const currentOnly = kind === 'domains' || kind === 'systems';
        counts[kind] = currentOnly ? items.filter(isCurrentVersion).length : items.length;
        const hasTarget = currentOnly || kind === 'data-products' ? counts[kind] > 0 : items.some(isCurrentVersion);
        if (hasTarget) available.add(kind);
      })
    );
    return { counts, first: discoverKinds.find((kind) => available.has(kind)) };
  });
}
