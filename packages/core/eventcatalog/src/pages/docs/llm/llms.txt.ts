import { getCollection } from 'astro:content';
import config from '@config';
import type { APIRoute } from 'astro';

import { isLLMSTxtEnabled } from '@utils/feature';
import { getTermSummary, getUbiquitousLanguage } from '@utils/collections/domains';
import { getResourceDocs } from '@utils/collections/resource-docs';

const events = await getCollection('events');
const commands = await getCollection('commands');
const queries = await getCollection('queries');

const agents = await getCollection('agents');
const services = await getCollection('services');
const dataProducts = await getCollection('data-products');
const domains = await getCollection('domains');

const teams = await getCollection('teams');
const users = await getCollection('users');

const flows = await getCollection('flows');
const channels = await getCollection('channels');
const containers = await getCollection('containers');

const entities = await getCollection('entities');

const adrs = await getCollection('adrs');
const proposals = await getCollection('proposals');

const customDocs = await getCollection('customPages');
const resourceDocsList = await getResourceDocs();

const ubiquitousLanguages: Record<string, { id: string; version: string; properties: any }[]> = {};

for (const domain of domains) {
  const ubiquitousLanguagesForDomain = await getUbiquitousLanguage(domain);
  if (ubiquitousLanguagesForDomain.length > 0) {
    ubiquitousLanguages[domain.data.id] = ubiquitousLanguagesForDomain.map((item) => ({
      id: domain.data.id,
      version: domain.data.version,
      properties: item.data.dictionary,
    }));
  }
}

// Render the Ubiquitous Languages section
const renderUbiquitousLanguages = (baseUrl: string) => {
  return Object.entries(ubiquitousLanguages)
    .map(([domainId, items]) => {
      const domainName = domains.find((domain) => domain.data.id === domainId)?.data.name || domainId;
      const itemsList = items
        .map((item) => {
          // @ts-ignore
          const propertiesList = Object.entries(item.properties)
            .map(([key, value]: any) => {
              const summary = getTermSummary(value);
              return `    - [${value.name}${summary ? `: - ${summary}` : ''}](${baseUrl}/docs/domains/${domainId}/language.mdx)`;
            })
            .join('\n');
          return propertiesList;
        })
        .join('\n');
      return `- ${domainName} Domain\n${itemsList}`;
    })
    .join('\n');
};

// render the entities from the domain list
const renderEntities = (baseUrl: string) => {
  const domainsWithEntities = domains.filter((domain) => domain.data.entities?.length && domain.data.entities.length > 0);

  if (domainsWithEntities.length === 0) {
    return '';
  }

  return domainsWithEntities
    .map((domain) => {
      const entitiesList = domain.data.entities
        ?.map((entity) => {
          const entityItem = entities.find((e) => e.data.id === entity.id);
          return `    - [${entityItem?.data.name}](${baseUrl}/docs/entities/${entityItem?.data.id}/${entityItem?.data.version}.mdx) - ${entityItem?.data.summary}`;
        })
        .join('\n');
      return `- ${domain.data.name} Domain\n${entitiesList || ''}`;
    })
    .join('\n');
};

