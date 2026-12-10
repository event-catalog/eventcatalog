// Can't use the CollectionEntry type from astro:content  because a client component is using this util

import { MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import { getItemsFromCollectionByIdAndSemverOrLatest, versionMatches as versionMatchesUtil } from '@utils/collections/util';
import { buildUrl } from '@utils/url-builder';

interface BaseCollectionData {
  id: string;
  version: string;
}

interface CollectionItem {
  collection: string;
  data: BaseCollectionData;
}

interface MessageCollectionItem extends CollectionItem {
  collection: 'commands' | 'events' | 'queries';
}

/**
 * Determines if a service's accepted version pattern matches an actual message version.
 *
 * @param acceptedVersion - The version pattern a service declares (in sends/receives config)
 * @param actualMessageVersion - The specific version of the actual catalogued message
 * @returns true if the actual message version satisfies the accepted version pattern
 */
export const versionMatches = (acceptedVersion: string | undefined, actualMessageVersion: string | undefined): boolean => {
  if (!acceptedVersion || acceptedVersion === 'latest') return true;

  if (!actualMessageVersion || actualMessageVersion === 'latest') {
    return !acceptedVersion || acceptedVersion === 'latest';
  }

  return versionMatchesUtil(actualMessageVersion, acceptedVersion);
};

export const generateIdForNode = (node: CollectionItem) => {
  return `${node.data.id}-${node.data.version}`;
};
export const generateIdForNodes = (nodes: any) => {
  return nodes.map((node: any) => `${node.data.id}-${node.data.version}`).join('-');
};
export const generatedIdForEdge = (source: CollectionItem, target: CollectionItem) => {
  return `${source.data.id}-${source.data.version}-${target.data.id}-${target.data.version}`;
};

export const getColorFromString = (id: string) => {
  // Takes the given id (string) and returns a custom hex color based on the id
  // Create a hash from the string
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Convert the hash into a hex color
  let color = '#';
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += value.toString(16).padStart(2, '0');
  }

  return color;
};

export const getEdgeLabelForServiceAsTarget = (data: MessageCollectionItem) => {
  const type = data.collection;
  switch (type) {
    case 'commands':
      return 'invokes';
    case 'events':
      return 'publishes \nevent';
    case 'queries':
      return 'requests';
    default:
      return 'sends to';
  }
};
export const getEdgeLabelForMessageAsSource = (data: MessageCollectionItem, throughChannel = false) => {
  const type = data.collection;
  switch (type) {
    case 'commands':
      return 'accepts';
    case 'events':
      return throughChannel ? 'subscribed to' : 'subscribed by';
    case 'queries':
      return 'accepts';
    default:
      return 'sends to';
  }
};

/** How a sends or receives entry's `edge` says to draw the edge for its message: its words and description */
export type MessageEdgeText = { label?: string; description?: string };
type MessagePointer = { id: string; version?: string; edge?: MessageEdgeText };
/**
 * A system relationship's (or actor's) edge: its `edge`, with the older flat `label` when `edge` doesn't give one
 * (or gives a blank one), so systems written before `edge` draw as they did. The flat `description` is only on
 * relationships hydrated by `getSystems` (utils/collections/systems.ts), which resolve `edge` the same way.
 */
export const getRelationshipEdge = (relationship: {
  label?: string;
  description?: string;
  edge?: MessageEdgeText;
}): MessageEdgeText => ({
  label: relationship.edge?.label?.trim() || relationship.label,
  description: relationship.edge?.description?.trim() || relationship.description,
});

/** A message, by its id and version */
type MessageRef = { data: { id: string; version?: string } };

