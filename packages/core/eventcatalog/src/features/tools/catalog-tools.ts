/**
 * Shared catalog tools for accessing EventCatalog resources.
 * Used by both the AI Chat feature and MCP Server.
 */
import { getCollection } from 'astro:content';
import { z } from 'zod';
import { getSchemaFormatFromURL } from '@utils/collections/schemas';
import {
  getItemsFromCollectionByIdAndSemverOrLatest,
  getSpecificationCodeLanguage,
  processSpecifications,
  versionMatches,
  isCurrentVersion,
} from '@utils/collections/util';
import {
  getDomains,
  getTermsDefinedInSeveralDomains,
  getUbiquitousLanguageGlossary,
  getUbiquitousLanguageWithSubdomains,
} from '@utils/collections/domains';
import { getAbsoluteFilePathForAstroFile } from '@utils/files';
import fs from 'node:fs';
import { getArchitectureDiagramGraph } from '@utils/node-graphs/architecture-diagram';
import {
  ARCHITECTURE_DIAGRAM_COLLECTIONS,
  ARCHITECTURE_DIAGRAM_DETAILS,
  isArchitectureDiagramCollection,
  type ArchitectureDiagramDetail,
} from '@utils/node-graphs/architecture-diagram-types';
import { convertToMermaid } from '@eventcatalog/visualiser/layout';
import { glob } from 'glob';
import path from 'node:path';
import {
  buildDocsSearchIndex,
  chunkMarkdownByHeadings,
  type DocsSearchIndex,
} from '@features/custom-documentation/utils/docs-search';

const MESSAGE_COLLECTIONS = new Set(['events', 'commands', 'queries']);
const LIKEC4_SOURCE_PATTERN = '**/*.{c4,likec4}';

type LikeC4View = {
  id: string;
  kind: 'element' | 'dynamic' | 'deployment';
  filePath: string;
  line: number;
};

type LikeC4SourceFile = {
  path: string;
  content: string;
  views: LikeC4View[];
};

const toPosixPath = (filePath: string) => filePath.split(path.sep).join(path.posix.sep);

const lineNumberAtIndex = (content: string, index: number) => content.slice(0, index).split(/\r\n|\r|\n/).length;

const stripLikeC4Comments = (content: string) => content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const parseLikeC4Views = (content: string, filePath: string): LikeC4View[] => {
  const contentWithoutComments = stripLikeC4Comments(content);
  const viewDeclarationPattern =
    // `of` names an element, dotted or not (`[\w.-]*` takes the dots: a separate group for each dotted part made the
    // pattern backtrack heavily on a long dotted name without its `{`)
    /\b(?:(dynamic|deployment)\s+)?view(?:\s+([A-Za-z_][\w.-]*))?(?:\s+of\s+[A-Za-z_][\w.-]*)?\s*\{/g;
  const views: LikeC4View[] = [];
  let match: RegExpExecArray | null;

  while ((match = viewDeclarationPattern.exec(contentWithoutComments)) !== null) {
    const [, kind, id] = match;

    if (!id) {
      continue;
    }

    views.push({
      id,
      kind: kind === 'dynamic' || kind === 'deployment' ? kind : 'element',
      filePath,
      line: lineNumberAtIndex(contentWithoutComments, match.index),
    });
  }

  return views;
};

const discoverLikeC4Sources = async (projectRoot: string): Promise<LikeC4SourceFile[]> => {
  const sourceFiles = await glob(LIKEC4_SOURCE_PATTERN, {
    cwd: projectRoot,
    ignore: ['**/node_modules/**'],
    nodir: true,
  });

  return sourceFiles
    .map(toPosixPath)
    .sort()
    .map((sourceFile) => {
      const content = fs.readFileSync(path.join(projectRoot, sourceFile), 'utf-8');
      return {
        path: sourceFile,
        content,
        views: parseLikeC4Views(content, sourceFile),
      };
    });
};

// ============================================
// Pagination utilities
// ============================================

export const DEFAULT_PAGE_SIZE = 50;

/**
 * Encode position to opaque cursor string.
 * Uses base64url for URL-safe encoding.
 */
export function encodeCursor(position: number): string {
  return Buffer.from(String(position)).toString('base64url');
}

/**
 * Decode cursor string to position.
 * Returns null if cursor is invalid.
 */
export function decodeCursor(cursor: string): number | null {
  try {
    const decoded = Buffer.from(cursor, 'base64url').toString('utf8');
    const position = parseInt(decoded, 10);
    return isNaN(position) || position < 0 ? null : position;
  } catch {
    return null;
  }
}

// Maximum cursor position to prevent abuse
const MAX_CURSOR_POSITION = 100000;

/**
 * Generic pagination helper for any array of items
 */
export function paginate<T>(
  items: T[],
  cursor?: string,
  pageSize: number = DEFAULT_PAGE_SIZE
): { items: T[]; nextCursor?: string; totalCount: number } | { error: string } {
  let startIndex = 0;

  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (decoded === null) {
      return { error: 'Invalid or malformed cursor' };
    }
    if (decoded > MAX_CURSOR_POSITION) {
      return { error: 'Cursor position exceeds maximum allowed value' };
    }
    startIndex = decoded;
  }

  const endIndex = startIndex + pageSize;
  const paginatedItems = items.slice(startIndex, endIndex);
  const hasMore = endIndex < items.length;

  const result: { items: T[]; nextCursor?: string; totalCount: number } = {
    items: paginatedItems,
    totalCount: items.length,
  };

  if (hasMore) {
    result.nextCursor = encodeCursor(endIndex);
  }

  return result;
}

// ============================================
// Shared schemas for tool inputs
// ============================================

export const collectionSchema = z.enum([
  'events',
  'agents',
  'adrs',
  'proposals',
  'services',
  'commands',
  'queries',
  'flows',
  'domains',
  'systems',
  'channels',
  'entities',
  'containers',
  'diagrams',
  'data-products',
]);

export const messageCollectionSchema = z.enum(['events', 'commands', 'queries']);

export const resourceCollectionSchema = z.enum([
  'agents',
  'services',
  'adrs',
  'events',
  'commands',
  'queries',
  'flows',
  'domains',
  'systems',
  'channels',
  'entities',
  'data-products',
  'containers',
]);

export const visualiserCollectionSchema = z.enum(ARCHITECTURE_DIAGRAM_COLLECTIONS);

export const architectureDiagramDetailSchema = z
  .enum(ARCHITECTURE_DIAGRAM_DETAILS)
  .describe(
    'The level of the diagram, as on its Diagram page: "overview" (L1) shows only domains, systems and their relationships (domains and systems only); "services" (L2) shows services and data stores without messages and channels; "full" (L3, default) also shows messages and channels'
  );

// ============================================
// Tool implementations (core logic)
// ============================================

/**
 * Find a catalog entry by id and version. When no version (or 'latest') is given, the latest version is returned.
 */
async function findEntry(collection: string, id: string, version?: string): Promise<any | undefined> {
  const entries = (await getCollection(collection as any)) as any[];
  return getItemsFromCollectionByIdAndSemverOrLatest(entries, resolveId(entries, id), version)[0];
}

const describeVersion = (version?: string) => version ?? 'latest';

const MAX_SUGGESTIONS = 5;

const normaliseId = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

/** First letter of each word: "Asset Performance Management", "asset-performance-management" and "AssetPerformance..." give "apm" */
const acronym = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toLowerCase();

