import type { ChildRef, NavigationData } from './builders/shared';

/**
 * A previous version of a resource: a `type:id:version` key whose `type:id` alias points to another version.
 */
export const isPreviousVersion = (key: string, nodes: NavigationData['nodes']): boolean => {
  const lastColon = key.lastIndexOf(':');
  if (lastColon <= key.indexOf(':')) return false;
  const alias = nodes[key.slice(0, lastColon)];
  return typeof alias === 'string' && alias !== key;
};

/**
 * The navigation data sent to the browser (`/api/sidebar-data.json`). It leaves out previous versions of resources
 * that nothing else in the sidebar links to. An old version's page brings its own sidebar entry in its server-rendered
 * snapshot (see SideNav.astro), so the shared file stays the size of the current catalog however many versions it keeps.
 */
export const getClientNavigationData = (data: NavigationData): NavigationData => {
  const { nodes } = data;
  const kept = new Set<string>();
  const queue: string[] = [];

  const keep = (key: string) => {
    if (kept.has(key) || nodes[key] === undefined) return;
    kept.add(key);
    queue.push(key);
  };

  const visit = (ref: ChildRef) => {
    if (typeof ref === 'string') return keep(ref);
    ref.pages?.forEach(visit);
  };

  for (const key of Object.keys(nodes)) {
    if (!isPreviousVersion(key, nodes)) keep(key);
  }
  data.roots.forEach(visit);

  while (queue.length > 0) {
    const node = nodes[queue.pop()!];
    if (typeof node === 'string') keep(node);
    else node.pages?.forEach(visit);
  }

  if (kept.size === Object.keys(nodes).length) return data;
  return { ...data, nodes: Object.fromEntries(Object.entries(nodes).filter(([key]) => kept.has(key))) };
};