/** The `edge` of a service's (or agent's) own sends or receives entry for a message, when it lists it with one */
export const findMessageEdge = (
  resource: { data?: Record<string, any> } | undefined,
  key: 'sends' | 'receives',
  message: MessageRef
): MessageEdgeText | undefined => {
  // A message can be listed more than once (e.g. per channel, or once pinned and once as `latest`): use the first
  // entry for it that gives an edge
  const entries = ((resource?.data?.[key] as MessagePointer[] | undefined) ?? []).filter(
    (pointer) => pointer.id === message.data.id && versionMatches(pointer.version, message.data.version)
  );
  return entries.find((pointer) => pointer.edge)?.edge;
};

/**
 * The edge drawn as its sends or receives entry's `edge` says: its `label` in place of EventCatalog's, and its
 * `description` in the edge's data (shown when the edge's label is hovered). Unchanged when the entry gives neither.
 */
export const withMessageEdgeText = <E extends { label?: unknown; data?: Record<string, unknown> }>(
  edge: E,
  text: MessageEdgeText | undefined
): E => {
  const label = text?.label?.trim();
  const description = text?.description?.trim();
  if (!label && !description) return edge;
  return {
    ...edge,
    ...(label && { label }),
    ...(description && { data: { ...edge.data, description } }),
  };
};

/** An edge from a producer to a message, drawn as the producer's sends entry for it says (its `edge`) */
export const withSendsText = <E extends { label?: unknown; data?: Record<string, unknown> }>(
  edge: E,
  producer: { data?: Record<string, any> },
  message: MessageRef
) => withMessageEdgeText(edge, findMessageEdge(producer, 'sends', message));

/** An edge into a consumer carrying a message (from it, or a channel), drawn as the consumer's receives entry says */
export const withReceivesText = <E extends { label?: unknown; data?: Record<string, unknown> }>(
  edge: E,
  consumer: { data?: Record<string, any> },
  message: MessageRef
) => withMessageEdgeText(edge, findMessageEdge(consumer, 'receives', message));

/**
 * The words for one edge standing for a resource both sending and receiving a message: each entry's label (or the
 * default for that side) joined with "&", and their descriptions. None when neither entry gives any.
 */
export const getSendsAndReceivesText = (
  resource: { data?: Record<string, any> },
  message: MessageRef,
  defaults: { sends: string; receives: string }
): MessageEdgeText | undefined => {
  const sends = findMessageEdge(resource, 'sends', message);
  const receives = findMessageEdge(resource, 'receives', message);
  const [sendsLabel, receivesLabel] = [sends?.label?.trim(), receives?.label?.trim()];
  const description = [sends?.description?.trim(), receives?.description?.trim()].filter(Boolean).join('\n\n');
  if (!sendsLabel && !receivesLabel && !description) return undefined;
  return {
    ...((sendsLabel || receivesLabel) && {
      label: `${sendsLabel || defaults.sends} & ${receivesLabel || defaults.receives}`,
    }),
    ...(description && { description }),
  };
};

export const createEdge = (edgeOptions: Edge) => {
  return {
    label: 'subscribed by',
    animated: false,
    // markerStart: {
    //   type: MarkerType.Arrow,
    //   width: 20,
    //   height: 20,
    // },
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 20,
      height: 20,
    },
    style: {
      strokeWidth: 1,
      stroke: 'var(--ec-edge-stroke, #6b7280)',
    },
    ...edgeOptions,
  };
};

export const createNode = (values: Node): Node => {
  return {
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    ...values,
  };
};

type ContextMenuItem = {
  label: string;
  href: string;
  download?: string;
  external?: boolean;
  separator?: boolean;
};

export const buildContextMenuForMessage = ({
  id,
  version,
  name,
  collection,
  schemaPath,
}: {
  id: string;
  version: string;
  name: string;
  collection: string;
  schemaPath?: string;
}): ContextMenuItem[] => {
  const items: ContextMenuItem[] = [
    { label: 'Read documentation', href: buildUrl(`/docs/${collection}/${id}/${version}`) },
    { label: 'Focus node', href: buildUrl(`/visualiser/${collection}/${id}/${version}`) },
  ];

  if (schemaPath) {
    items.push({
      label: 'Download schema',
      href: buildUrl(`/generated/${collection}/${id}/${schemaPath}`, true),
      download: `${name}(${version})-${schemaPath}`,
      external: true,
      separator: true,
    });
  }

  items.push({
    label: 'Read changelog',
    href: buildUrl(`/docs/${collection}/${id}/${version}/changelog`),
    external: true,
    separator: !schemaPath,
  });

  return items;
};