/**
 * The id of the resource an id that isn't in a collection clearly means: models write ids from names ("OrderConfirmed" or
 * "Order Confirmed" for order-confirmed, "OMS" for order-management-system). Only when exactly one resource matches, so
 * a call that would have failed and been tried again gets its answer; otherwise the id as given (see notFound).
 */
function resolveId(entries: any[], id: string) {
  if (entries.some((entry) => entry.data.id === id)) return id;
  const query = normaliseId(id);
  if (query.length < 2) return id;

  const matches = new Set<string>();
  for (const entry of entries) {
    if (!isCurrentVersion(entry)) continue;
    const name = entry.data.name ?? '';
    if (
      normaliseId(entry.data.id) === query ||
      normaliseId(name) === query ||
      acronym(entry.data.id) === query ||
      acronym(name) === query
    ) {
      matches.add(entry.data.id);
    }
  }
  return matches.size === 1 ? [...matches][0] : id;
}

/**
 * What the model may have meant by an id that isn't in a collection: the versions there are of that id, or resources whose
 * id or name contains it, or is shortened to it (e.g. "APM" for "apm-system" or "Asset Performance Management").
 */
async function findSimilarResources(collection: string, id: string) {
  const entries = (await getCollection(collection as any)) as any[];
  const query = normaliseId(id);
  if (query.length < 2) return [];

  const sameId = entries.filter((entry) => entry.data.id === id);
  const seen = new Set<string>();
  const similar = entries.filter((entry) => {
    if (!isCurrentVersion(entry) || seen.has(entry.data.id)) return false;
    const entryId = normaliseId(entry.data.id);
    const name = entry.data.name ?? '';
    const isSimilar =
      entryId.includes(query) ||
      normaliseId(name).includes(query) ||
      (entryId.length >= 3 && query.includes(entryId)) ||
      acronym(entry.data.id) === query ||
      acronym(name) === query;
    if (isSimilar) seen.add(entry.data.id);
    return isSimilar;
  });

  return (sameId.length > 0 ? sameId : similar).slice(0, MAX_SUGGESTIONS).map((entry) => ({
    id: entry.data.id,
    version: entry.data.version,
    name: entry.data.name || entry.data.id,
  }));
}

/**
 * Says so when a tool found a resource from an id that isn't its id (see resolveId): otherwise a model can go on to link
 * the resource with the id it gave, which opens nothing.
 */
const realIdNote = (givenId: string | undefined, entry: any): { note?: string } =>
  givenId === undefined || givenId === entry.data.id
    ? {}
    : {
        note: `No resource has the id "${givenId}": this is "${entry.data.id}". Use "${entry.data.id}" in links and other calls.`,
      };

/** A not-found error with the resources the model may have meant, so it retries with the right id rather than guessing */
async function notFound(error: string, collection: string, id: string) {
  const didYouMean = await findSimilarResources(collection, id);
  return didYouMean.length > 0 ? { error, didYouMean } : { error };
}

/**
 * How well a resource matches a search: 0 when the search is its id or name (however it's written, or as an acronym),
 * 1 when its id or name contains it, 2 when only its summary does, and undefined when it doesn't match.
 */
function searchRank(resource: { id?: string; name?: string; summary?: string }, search: string) {
  const term = search.toLowerCase().trim();
  const query = normaliseId(term);
  const id = resource.id ?? '';
  const name = resource.name ?? '';

  if (query.length >= 2) {
    if (normaliseId(id) === query || normaliseId(name) === query || acronym(id) === query || acronym(name) === query) return 0;
    if (normaliseId(id).includes(query) || normaliseId(name).includes(query)) return 1;
  }
  if (id.toLowerCase().includes(term) || name.toLowerCase().includes(term)) return 1;
  if (resource.summary?.toLowerCase().includes(term)) return 2;
  return undefined;
}

/**
 * A page of resources from catalog entries, optionally only those that match a search (best matches first).
 * Each resource says which collection it is in when the entries come from more than one.
 */
export function listResources(entries: any[], params: { search?: string; cursor?: string; withCollection?: boolean }) {
  let resources = entries.map((entry: any) => ({
    id: entry.data.id as string,
    version: entry.data.version as string,
    name: entry.data.name as string,
    summary: entry.data.summary as string,
    ...(params.withCollection ? { collection: entry.collection as string } : {}),
  }));

  const search = params.search?.trim();
  if (search) {
    resources = resources
      .map((resource) => ({ resource, rank: searchRank(resource, search) }))
      .filter((match): match is { resource: (typeof resources)[number]; rank: number } => match.rank !== undefined)
      .sort((a, b) => a.rank - b.rank)
      .map((match) => match.resource);
  }

  const page = paginate(resources, params.cursor);
  if ('error' in page) return page;

  return { resources: page.items, nextCursor: page.nextCursor, totalCount: page.totalCount };
}

export const SEARCH_OR_COLLECTION_NEEDED = {
  error: 'Give a collection to list, a search term to search every collection, or both.',
};

/**
 * List the resources in a collection, or search for resources: in one collection, or in every collection when none is given
 */
export async function getResources(params: { collection?: string; cursor?: string; search?: string }) {
  if (!params.collection && !params.search?.trim()) return SEARCH_OR_COLLECTION_NEEDED;

  const entries = params.collection
    ? ((await getCollection(params.collection as any)) as any[])
    : (
        await Promise.all(
          collectionSchema.options.map((collection) => getCollection(collection as any).catch(() => []) as Promise<any[]>)
        )
      ).flat();

  return listResources(entries, { search: params.search, cursor: params.cursor, withCollection: !params.collection });
}

/** The current version of every resource, by id. An id that two collections use with different versions has none. */
async function currentVersionsById() {
  const collections = await Promise.all(
    collectionSchema.options.map((collection) => getCollection(collection as any).catch(() => []) as Promise<any[]>)
  );
  const versions = new Map<string, string | undefined>();
  for (const entry of collections.flat()) {
    if (!entry?.data?.id || !entry.data.version || !isCurrentVersion(entry)) continue;
    const known = versions.has(entry.data.id) && versions.get(entry.data.id) !== entry.data.version;
    versions.set(entry.data.id, known ? undefined : entry.data.version);
  }
  return versions;
}

/**
 * Frontmatter points at other resources as { id, version }, and the version is "latest" when the author left it out.
 * "latest" isn't a version a link can use, so each of those gets the resource's real version, or none when it isn't known.
 */
function withRealVersions(value: any, versions: Map<string, string | undefined>): any {
  if (Array.isArray(value)) return value.map((item) => withRealVersions(item, versions));
  if (!value || typeof value !== 'object' || value instanceof Date) return value;

  const result: Record<string, any> = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === 'version' && child === 'latest' && typeof value.id === 'string') {
      const version = versions.get(value.id);
      if (version) result.version = version;
      continue;
    }
    result[key] = withRealVersions(child, versions);
  }
  return result;
}

/**
 * Get a specific resource by id and version (defaults to the latest version).
 * Returns the frontmatter and markdown body only, not internal Astro entry fields such as file paths.
 */
export async function getResource(params: { collection: string; id: string; version?: string }) {
  const resource = await findEntry(params.collection, params.id, params.version);

  if (!resource) {
    return notFound(
      `Resource not found: ${params.id} (${describeVersion(params.version)}) in ${params.collection}`,
      params.collection,
      params.id
    );
  }

  return {
    ...realIdNote(params.id, resource),
    id: resource.data.id,
    version: resource.data.version,
    collection: params.collection,
    data: withRealVersions(resource.data, await currentVersionsById()),
    body: resource.body,
  };
}

type MessagePointer = { id: string; version?: string };

