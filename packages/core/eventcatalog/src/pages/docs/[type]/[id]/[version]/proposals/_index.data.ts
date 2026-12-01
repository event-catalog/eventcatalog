import { isSSR } from '@utils/feature';
import { HybridPage } from '@utils/page-loaders/hybrid-page';
import { pageDataLoader } from '@utils/page-loaders/page-data-loader';
import {
  getProposals,
  PROPOSAL_OWNER_COLLECTIONS,
  resolveProposalPointers,
  type ProposalOwnerCollection,
} from '@utils/collections/proposals';

// The Proposals page lists the proposals a domain or system links to (`proposals:` in its frontmatter).
// A domain or system without any proposals in the catalog has no page, and every other resource type 404s.

type RouteParams = { type?: string; id?: string; version?: string };

const isProposalOwnerCollection = (type: string | undefined): type is ProposalOwnerCollection =>
  PROPOSAL_OWNER_COLLECTIONS.includes(type as ProposalOwnerCollection);

/** Every version of every domain and system that links to at least one proposal in the catalog. */
export const getProposalOwners = async (type: ProposalOwnerCollection) => {
  const [owners, proposals] = await Promise.all([pageDataLoader[type](), getProposals({ getAllVersions: false })]);
  return owners.filter((owner: any) => resolveProposalPointers(owner.data.proposals, proposals).length > 0);
};

export class Page extends HybridPage {
  static get prerender(): boolean {
    return !isSSR();
  }

  static async getStaticPaths(): Promise<Array<{ params: RouteParams; props: any }>> {
    if (isSSR()) {
      return [];
    }

    const paths: Array<{ params: RouteParams; props: any }> = [];
    for (const type of PROPOSAL_OWNER_COLLECTIONS) {
      for (const owner of await getProposalOwners(type)) {
        paths.push({ params: { type, id: owner.data.id, version: owner.data.version }, props: owner });
      }
    }
    return paths;
  }

  protected static async fetchData(params: RouteParams) {
    const { type, id, version } = params;
    if (!isProposalOwnerCollection(type) || !id || !version) {
      return null;
    }

    const owners = await getProposalOwners(type);
    return owners.find((owner: any) => owner.data.id === id && owner.data.version === version) ?? null;
  }
}