const getSpecMenuItems = (
  specs: unknown,
  id: string,
  version: string
): { label: string; href: string; separator?: boolean }[] => {
  const items: { label: string; href: string; separator?: boolean }[] = [];

  const addSpec = (type: string, filePath: string, isFirst: boolean, name?: string) => {
    const filename = filePath.split('/').pop() || filePath;
    const filenameNoExt = filename.replace(/\.[^/.]+$/, '');
    const typeLower = type.toLowerCase();

    let label = 'View specification';
    let urlSegment = 'spec';
    if (typeLower === 'asyncapi') {
      label = 'View AsyncAPI spec';
      urlSegment = 'asyncapi';
    } else if (typeLower === 'openapi') {
      label = 'View OpenAPI spec';
      urlSegment = 'spec';
    } else if (typeLower === 'graphql') {
      label = 'View GraphQL spec';
      urlSegment = 'graphql';
    } else if (typeLower === 'generic') {
      label = name ? `View ${name}` : label;
      urlSegment = 'generic';
    }

    items.push({
      label,
      href: buildUrl(`/docs/services/${id}/${version}/${urlSegment}/${filenameNoExt}`),
      separator: isFirst,
    });
  };

  if (Array.isArray(specs)) {
    specs.forEach((spec: any, i: number) => {
      if (spec?.type && spec?.path) addSpec(spec.type, spec.path, i === 0, spec.name);
    });
  } else if (specs && typeof specs === 'object') {
    const legacy = specs as Record<string, string>;
    let first = true;
    if (legacy.asyncapiPath) {
      addSpec('asyncapi', legacy.asyncapiPath, first);
      first = false;
    }
    if (legacy.openapiPath) {
      addSpec('openapi', legacy.openapiPath, first);
      first = false;
    }
    if (legacy.graphqlPath) {
      addSpec('graphql', legacy.graphqlPath, first);
    }
  }

  return items;
};

export const buildContextMenuForService = ({
  id,
  version,
  specifications,
  repository,
}: {
  id: string;
  version: string;
  specifications?: unknown;
  repository?: { url: string };
}): ContextMenuItem[] => {
  const items: ContextMenuItem[] = [
    { label: 'Read documentation', href: buildUrl(`/docs/services/${id}/${version}`) },
    { label: 'Focus node', href: buildUrl(`/visualiser/services/${id}/${version}`) },
  ];

  const specItems = getSpecMenuItems(specifications, id, version);
  items.push(...specItems);

  if (repository?.url) {
    items.push({
      label: 'View code repository',
      href: repository.url,
      external: true,
      separator: true,
    });
  }

  items.push({
    label: 'Read changelog',
    href: buildUrl(`/docs/services/${id}/${version}/changelog`),
    external: true,
    separator: !repository?.url && specItems.length === 0,
  });

  return items;
};

export const buildContextMenuForAgent = ({
  id,
  version,
  repository,
}: {
  id: string;
  version: string;
  repository?: { url: string };
}): ContextMenuItem[] => {
  const items: ContextMenuItem[] = [
    { label: 'Read documentation', href: buildUrl(`/docs/agents/${id}/${version}`) },
    { label: 'Focus node', href: buildUrl(`/visualiser/agents/${id}/${version}`) },
  ];

  if (repository?.url) {
    items.push({
      label: 'View code repository',
      href: repository.url,
      external: true,
      separator: true,
    });
  }

  items.push({
    label: 'Read changelog',
    href: buildUrl(`/docs/agents/${id}/${version}/changelog`),
    external: true,
    separator: !repository?.url,
  });

  return items;
};