type MessageEntry = { collection: string; data: { id: string; version: string } };

/** Resources that send and receive messages, and the collections that hold them (containers do too, e.g. a database's
 * change data capture or a sink connector loading a topic into a warehouse) */
const MESSAGING_COLLECTIONS = ['services', 'agents', 'domains', 'containers'] as const;

/** Old versions live in a versioned folder: what they send and receive is history, not the catalog today */
/**
 * Whether a sends/receives pointer points at this version of a message, as on the message's pages: one without a
 * version (or "latest") points at the latest version only; others match exactly, by semver range or by x-pattern (1.x)
 */
const pointsAtMessage = (pointer: MessagePointer, message: MessageEntry, latestVersion: string) => {
  if (pointer.id !== message.data.id) return false;
  if (!pointer.version || pointer.version === 'latest') return message.data.version === latestVersion;
  return versionMatches(message.data.version, pointer.version);
};

/** The services, agents, domains and containers (latest versions) that send (or receive) this version of a message */
const getResourcesThat = async (direction: 'sends' | 'receives', message: MessageEntry) => {
  const [latestMessage, ...collections] = await Promise.all([
    findEntry(message.collection, message.data.id),
    ...MESSAGING_COLLECTIONS.map((collection) => getCollection(collection)),
  ]);
  const latestVersion = latestMessage?.data.version ?? message.data.version;

  return collections
    .flat()
    .filter(isCurrentVersion)
    .filter((resource) =>
      ((resource.data as any)[direction] || []).some((pointer: MessagePointer) =>
        pointsAtMessage(pointer, message, latestVersion)
      )
    );
};

/**
 * The resources a domain or system is made of, with it: its services and agents, for a system its data stores, and for a
 * domain its systems and subdomains (and everything inside them)
 */
const getResourcesInside = async (container: any) => {
  const [domains, systems, services, agents, dataStores] = await Promise.all(
    (['domains', 'systems', 'services', 'agents', 'containers'] as const).map((collection) => getCollection(collection))
  );
  const resolve = (entries: any[], pointers: MessagePointer[] = []) =>
    pointers
      .map((pointer) => getItemsFromCollectionByIdAndSemverOrLatest(entries, pointer.id, pointer.version)[0])
      .filter(Boolean);

  const found = new Map<string, any>();
  const visit = (entry: any) => {
    const key = `${entry.collection}/${entry.data.id}`;
    if (found.has(key)) return;
    found.set(key, entry);
    if (entry.collection !== 'domains' && entry.collection !== 'systems') return;
    [
      ...resolve(services, entry.data.services),
      ...resolve(agents, entry.data.agents),
      ...(entry.collection === 'domains'
        ? [...resolve(systems, entry.data.systems), ...resolve(domains, entry.data.domains)]
        : resolve(dataStores, entry.data.containers)),
    ].forEach(visit);
  };
  visit(container);

  return [...found.values()];
};

/**
 * Resolve a sends/receives pointer to the documented message it points at
 */
const resolveMessagePointer = (messages: any[], pointer: MessagePointer) => {
  const message = getItemsFromCollectionByIdAndSemverOrLatest(messages, pointer.id, pointer.version)[0];

  if (!message) {
    return { id: pointer.id, version: describeVersion(pointer.version), notFound: true };
  }

  return {
    id: message.data.id,
    version: message.data.version,
    name: message.data.name || message.data.id,
    summary: message.data.summary,
    collection: message.collection,
  };
};

/**
 * Get the messages (events, commands, queries) a resource sends and receives, resolved to their catalog entries
 */
export async function getMessagesProducedOrConsumedByResource(params: {
  resourceId: string;
  resourceVersion?: string;
  resourceCollection: string;
}) {
  const resource = await findEntry(params.resourceCollection, params.resourceId, params.resourceVersion);

  if (!resource) {
    return notFound(
      `Resource not found with id ${params.resourceId} and version ${describeVersion(params.resourceVersion)} and collection ${params.resourceCollection}`,
      params.resourceCollection,
      params.resourceId
    );
  }

  const [events, commands, queries] = await Promise.all([
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
  ]);
  const messages = [...events, ...commands, ...queries];
  const summary = {
    id: resource.data.id,
    version: resource.data.version,
    name: resource.data.name || resource.data.id,
    collection: params.resourceCollection,
  };

  if (params.resourceCollection !== 'domains' && params.resourceCollection !== 'systems') {
    return {
      resource: summary,
      sends: (resource.data.sends || []).map((pointer: MessagePointer) => resolveMessagePointer(messages, pointer)),
      receives: (resource.data.receives || []).map((pointer: MessagePointer) => resolveMessagePointer(messages, pointer)),
    };
  }

  // A domain or system sends and receives what it and everything inside it does: `by` names who, e.g. services/orders
  const members = await getResourcesInside(resource);
  const collect = (direction: 'sends' | 'receives') => {
    const found = new Map<string, ReturnType<typeof resolveMessagePointer> & { by: string[] }>();
    for (const member of members) {
      for (const pointer of (member.data[direction] || []) as MessagePointer[]) {
        const message = resolveMessagePointer(messages, pointer);
        const key = `${message.collection ?? ''}/${message.id}@${message.version}`;
        const entry = found.get(key) ?? { ...message, by: [] };
        const by = `${member.collection}/${member.data.id}`;
        if (!entry.by.includes(by)) entry.by.push(by);
        found.set(key, entry);
      }
    }
    return [...found.values()];
  };

  return {
    ...realIdNote(params.resourceId, resource),
    resource: summary,
    sends: collect('sends'),
    receives: collect('receives'),
  };
}

/**
 * Get schema or specifications for a resource
 */
export async function getSchemaForResource(params: { resourceId: string; resourceVersion?: string; resourceCollection: string }) {
  const resource = await findEntry(params.resourceCollection, params.resourceId, params.resourceVersion);

  if (!resource) {
    return notFound(
      `Resource not found with id ${params.resourceId} and version ${describeVersion(params.resourceVersion)} and collection ${params.resourceCollection}`,
      params.resourceCollection,
      params.resourceId
    );
  }

  if (MESSAGE_COLLECTIONS.has(params.resourceCollection)) {
    const schemaEntries = await getCollection('schemas');
    const schemas = schemaEntries.filter(
      (schema) =>
        schema.data.message.collectionName === params.resourceCollection &&
        schema.data.message.id === resource.data.id &&
        schema.data.message.version === resource.data.version
    );

    if (schemas.length > 0) {
      return schemas.map((schema) => ({
        id: schema.id,
        name: schema.data.name,
        ref: schema.data.ref,
        format: schema.data.format,
        source: schema.data.source,
        code: schema.data.content || '',
      }));
    }
  }

  const files = [
    ...(resource.data.schemaPath
      ? [{ path: resource.data.schemaPath, format: getSchemaFormatFromURL(resource.data.schemaPath) }]
      : []),
    ...processSpecifications(resource.data.specifications).map((spec) => ({
      name: spec.name,
      path: spec.path,
      format: spec.type === 'generic' ? getSpecificationCodeLanguage(spec.path) : spec.type,
    })),
  ];

  // Read from beside the resource's own file (paths are relative to it); files that can't be read are left out
  const schemas = files.flatMap((file) => {
    try {
      return [{ ...file, code: fs.readFileSync(getAbsoluteFilePathForAstroFile(resource.filePath ?? '', file.path), 'utf-8') }];
    } catch {
      return [];
    }
  });

  if (schemas.length > 0) return schemas;

  return { message: 'No schemas found for this resource' };
}