export const GET: APIRoute = async ({ params, request }) => {
  if (!isLLMSTxtEnabled()) {
    return new Response('llms.txt is not enabled for this Catalog.', { status: 404 });
  }

  const url = new URL(request.url);
  const baseUrl = process.env.LLMS_TXT_BASE_URL || `${url.origin}`;

  const formatVersionedItem = (item: any, type: string, extraParams?: string | string[]) => {
    const params = Array.isArray(extraParams) ? extraParams.join('&') : extraParams || '';
    const summary = item.data.summary?.trim();
    return `- [${item.data.name} - ${item.data.id} - ${item.data.version} ${params ? `- ${params}` : ''}](${baseUrl}/docs/${type}/${item.data.id}/${item.data.version}.mdx) ${summary ? `- ${summary}` : ''}`;
  };

  const formatSimpleItem = (item: any, type: string) =>
    `- [${item.id.replace('.mdx', '')}](${baseUrl}/docs/${type}/${item.data.id}.mdx) - ${item.data.name}`;

  const formatCustomDoc = (item: any, route: string) =>
    `- [${item.data.title}](${baseUrl}/${route}/${item.id.replace('docs\/', '')}.mdx) - ${item.data.summary || ''}`;

  const formatResourceDoc = (doc: any) => {
    const { resourceCollection, resourceId, resourceVersion, type, id } = doc.data;
    const title = doc.data.title || id || doc.id;
    const docUrl = `${baseUrl}/docs/${resourceCollection}/${resourceId}/${resourceVersion}/${type}/${id}.mdx`;
    return `- [${title}](${docUrl})${doc.data.summary ? ` - ${doc.data.summary}` : ''}`;
  };

  const renderResourceDocs = () => {
    const grouped = new Map<string, { resourceCollection: string; resourceId: string; resourceVersion: string; docs: any[] }>();

    for (const doc of resourceDocsList) {
      const { resourceCollection, resourceId, resourceVersion } = doc.data;
      const key = `${resourceCollection}:${resourceId}:${resourceVersion}`;
      let group = grouped.get(key);
      if (!group) {
        group = { resourceCollection, resourceId, resourceVersion, docs: [] };
        grouped.set(key, group);
      }
      group.docs.push(doc);
    }

    return Array.from(grouped.values())
      .map((group) => {
        const parentUrl = `${baseUrl}/docs/${group.resourceCollection}/${group.resourceId}/${group.resourceVersion}.mdx`;
        const heading = `### [${group.resourceId}](${parentUrl}) (${group.resourceCollection})`;
        return [heading, group.docs.map(formatResourceDoc).join('\n')].join('\n');
      })
      .join('\n\n');
  };

  const content = [
    `# ${config.organizationName} EventCatalog Documentation\n`,
    `> ${config.tagline}\n`,
    '## Events',
    events.map((item) => formatVersionedItem(item, 'events')).join('\n'),
    '\n## Commands',
    commands.map((item) => formatVersionedItem(item, 'commands')).join('\n'),
    '\n## Queries',
    queries.map((item) => formatVersionedItem(item, 'queries')).join('\n'),
    '\n## Agents',
    agents.map((item) => formatVersionedItem(item, 'agents')).join('\n'),
    '\n## Services',
    services.map((item) => formatVersionedItem(item, 'services')).join('\n'),
    '\n## Data Products',
    dataProducts.map((item) => formatVersionedItem(item, 'data-products')).join('\n'),
    '\n## Domains',
    domains.map((item) => formatVersionedItem(item, 'domains')).join('\n'),
    '\n## Flows',
    flows.map((item) => formatVersionedItem(item, 'flows')).join('\n'),
    '\n## Channels',
    channels
      .map((item) =>
        formatVersionedItem(item, 'channels', item.data.protocols?.map((protocol) => `protocol - ${protocol}`).join('&'))
      )
      .join('\n'),
    ...(Object.keys(ubiquitousLanguages).length > 0
      ? [
          '\n## Ubiquitous Language',
          `The whole glossary, with terms defined in more than one domain listed together: ${baseUrl}/docs/llm/ubiquitous-language.txt`,
          renderUbiquitousLanguages(baseUrl),
        ]
      : []),
    '\n## Containers (Databases, External Systems)',
    containers.map((item) => formatVersionedItem(item, 'containers')).join('\n'),
    '\n## Entities',
    renderEntities(baseUrl),
    ...(adrs.length > 0
      ? [
          '\n## Architecture Decision Records',
          adrs.map((item) => formatVersionedItem(item, 'adrs', `status - ${item.data.status}`)).join('\n'),
        ]
      : []),
    ...(proposals.length > 0
      ? [
          '\n## Proposals',
          proposals.map((item) => formatVersionedItem(item, 'proposals', `status - ${item.data.status}`)).join('\n'),
        ]
      : []),
    '\n## Teams',
    teams.map((item) => formatSimpleItem(item, 'teams')).join('\n'),
    '\n## Users',
    users.map((item) => formatSimpleItem(item, 'users')).join('\n'),
    ...(customDocs.length > 0
      ? ['\n## Custom Docs', customDocs.map((item) => formatCustomDoc(item, 'docs/custom')).join('\n')]
      : []),
    ...(resourceDocsList.length > 0 ? ['\n## Resource Docs', renderResourceDocs()] : []),
  ].join('\n');

  return new Response(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
