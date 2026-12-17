import { createCollectionCache } from './collection-cache';
import type { CollectionTypes } from '@types';
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { getAdrs } from './adrs';
import { getProposals } from './proposals';
import { isArchivedVersion } from './util';

export type Team = CollectionEntry<'teams'>;
const cached = createCollectionCache<Team[]>();

export const getTeams = (): Promise<Team[]> => {
  return cached('all', loadTeams);
};

async function loadTeams(): Promise<Team[]> {
  // 1. Fetch all collections in parallel
  const [allTeams, allAgents, allDomains, allSystems, allServices, allEvents, allCommands, allQueries, allAdrs, allProposals] =
    await Promise.all([
      getCollection('teams'),
      getCollection('agents'),
      getCollection('domains'),
      getCollection('systems'),
      getCollection('services'),
      getCollection('events'),
      getCollection('commands'),
      getCollection('queries'),
      getAdrs({ getAllVersions: false }),
      getProposals({ getAllVersions: false }),
    ]);

  // 2. Build Owner Index: Map<OwnerID, Item[]>
  // This index groups all items (domains, services, etc.) by their owner IDs.
  // This allows O(1) lookup to find all items owned by a specific team.
  const ownershipMap = new Map<string, CollectionEntry<CollectionTypes>[]>();

  const addToIndex = (items: CollectionEntry<CollectionTypes>[]) => {
    for (const item of items) {
      if (item.data.owners && !isArchivedVersion(item.filePath)) {
        for (const owner of item.data.owners) {
          if (!ownershipMap.has(owner.id)) {
            ownershipMap.set(owner.id, []);
          }
          ownershipMap.get(owner.id)!.push(item);
        }
      }
    }
  };

  addToIndex(allAgents);
  addToIndex(allDomains);
  addToIndex(allSystems);
  addToIndex(allServices);
  addToIndex(allEvents);
  addToIndex(allCommands);
  addToIndex(allQueries);
  addToIndex(allAdrs);
  addToIndex(allProposals);

  // 3. Enrich teams using the ownership index
  const processedTeams = allTeams.map((team) => {
    const teamId = team.data.id;
    const ownedItems = ownershipMap.get(teamId) || [];

    // Categorize items
    const ownedAgents = ownedItems.filter((i) => i.collection === 'agents') as CollectionEntry<'agents'>[];
    const ownedDomains = ownedItems.filter((i) => i.collection === 'domains') as CollectionEntry<'domains'>[];
    const ownedSystems = ownedItems.filter((i) => i.collection === 'systems') as CollectionEntry<'systems'>[];
    const ownedServices = ownedItems.filter((i) => i.collection === 'services') as CollectionEntry<'services'>[];
    const ownedEvents = ownedItems.filter((i) => i.collection === 'events') as CollectionEntry<'events'>[];
    const ownedCommands = ownedItems.filter((i) => i.collection === 'commands') as CollectionEntry<'commands'>[];
    const ownedQueries = ownedItems.filter((i) => i.collection === 'queries') as CollectionEntry<'queries'>[];
    const ownedAdrs = ownedItems.filter((i) => i.collection === 'adrs') as CollectionEntry<'adrs'>[];
    const ownedProposals = ownedItems.filter((i) => i.collection === 'proposals') as CollectionEntry<'proposals'>[];

    return {
      ...team,
      data: {
        ...team.data,
        ownedAgents,
        ownedDomains,
        ownedSystems,
        ownedServices,
        ownedCommands,
        ownedQueries,
        ownedEvents,
        ownedAdrs,
        ownedProposals,
      },
    };
  });

  // order them by the name of the team
  processedTeams.sort((a, b) => {
    return (a.data.name || a.data.id).localeCompare(b.data.name || b.data.id);
  });

  return processedTeams;
}

/** The ids of a team's members that are in the catalog (members can name users that don't exist). */
export const getTeamMemberIds = (team: Team, userIds: ReadonlySet<string>): string[] =>
  (team.data.members ?? []).map((member) => member.id).filter((id) => userIds.has(id));