/**
 * Find all resources owned by a specific team or user
 */
export async function findResourcesByOwner(params: { ownerId: string }) {
  const collectionsToSearch = [
    'events',
    'commands',
    'queries',
    'agents',
    'services',
    'domains',
    'flows',
    'channels',
    'entities',
    'adrs',
    'proposals',
    'containers',
    'diagrams',
    'data-products',
  ] as const;

  const results: Array<{ collection: string; id: string; version?: string; name: string }> = [];

  for (const collectionName of collectionsToSearch) {
    const resources = await getCollection(collectionName);

    for (const resource of resources) {
      const owners = (resource.data as any).owners || [];
      const ownerIds = owners.map((o: any) => (typeof o === 'string' ? o : o.id));

      if (ownerIds.includes(params.ownerId)) {
        results.push({
          collection: collectionName,
          id: (resource.data as any).id,
          version: (resource.data as any).version,
          name: (resource.data as any).name || (resource.data as any).id,
        });
      }
    }
  }

  if (results.length === 0) {
    return { message: `No resources found owned by: ${params.ownerId}`, resources: [] };
  }

  return { ownerId: params.ownerId, totalCount: results.length, resources: results };
}

/**
 * Get resources that produce (send) a specific message
 */
export async function getProducersOfMessage(params: { messageId: string; messageVersion?: string; messageCollection: string }) {
  const message = await findEntry(params.messageCollection, params.messageId, params.messageVersion);

  if (!message) {
    return notFound(
      `Message not found: ${params.messageId} (${describeVersion(params.messageVersion)}) in ${params.messageCollection}`,
      params.messageCollection,
      params.messageId
    );
  }

  const producers = await getResourcesThat('sends', message);

  return {
    ...realIdNote(params.messageId, message),
    message: {
      id: message.data.id,
      version: message.data.version,
      collection: params.messageCollection,
    },
    producers: producers.map((s) => ({
      id: (s.data as any).id,
      version: (s.data as any).version,
      name: (s.data as any).name || (s.data as any).id,
      collection: s.collection,
    })),
    count: producers.length,
  };
}

export async function getC4Diagram(params: { viewId?: string }) {
  const projectRoot = process.env.PROJECT_DIR || process.cwd();
  const sources = await discoverLikeC4Sources(projectRoot);
  const availableViews = sources.flatMap((source) => source.views);

  if (sources.length === 0) {
    return {
      message: 'No LikeC4 source files found in this EventCatalog project',
      sources: [],
      totalSourceFiles: 0,
      totalViews: 0,
    };
  }

  if (!params.viewId) {
    return {
      message: 'LikeC4 source files found',
      sources,
      totalSourceFiles: sources.length,
      totalViews: availableViews.length,
    };
  }

  const matchingViews = availableViews.filter((view) => view.id === params.viewId);

  if (matchingViews.length === 0) {
    return {
      error: `LikeC4 view not found: ${params.viewId}`,
      availableViews,
    };
  }

  return {
    viewId: params.viewId,
    matchingViews,
    sources,
    totalSourceFiles: sources.length,
  };
}

/**
 * Get resources that consume (receive) a specific message
 */
export async function getConsumersOfMessage(params: { messageId: string; messageVersion?: string; messageCollection: string }) {
  const message = await findEntry(params.messageCollection, params.messageId, params.messageVersion);

  if (!message) {
    return notFound(
      `Message not found: ${params.messageId} (${describeVersion(params.messageVersion)}) in ${params.messageCollection}`,
      params.messageCollection,
      params.messageId
    );
  }

  const consumers = await getResourcesThat('receives', message);

  return {
    ...realIdNote(params.messageId, message),
    message: {
      id: message.data.id,
      version: message.data.version,
      collection: params.messageCollection,
    },
    consumers: consumers.map((s) => ({
      id: (s.data as any).id,
      version: (s.data as any).version,
      name: (s.data as any).name || (s.data as any).id,
      collection: s.collection,
    })),
    count: consumers.length,
  };
}

/**
 * Analyze the impact of changing a message (event, command, query)
 * Returns all affected services (producers and consumers) and their owners
 */
export async function analyzeChangeImpact(params: { messageId: string; messageVersion?: string; messageCollection: string }) {
  const message = await findEntry(params.messageCollection, params.messageId, params.messageVersion);

  if (!message) {
    return notFound(
      `Message not found: ${params.messageId} (${describeVersion(params.messageVersion)}) in ${params.messageCollection}`,
      params.messageCollection,
      params.messageId
    );
  }
  const messageVersion = message.data.version;

  const [producers, consumers] = await Promise.all([getResourcesThat('sends', message), getResourcesThat('receives', message)]);

  // Collect all affected teams/owners
  const affectedOwners = new Set<string>();
  [...producers, ...consumers].forEach((service) => {
    const owners = (service.data as any).owners || [];
    owners.forEach((o: any) => {
      const ownerId = typeof o === 'string' ? o : o.id;
      affectedOwners.add(ownerId);
    });
  });

  // Also check message owners
  const messageOwners = (message.data as any).owners || [];
  messageOwners.forEach((o: any) => {
    const ownerId = typeof o === 'string' ? o : o.id;
    affectedOwners.add(ownerId);
  });

  return {
    ...realIdNote(params.messageId, message),
    message: {
      id: message.data.id,
      version: messageVersion,
      collection: params.messageCollection,
      name: (message.data as any).name || message.data.id,
    },
    impact: {
      producerCount: producers.length,
      consumerCount: consumers.length,
      totalResourcesAffected: new Set([...producers, ...consumers].map((s) => `${s.collection}:${(s.data as any).id}`)).size,
      totalServicesAffected: new Set(
        [...producers, ...consumers].filter((s) => s.collection === 'services').map((s) => (s.data as any).id)
      ).size,
      totalAgentsAffected: new Set(
        [...producers, ...consumers].filter((s) => s.collection === 'agents').map((s) => (s.data as any).id)
      ).size,
      // Containers sending or receiving the message themselves (e.g. change data capture, a sink connector)
      totalDataStoresAffected: new Set(
        [...producers, ...consumers].filter((s) => s.collection === 'containers').map((s) => (s.data as any).id)
      ).size,
      teamsAffected: Array.from(affectedOwners),
    },
    producers: producers.map((s) => ({
      id: (s.data as any).id,
      version: (s.data as any).version,
      name: (s.data as any).name || (s.data as any).id,
      collection: s.collection,
      owners: (s.data as any).owners || [],
    })),
    consumers: consumers.map((s) => ({
      id: (s.data as any).id,
      version: (s.data as any).version,
      name: (s.data as any).name || (s.data as any).id,
      collection: s.collection,
      owners: (s.data as any).owners || [],
    })),
  };
}

/**
 * Get detailed information about a flow (state machine / business process)
 * Returns the flow with its steps, description, and related services
 */
