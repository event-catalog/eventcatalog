// pages/discover/[type]/index.page.ts
import { isSSR } from '@utils/feature';
import { HybridPage } from '@utils/page-loaders/hybrid-page';
import { pageDataLoader } from '@utils/page-loaders/page-data-loader';

export class Page extends HybridPage {
  static get prerender(): boolean {
    return !isSSR();
  }

  static async getStaticPaths(): Promise<Array<{ params: any; props: any }>> {
    const { getFlows } = await import('@utils/collections/flows');
    const { getAgents } = await import('@utils/collections/agents');
    const { getAdrs } = await import('@utils/collections/adrs');
    const { getProposals } = await import('@utils/collections/proposals');
    const { getServices } = await import('@utils/collections/services');
    const { getDataProducts } = await import('@utils/collections/data-products');

    const getInternalServices = async () => (await getServices()).filter((s) => !s.data.externalSystem);
    const getExternalServices = async () => (await getServices()).filter((s) => s.data.externalSystem);

    const loaders = {
      ...pageDataLoader,
      agents: getAgents,
      adrs: getAdrs,
      proposals: getProposals,
      flows: getFlows,
      services: getInternalServices,
      'external-systems': getExternalServices,
      'data-products': getDataProducts,
    };

    const itemTypes = [
      'events',
      'agents',
      'adrs',
      'proposals',
      'commands',
      'queries',
      'domains',
      'systems',
      'services',
      'external-systems',
      'flows',
      'containers',
      'data-products',
    ] as const;
    const allItems = await Promise.all(itemTypes.map((type) => loaders[type]()));

    return allItems.flatMap((items, index) => ({
      params: {
        type: itemTypes[index],
      },
      props: {
        data: items,
        type: itemTypes[index],
      },
    }));
  }

  protected static async fetchData(params: any) {
    const { type } = params;

    if (!type) {
      return null;
    }

    const { getFlows } = await import('@utils/collections/flows');
    const { getAgents } = await import('@utils/collections/agents');
    const { getAdrs } = await import('@utils/collections/adrs');
    const { getProposals } = await import('@utils/collections/proposals');
    const { getServices } = await import('@utils/collections/services');
    const { getDataProducts } = await import('@utils/collections/data-products');

    const getInternalServices = async () => (await getServices()).filter((s) => !s.data.externalSystem);
    const getExternalServices = async () => (await getServices()).filter((s) => s.data.externalSystem);

    const loaders = {
      ...pageDataLoader,
      agents: getAgents,
      adrs: getAdrs,
      proposals: getProposals,
      flows: getFlows,
      services: getInternalServices,
      'external-systems': getExternalServices,
      'data-products': getDataProducts,
    };

    // An unknown type (e.g. a mistyped URL) has no discover page
    if (!Object.hasOwn(loaders, type)) {
      return null;
    }

    // @ts-ignore
    const items = await loaders[type]();

    return {
      type,
      data: items,
    };
  }
}
