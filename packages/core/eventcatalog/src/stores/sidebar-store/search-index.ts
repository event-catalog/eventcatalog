import type { NavigationData, NavNode } from './builders/shared';

const VERSIONED_NODE_PREFIXES = ['event:', 'command:', 'query:', 'service:'];

export const getSearchIndexNodeEntries = (nodes: NavigationData['nodes']): [string, NavNode | string][] => {
  const currentVersionTargets = new Set(
    Object.entries(nodes).flatMap(([key, node]) => {
      const isVersionAlias = VERSIONED_NODE_PREFIXES.some((prefix) => key.startsWith(prefix));
      return typeof node === 'string' && isVersionAlias && node.startsWith(`${key}:`) ? [node] : [];
    })
  );

  return Object.entries(nodes).filter(([key]) => {
    const isVersionedNode = VERSIONED_NODE_PREFIXES.some((prefix) => key.startsWith(prefix));
    return !isVersionedNode || currentVersionTargets.has(key);
  });
};