export async function explainBusinessFlow(params: { flowId: string; flowVersion?: string }) {
  const flow = await findEntry('flows', params.flowId, params.flowVersion);

  if (!flow) {
    return notFound(`Flow not found: ${params.flowId} (${describeVersion(params.flowVersion)})`, 'flows', params.flowId);
  }

  // Get related services and agents that use this flow
  const [services, agents] = await Promise.all([getCollection('services'), getCollection('agents')]);
  const relatedServices = services.filter((service) => {
    const flows = (service.data as any).flows || [];
    return flows.some((f: any) => f.id === flow.data.id);
  });
  const relatedAgents = agents.filter((agent) => {
    const flows = (agent.data as any).flows || [];
    return flows.some((f: any) => f.id === flow.data.id);
  });

  return {
    ...realIdNote(params.flowId, flow),
    flow: {
      id: (flow.data as any).id,
      version: (flow.data as any).version,
      name: (flow.data as any).name || (flow.data as any).id,
      summary: (flow.data as any).summary,
      owners: (flow.data as any).owners || [],
      steps: (flow.data as any).steps || [],
      mermaid: (flow.data as any).mermaid,
    },
    // Include the markdown content which often contains detailed business logic
    content: flow.body,
    relatedServices: relatedServices.map((s) => ({
      id: (s.data as any).id,
      version: (s.data as any).version,
      name: (s.data as any).name || (s.data as any).id,
    })),
    relatedAgents: relatedAgents.map((a) => ({
      id: (a.data as any).id,
      version: (a.data as any).version,
      name: (a.data as any).name || (a.data as any).id,
    })),
  };
}

// ============================================
// Team and User tools (no versions)
// ============================================

/**
 * Get all teams with optional pagination
 */
export async function getTeams(params: { cursor?: string }) {
  const teams = await getCollection('teams');
  const allResults = teams.map((team: any) => ({
    id: team.data.id,
    name: team.data.name,
    email: team.data.email,
    slackDirectMessageUrl: team.data.slackDirectMessageUrl,
    members: team.data.members || [],
  }));

  const paginatedResult = paginate(allResults, params.cursor);

  if ('error' in paginatedResult) {
    return paginatedResult;
  }

  return {
    teams: paginatedResult.items,
    nextCursor: paginatedResult.nextCursor,
    totalCount: paginatedResult.totalCount,
  };
}

/**
 * Get a specific team by id
 */
export async function getTeam(params: { id: string }) {
  const teams = await getCollection('teams');
  const team = teams.find((t: any) => t.data.id === params.id);

  if (!team) {
    return { error: `Team not found: ${params.id}` };
  }

  return {
    id: team.data.id,
    name: team.data.name,
    email: team.data.email,
    slackDirectMessageUrl: team.data.slackDirectMessageUrl,
    members: team.data.members || [],
    summary: team.data.summary,
    content: team.body,
  };
}

/**
 * Get all users with optional pagination
 */
export async function getUsers(params: { cursor?: string }) {
  const users = await getCollection('users');
  const allResults = users.map((user: any) => ({
    id: user.data.id,
    name: user.data.name,
    email: user.data.email,
    role: user.data.role,
    slackDirectMessageUrl: user.data.slackDirectMessageUrl,
  }));

  const paginatedResult = paginate(allResults, params.cursor);

  if ('error' in paginatedResult) {
    return paginatedResult;
  }

  return {
    users: paginatedResult.items,
    nextCursor: paginatedResult.nextCursor,
    totalCount: paginatedResult.totalCount,
  };
}

/**
 * Get a specific user by id
 */
export async function getUser(params: { id: string }) {
  const users = await getCollection('users');
  const user = users.find((u: any) => u.data.id === params.id);

  if (!user) {
    return { error: `User not found: ${params.id}` };
  }

  return {
    id: user.data.id,
    name: user.data.name,
    email: user.data.email,
    role: user.data.role,
    slackDirectMessageUrl: user.data.slackDirectMessageUrl,
    summary: (user.data as any).summary,
    content: user.body,
  };
}

// ============================================
// Schema-based resource lookup
// ============================================

/**
 * Find a message resource and its producers/consumers by id and version
 * Designed to be used with schema files that contain x-eventcatalog-id extensions
 * If no version is provided, returns the latest version
 */
export async function findMessageBySchemaId(params: {
  messageId: string;
  messageVersion?: string;
  collection?: 'events' | 'commands' | 'queries';
}) {
  const collectionsToSearch = params.collection ? [params.collection] : (['events', 'commands', 'queries'] as const);

  const collections = await Promise.all(
    collectionsToSearch.map(async (name) => ({ name, entries: (await getCollection(name)) as any[] }))
  );

  // A message with exactly this id comes first, in any of the collections: only when there is none is the id read as a
  // name or acronym (see resolveId), or an event the id happens to describe would be returned in place of the command
  const find = (id: (entries: any[]) => string) => {
    for (const { name, entries } of collections) {
      const resource = getItemsFromCollectionByIdAndSemverOrLatest(entries, id(entries), params.messageVersion)[0];
      if (resource) return { resource, collectionName: name };
    }
  };
  const found = find(() => params.messageId) ?? find((entries) => resolveId(entries, params.messageId));

  if (found) {
    const { resource, collectionName } = found;
    const [producers, consumers] = await Promise.all([
      getResourcesThat('sends', resource),
      getResourcesThat('receives', resource),
    ]);

    return {
      resource: {
        id: (resource.data as any).id,
        version: (resource.data as any).version,
        name: (resource.data as any).name,
        collection: collectionName,
        summary: (resource.data as any).summary,
        owners: (resource.data as any).owners || [],
      },
      producers: producers.map((s) => ({
        id: (s.data as any).id,
        version: (s.data as any).version,
        name: (s.data as any).name || (s.data as any).id,
        collection: s.collection,
      })),
      consumers: consumers.map((s) => ({
        id: (s.data as any).id,
        version: (s.data as any).version,
        name: (s.data as any).name || (s.data as any).id,
        collection: s.collection,
      })),
    };
  }

  return {
    error: `Message not found: ${params.messageId}${params.messageVersion ? ` (version ${params.messageVersion})` : ''}`,
  };
}

// ============================================
// Ubiquitous Language (DDD)
// ============================================

const toUbiquitousLanguageTermResult = (
  term: any,
  domain: { id: string; name: string },
  isDuplicate: boolean,
  parentDomainId?: string
) => ({
  id: term.id,
  term: term.name,
  summary: term.summary,
  description: term.description || term.summary,
  icon: term.icon,
  domainId: domain.id,
  domainName: domain.name,
  ...(parentDomainId ? { isSubdomain: true, parentDomainId } : {}),
  isDuplicate,
});

/**
 * Get ubiquitous language terms, optionally filtered to the terms matching `term`.
 * With a domainId, returns that domain's terms and its subdomains' terms.
 * Without one, returns the terms of every domain (paginated), keeping each domain's meaning of a term separate.
 */
