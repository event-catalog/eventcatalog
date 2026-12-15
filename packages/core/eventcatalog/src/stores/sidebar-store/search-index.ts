import { isPreviousVersion } from './client-data';
import type { NavigationData, NavNode } from './builders/shared';

/** Search lists each resource once, at its current version. */
export const getSearchIndexNodeEntries = (nodes: NavigationData['nodes']): [string, NavNode | string][] =>
  Object.entries(nodes).filter(([key]) => !isPreviousVersion(key, nodes));