export const buildContextMenuForResource = ({
  collection,
  id,
  version,
}: {
  collection: string;
  id: string;
  version: string;
}): ContextMenuItem[] => {
  return [
    { label: 'Read documentation', href: buildUrl(`/docs/${collection}/${id}/${version}`) },
    { label: 'Focus node', href: buildUrl(`/visualiser/${collection}/${id}/${version}`) },
    {
      label: 'Read changelog',
      href: buildUrl(`/docs/${collection}/${id}/${version}/changelog`),
      external: true,
      separator: true,
    },
  ];
};

/** The node type the visualiser draws a container (data store) with */
export const CONTAINER_NODE_TYPE = 'data';

/** A container's (data store's) node data, as the visualiser's data node reads it (`data.data`) */
export const getContainerNodeData = (container: CollectionItem, mode: 'simple' | 'full') => ({
  title: container.data.id,
  mode,
  data: { ...container.data },
  contextMenu: buildContextMenuForResource({ collection: 'containers', id: container.data.id, version: container.data.version }),
});

/**
 * Context menu for a system node on the System Diagram.
 * Offers the system's documentation, its architecture map, and its own context view.
 */
export const buildContextMenuForSystem = ({ id, version }: { id: string; version: string }): ContextMenuItem[] => {
  return [
    { label: 'Read documentation', href: buildUrl(`/docs/systems/${id}/${version}`) },
    { label: 'Focus node', href: buildUrl(`/visualiser/systems/${id}/${version}`) },
    { label: 'View context', href: buildUrl(`/visualiser/systems/${id}/${version}?level=1`) },
  ];
};

/**
 * Extracts operation fields (method, path, statusCodes) from a message's
 * `operation` frontmatter and returns them as top-level props the visualiser expects.
 */
export const getOperationFields = (data: Record<string, any>) => {
  const op = data.operation;
  if (!op) return {};
  return {
    ...(op.method ? { method: op.method } : {}),
    ...(op.path ? { path: op.path } : {}),
    ...(Array.isArray(op.statusCodes) && op.statusCodes.length > 0
      ? { statusCodes: op.statusCodes.map(Number).filter((n: number) => !isNaN(n)) }
      : {}),
  };
};

interface PointerWithGroup {
  id: string;
  version?: string;
  group?: string;
  [key: string]: any;
}

interface PartitionResult {
  grouped: Map<string, { messages: CollectionItem[]; pointers: PointerWithGroup[] }>;
  ungrouped: { messages: CollectionItem[]; pointers: PointerWithGroup[] };
}

/**
 * Partition raw message pointers and their hydrated messages by group.
 * Matches each pointer to its hydrated message by id + version.
 */
export const partitionMessagesByGroup = (
  rawPointers: PointerWithGroup[],
  hydratedMessages: CollectionItem[]
): PartitionResult => {
  const grouped = new Map<string, { messages: CollectionItem[]; pointers: PointerWithGroup[] }>();
  const ungrouped: { messages: CollectionItem[]; pointers: PointerWithGroup[] } = {
    messages: [],
    pointers: [],
  };

  rawPointers.forEach((pointer) => {
    const message = hydratedMessages.find((m) => m.data.id === pointer.id && versionMatches(pointer.version, m.data.version));

    if (pointer.group) {
      if (!grouped.has(pointer.group)) {
        grouped.set(pointer.group, { messages: [], pointers: [] });
      }
      const group = grouped.get(pointer.group)!;
      group.pointers.push(pointer);
      if (message) {
        group.messages.push(message);
      }
    } else {
      ungrouped.pointers.push(pointer);
      if (message) {
        ungrouped.messages.push(message);
      }
    }
  });

  return { grouped, ungrouped };
};