export async function explainUbiquitousLanguageTerms(params: {
  domainId?: string;
  domainVersion?: string;
  term?: string;
  cursor?: string;
}) {
  const search = params.term?.trim().toLowerCase();
  const matchesSearch = (term: { id: string; term: string }) =>
    !search || term.term.toLowerCase().includes(search) || term.id.toLowerCase().includes(search);

  if (!params.domainId) {
    const glossary = await getUbiquitousLanguageGlossary();
    const definedInSeveralDomains = getTermsDefinedInSeveralDomains(glossary);
    const isDuplicate = (term: { name: string }) => definedInSeveralDomains.has(term.name.toLowerCase());

    const terms = glossary
      .flatMap((domain) => [
        ...domain.terms.map((term) => toUbiquitousLanguageTermResult(term, domain, isDuplicate(term))),
        ...domain.subdomains.flatMap((subdomain) =>
          subdomain.terms.map((term) => toUbiquitousLanguageTermResult(term, subdomain, isDuplicate(term), subdomain.parentId))
        ),
      ])
      .filter(matchesSearch);

    const page = paginate(terms, params.cursor);
    if ('error' in page) return page;

    return {
      terms: page.items,
      nextCursor: page.nextCursor,
      totalCount: page.totalCount,
      duplicateTerms: Array.from(new Set(page.items.filter((term) => term.isDuplicate).map((term) => term.term.toLowerCase()))),
      message:
        terms.length === 0
          ? search
            ? `No ubiquitous language terms match "${params.term}"`
            : 'No ubiquitous language terms are defined in this catalog'
          : undefined,
    };
  }

  // getDomains resolves subdomains to their entries, which is what finds the subdomains' terms
  const domains = await getDomains({ getAllVersions: true });

  // Use the existing utility to find the domain by id and version (or latest)
  const matches = getItemsFromCollectionByIdAndSemverOrLatest(domains, resolveId(domains, params.domainId), params.domainVersion);
  const domain = matches[0];

  if (!domain) {
    return {
      error: `Domain not found: ${params.domainId}${params.domainVersion ? ` (version ${params.domainVersion})` : ''}`,
    };
  }

  // Get ubiquitous language including subdomains
  const ubiquitousLanguageData = await getUbiquitousLanguageWithSubdomains(domain as any);
  const { domain: domainUL, subdomains, duplicateTerms } = ubiquitousLanguageData;
  const domainName = (domain.data as any).name || domain.data.id;

  // Extract terms from domain's ubiquitous language
  const domainTerms = (domainUL?.data?.dictionary || [])
    .map((term: any) =>
      toUbiquitousLanguageTermResult(term, { id: domain.data.id, name: domainName }, duplicateTerms.has(term.name.toLowerCase()))
    )
    .filter(matchesSearch);

  // Extract terms from subdomains
  const subdomainTerms = subdomains
    .flatMap(({ subdomain, ubiquitousLanguage }) =>
      (ubiquitousLanguage?.data?.dictionary || []).map((term: any) =>
        toUbiquitousLanguageTermResult(
          term,
          { id: (subdomain.data as any).id, name: (subdomain.data as any).name || (subdomain.data as any).id },
          duplicateTerms.has(term.name.toLowerCase()),
          domain.data.id
        )
      )
    )
    .filter(matchesSearch);

  const allTerms = [...domainTerms, ...subdomainTerms];

  if (allTerms.length === 0) {
    return {
      domainId: domain.data.id,
      domainVersion: (domain.data as any).version,
      domainName,
      message: search
        ? `No ubiquitous language terms match "${params.term}" in this domain or its subdomains`
        : 'No ubiquitous language terms defined for this domain or its subdomains',
      terms: [],
      subdomainCount: subdomains.length,
    };
  }

  return {
    // A property rather than a spread, which would lose the other results' optional properties from this function's type
    note: realIdNote(params.domainId, domain).note,
    domainId: domain.data.id,
    domainVersion: (domain.data as any).version,
    domainName,
    terms: allTerms,
    totalCount: allTerms.length,
    domainTermCount: domainTerms.length,
    subdomainTermCount: subdomainTerms.length,
    subdomainCount: subdomains.length,
    duplicateTerms: Array.from(duplicateTerms),
  };
}

// ============================================
// Data Product tools
// ============================================

/**
 * Get the inputs (resources consumed) for a data product
 * Returns fully hydrated input resources
 */
export async function getDataProductInputs(params: { dataProductId: string; dataProductVersion?: string }) {
  const dataProduct = await findEntry('data-products', params.dataProductId, params.dataProductVersion);

  if (!dataProduct) {
    return notFound(
      `Data product not found: ${params.dataProductId} (${describeVersion(params.dataProductVersion)})`,
      'data-products',
      params.dataProductId
    );
  }

  const inputPointers = (dataProduct.data as any).inputs || [];

  if (inputPointers.length === 0) {
    return {
      dataProductId: dataProduct.data.id,
      dataProductVersion: dataProduct.data.version,
      message: 'No inputs found for this data product',
      inputs: [],
    };
  }

  // Fetch all collections that can be inputs (messages, channels, containers, services)
  const [allEvents, allCommands, allQueries, allChannels, allContainers, allServices] = await Promise.all([
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('channels'),
    getCollection('containers'),
    getCollection('services'),
  ]);

  const allResources = [...allEvents, ...allCommands, ...allQueries, ...allChannels, ...allContainers, ...allServices];

  // Hydrate inputs by finding matching resources
  const hydratedInputs = inputPointers
    .map((pointer: { id: string; version?: string }) => {
      const matches = getItemsFromCollectionByIdAndSemverOrLatest(allResources, pointer.id, pointer.version);
      const resource = matches[0];
      if (!resource) return null;

      return {
        id: (resource.data as any).id,
        version: (resource.data as any).version,
        name: (resource.data as any).name || (resource.data as any).id,
        summary: (resource.data as any).summary,
        collection: resource.collection,
      };
    })
    .filter(Boolean);

  return {
    ...realIdNote(params.dataProductId, dataProduct),
    dataProductId: dataProduct.data.id,
    dataProductVersion: dataProduct.data.version,
    dataProductName: (dataProduct.data as any).name || dataProduct.data.id,
    inputs: hydratedInputs,
    totalCount: hydratedInputs.length,
  };
}

/**
 * Get the outputs (resources produced) for a data product
 * Returns fully hydrated output resources with their contracts
 */
export async function getDataProductOutputs(params: { dataProductId: string; dataProductVersion?: string }) {
  const dataProduct = await findEntry('data-products', params.dataProductId, params.dataProductVersion);

  if (!dataProduct) {
    return notFound(
      `Data product not found: ${params.dataProductId} (${describeVersion(params.dataProductVersion)})`,
      'data-products',
      params.dataProductId
    );
  }

  const outputPointers = (dataProduct.data as any).outputs || [];

  if (outputPointers.length === 0) {
    return {
      dataProductId: dataProduct.data.id,
      dataProductVersion: dataProduct.data.version,
      message: 'No outputs found for this data product',
      outputs: [],
    };
  }

  // Fetch all collections that can be outputs (messages, channels, containers, services)
  const [allEvents, allCommands, allQueries, allChannels, allContainers, allServices] = await Promise.all([
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('channels'),
    getCollection('containers'),
    getCollection('services'),
  ]);

  const allResources = [...allEvents, ...allCommands, ...allQueries, ...allChannels, ...allContainers, ...allServices];

  // Hydrate outputs by finding matching resources and including contract info
  const hydratedOutputs = outputPointers
    .map((pointer: { id: string; version?: string; contract?: { path: string; name: string; type?: string } }) => {
      const matches = getItemsFromCollectionByIdAndSemverOrLatest(allResources, pointer.id, pointer.version);
      const resource = matches[0];
      if (!resource) return null;

      const result: any = {
        id: (resource.data as any).id,
        version: (resource.data as any).version,
        name: (resource.data as any).name || (resource.data as any).id,
        summary: (resource.data as any).summary,
        collection: resource.collection,
      };

      // Include contract information if present
      if (pointer.contract) {
        const absoluteContractPath = getAbsoluteFilePathForAstroFile(dataProduct.filePath ?? '', pointer.contract.path);
        let contractContent: string | null = null;

        try {
          contractContent = fs.readFileSync(absoluteContractPath, 'utf-8');
        } catch {
          // File may not be accessible
        }

        result.contract = {
          name: pointer.contract.name,
          path: pointer.contract.path,
          format: getSchemaFormatFromURL(pointer.contract.path),
          type: pointer.contract.type,
          content: contractContent,
        };
      }

      return result;
    })
    .filter(Boolean);

  return {
    ...realIdNote(params.dataProductId, dataProduct),
    dataProductId: dataProduct.data.id,
    dataProductVersion: dataProduct.data.version,
    dataProductName: (dataProduct.data as any).name || dataProduct.data.id,
    outputs: hydratedOutputs,
    totalCount: hydratedOutputs.length,
  };
}

// ============================================
// Architecture Diagram (Mermaid) tools
// ============================================

/** The field a diagram node keeps its resource in, and that resource's collection, by node type */
const DIAGRAM_NODE_RESOURCES: Record<string, [field: string, collection: string]> = {
  services: ['service', 'services'],
  service: ['service', 'services'],
  agents: ['agent', 'agents'],
  agent: ['agent', 'agents'],
  events: ['message', 'events'],
  event: ['message', 'events'],
  commands: ['message', 'commands'],
  command: ['message', 'commands'],
  queries: ['message', 'queries'],
  query: ['message', 'queries'],
  channels: ['channel', 'channels'],
  channel: ['channel', 'channels'],
  domains: ['domain', 'domains'],
  domain: ['domain', 'domains'],
  'context-domain': ['domain', 'domains'],
  'domain-group': ['domain', 'domains'],
  group: ['domain', 'domains'],
  systems: ['system', 'systems'],
  system: ['system', 'systems'],
  'system-group': ['system', 'systems'],
  flows: ['flow', 'flows'],
  flow: ['flow', 'flows'],
  data: ['data', 'containers'],
  container: ['data', 'containers'],
  'data-products': ['dataProduct', 'data-products'],
  'data-product': ['dataProduct', 'data-products'],
  entities: ['entity', 'entities'],
  entity: ['entity', 'entities'],
};

/**
 * The docs link for each resource in a diagram, by its name. Mermaid ids and labels aren't resource ids (e.g. the channel
 * `payments.outcomes` is `payments_outcomes_1_0_0`, labelled "Payments Outcomes"), so links built from them are broken.
 */
export const getDiagramLinks = (nodes: { type?: string; hidden?: boolean; data?: any }[]) => {
  const links: Record<string, string> = {};
  for (const node of nodes) {
    const [field, collection] = (!node.hidden && DIAGRAM_NODE_RESOURCES[node.type ?? '']) || [];
    const resource = field ? node.data?.[field] : undefined;
    const id = resource?.data?.id ?? resource?.id;
    const version = resource?.data?.version ?? resource?.version;
    if (!id || !version) continue;
    const name = resource?.data?.name ?? resource?.name ?? id;
    const link = `/docs/${collection}/${id}/${version}`;
    // Two resources with one name (e.g. a domain and a service) are told apart by their collection
    links[links[name] && links[name] !== link ? `${name} (${collection})` : name] = link;
  }
  return links;
};

/**
 * Get the architecture diagram for a resource as Mermaid code
 * Returns flowchart syntax that can be rendered or used for understanding architecture
 */
export async function getArchitectureDiagramAsMermaid(params: {
  resourceId: string;
  resourceVersion?: string;
  resourceCollection: string;
  detail?: ArchitectureDiagramDetail;
}) {
  const { resourceCollection, detail = 'full' } = params;

  // Validate the collection is supported for visualisation
  if (!isArchitectureDiagramCollection(resourceCollection)) {
    return {
      error: `Collection '${resourceCollection}' does not support architecture diagrams. Supported collections: ${ARCHITECTURE_DIAGRAM_COLLECTIONS.join(', ')}`,
    };
  }

  const resource = await findEntry(resourceCollection, params.resourceId, params.resourceVersion);
  if (!resource) {
    return notFound(
      `Resource not found: ${params.resourceId} (${describeVersion(params.resourceVersion)}) in ${resourceCollection}`,
      resourceCollection,
      params.resourceId
    );
  }
  const resourceId: string = resource.data.id;
  const resourceVersion: string = resource.data.version;

  try {
    const { nodes, edges } = await getArchitectureDiagramGraph({
      collection: resourceCollection,
      id: resourceId,
      version: resourceVersion,
      detail,
    });

    if (!nodes || nodes.length === 0) {
      return {
        error: `No diagram data available for ${resourceCollection}/${resourceId} (v${resourceVersion})`,
      };
    }

    // Convert to mermaid
    const mermaidCode = convertToMermaid(nodes, edges, {
      includeStyles: true,
      direction: 'LR',
    });

    return {
      ...realIdNote(params.resourceId, resource),
      resourceId,
      resourceVersion,
      resourceCollection,
      detail,
      mermaidCode,
      links: getDiagramLinks(nodes),
      nodeCount: nodes.length,
      edgeCount: edges.length,
      visualiserUrl: `/visualiser/${resourceCollection}/${resourceId}/${resourceVersion}`,
    };
  } catch (error) {
    console.error('Error generating mermaid diagram:', error);
    return {
      error: `Failed to generate diagram for ${resourceCollection}/${resourceId} (v${resourceVersion})`,
    };
  }
}

// ============================================
// Custom Documentation Tools
// ============================================

const CACHE_ENABLED = process.env.DISABLE_EVENTCATALOG_CACHE !== 'true';
let cachedDocsSearchIndex: DocsSearchIndex | null = null;

const findCustomDocByIdOrSlug = (docs: any[], idOrSlug: string) => {
  const normalized = idOrSlug.toLowerCase().trim();
  return (
    docs.find((doc) => doc.id.toLowerCase() === normalized) ?? docs.find((doc) => doc.data.slug?.toLowerCase() === normalized)
  );
};

const getDocsSearchIndex = async (): Promise<DocsSearchIndex> => {
  if (CACHE_ENABLED && cachedDocsSearchIndex) {
    return cachedDocsSearchIndex;
  }

  const docs = await getCollection('customPages');
  cachedDocsSearchIndex = buildDocsSearchIndex(
    docs.map((doc: any) => ({
      id: doc.id,
      title: doc.data.title,
      summary: doc.data.summary,
      body: doc.body,
    }))
  );

  return cachedDocsSearchIndex;
};

/** The link to a custom documentation page: models can't work it out from the page's id (docs/operations/runbook) */
const customDocLink = (docId: string) => `/docs/custom/${docId.replace('docs/', '')}`;

/**
 * List custom documentation pages (metadata only, no page content)
 */
export async function getCustomDocs(params: { cursor?: string; search?: string }) {
  const docs = await getCollection('customPages');
  let allResults = docs.map((doc: any) => ({
    id: doc.id,
    link: customDocLink(doc.id),
    title: doc.data.title,
    summary: doc.data.summary,
    ...(doc.data.slug && { slug: doc.data.slug }),
  }));

  if (params.search) {
    const searchTerm = params.search.toLowerCase().trim();
    allResults = allResults.filter(
      (doc: any) =>
        doc.id?.toLowerCase().includes(searchTerm) ||
        doc.title?.toLowerCase().includes(searchTerm) ||
        doc.summary?.toLowerCase().includes(searchTerm)
    );
  }

  const paginatedResult = paginate(allResults, params.cursor);

  if ('error' in paginatedResult) {
    return paginatedResult;
  }

  return {
    docs: paginatedResult.items,
    nextCursor: paginatedResult.nextCursor,
    totalCount: paginatedResult.totalCount,
  };
}

/**
 * Full-text search across custom documentation pages.
 * Matches at the section level so results point at the relevant part of a page.
 */
export async function searchCustomDocs(params: { query: string; limit?: number }) {
  const query = params.query?.trim();

  if (!query) {
    return { error: 'A search query is required' };
  }

  const index = await getDocsSearchIndex();
  // Without the score: results are already in order, and the number means nothing to a model
  const results = index.search(query, { limit: params.limit }).map(({ score, ...hit }) => ({
    ...hit,
    link: customDocLink(hit.docId),
  }));

  return { results, totalCount: results.length };
}

/**
 * Get the full markdown content of a custom documentation page by id or slug.
 * Pass a section heading to get just that section of the page.
 */
export async function getCustomDoc(params: { id: string; section?: string }) {
  const docs = await getCollection('customPages');
  const doc = findCustomDocByIdOrSlug(docs, params.id);

  if (!doc) {
    return { error: `Custom documentation page not found: ${params.id}` };
  }

  const { title, summary, slug, owners } = doc.data;
  const metadata = {
    id: doc.id,
    link: customDocLink(doc.id),
    title,
    summary,
    ...(slug && { slug }),
    ...(owners && { owners }),
  };

  if (params.section) {
    const requestedSection = params.section.toLowerCase().trim();
    const sections = chunkMarkdownByHeadings(doc.body ?? '');
    const section = sections.find((chunk) => chunk.heading?.toLowerCase() === requestedSection);

    if (!section) {
      const availableSections = sections
        .map((chunk) => chunk.heading)
        .filter(Boolean)
        .join(', ');
      return {
        error: `Section "${params.section}" not found in ${doc.id}. Available sections: ${availableSections || 'none'}`,
      };
    }

    return { ...metadata, section: section.heading, markdown: section.content };
  }

  return { ...metadata, markdown: doc.body ?? '' };
}

// ============================================
// Tool metadata (descriptions)
// ============================================

export const toolDescriptions = {
  getResources:
    'Use this tool to find resources in EventCatalog, or to list a collection (events, commands, queries, services, agents, domains, systems, flows, channels, entities, containers, data products, diagrams, ADRs or proposals). With a search term and no collection it searches every collection at once (id, name and summary, best matches first; a name written differently or as an acronym also matches) and each result says which collection it is in. Supports pagination via cursor.',
  getResource:
    'Use this tool to get a specific resource from EventCatalog by its id. Returns the frontmatter and markdown documentation. Omit the version to get the latest version.',
  getMessagesProducedOrConsumedByResource:
    'Use this tool to get the messages (events, commands, queries) a service, agent, data store (container), domain or system sends and receives. Data stores can send and receive messages themselves, e.g. change data capture from a database, or a sink connector loading a topic into a warehouse. Each message is resolved to its catalog id, version, name and summary; messages that are referenced but not documented in the catalog are marked notFound. For a domain or system, this includes what the services, agents, data stores, systems and subdomains inside it send and receive, and each message lists `by`: the resources that send or receive it (e.g. services/order-service). Omit the version to use the latest version of the resource.',
  getSchemaForResource:
    'Use this tool to get the schema or specifications (openapi, asyncapi, graphql or generic specifications such as XML, JSON or YAML files) for a resource by its id and version',
  findResourcesByOwner:
    'Use this tool to find all resources (agents, services, events, commands, etc.) owned by a specific team or user',
  getProducersOfMessage:
    'Use this tool to find which services, agents, data stores (containers, e.g. change data capture from a database) or domains produce (send) a specific message (event, command, or query). Only the latest versions of those resources are included.',
  getConsumersOfMessage:
    'Use this tool to find which services, agents, data stores (containers, e.g. a warehouse loaded by a sink connector) or domains consume (receive) a specific message (event, command, or query). Only the latest versions of those resources are included.',
  getC4Diagram:
    'Use this tool to get the C4 diagram (or likeC4) in EventCatalog. These files usually have a .c4 extension on them',
  analyzeChangeImpact:
    'Use this tool to analyze the impact of changing a message. Returns all affected services, agents, data stores and domains (producers and consumers), the teams that own them, and the blast radius of the change',
  explainBusinessFlow:
    'Use this tool to get detailed information about a business flow (state machine). Returns the flow definition, steps, mermaid diagram if available, and related agents and services',
  getTeams:
    'Use this tool to get all teams in EventCatalog. Teams are groups of users that own resources. Supports pagination via cursor.',
  getTeam: 'Use this tool to get a specific team by its id. Returns team details including members.',
  getUsers:
    'Use this tool to get all users in EventCatalog. Users are individuals who can own resources or be members of teams. Supports pagination via cursor.',
  getUser: 'Use this tool to get a specific user by their id. Returns user details including role and contact info.',
  findMessageBySchemaId:
    'Use this tool when a user shares a schema file (Avro, JSON Schema, Protobuf) and wants to find it in EventCatalog. Look for "x-eventcatalog-id" and "x-eventcatalog-version" in the schema - these may be properties in the schema OR in comments (e.g. // x-eventcatalog-id: OrderCreated). Pass the id as messageId. If version exists, pass it as messageVersion, otherwise omit it to get the latest version. Returns the message resource along with its producers and consumers.',
  explainUbiquitousLanguageTerms:
    "Use this tool to find out what a business term means, or to get the ubiquitous language (Domain-Driven Design glossary) of a domain or of every domain. Pass domainId for a domain's terms and its subdomains' terms, term to find a term by name, or neither for the whole glossary. The same term can mean different things in different domains: each domain's meaning is returned separately and duplicates are flagged.",
  getDataProductInputs:
    'Use this tool to get the inputs (resources consumed) for a data product. Returns fully hydrated input resources with their id, version, name, summary, and collection type.',
  getDataProductOutputs:
    'Use this tool to get the outputs (resources produced) for a data product. Returns fully hydrated output resources with their id, version, name, summary, collection type, and data contracts (if defined). Data contracts include the contract name, path, format, type, and content.',
  getArchitectureDiagramAsMermaid:
    'Use this tool first when you need an overview of how part of the architecture fits together. Returns the architecture diagram for a resource as Mermaid flowchart code, built the same way as its Diagram page in EventCatalog: the resources it connects to (services, agents, systems, domains, events, commands, queries, channels, data stores), with labelled edges (e.g. publishes, subscribes to, invokes), and `links`: the docs link for each resource in it, by name. Mermaid node ids are not resource ids: link resources with `links`, never by building a URL from a node id or label. Systems and domains appear as subgraphs, so you can see what is inside a boundary and what is outside it. For domains and systems, pass detail "overview" for just the domains, systems and their relationships (smaller), or "full" (default) to include services, messages and channels. One call replaces walking producers and consumers one at a time, and the Mermaid can be shown to the user or added to docs and pull requests. Supported collections: events, commands, queries, agents, services, domains, systems, flows, containers, data-products.',
  getCustomDocs:
    'Use this tool to list the custom documentation pages in EventCatalog (guides, runbooks, architecture notes, onboarding docs, etc.). Returns page ids, titles, and summaries without page content. Supports pagination via cursor and filtering by search term (searches title, id, and summary).',
  searchCustomDocs:
    'Use this tool to search the full text of custom documentation pages in EventCatalog. Returns the best matching sections, each with the page id, its link, section heading, and a short snippet. Link a page with its `link`, never a URL built from its id. To read more, call getCustomDoc with the returned page id (and optionally the section heading). Reformulate the query and search again if the first results are not relevant. If you are unsure where to find something, or the structured catalog tools have not answered the question, search here - custom documentation often contains guides, runbooks, and context not captured elsewhere in the catalog. An empty result may simply mean the catalog has no custom documentation on the topic.',
  getCustomDoc:
    'Use this tool to get the full markdown content of a custom documentation page by its id or slug. Optionally pass a section heading to get only that section - prefer this for large pages to keep responses small.',
};
