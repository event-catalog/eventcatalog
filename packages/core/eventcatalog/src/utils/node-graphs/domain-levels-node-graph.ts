import { getDomains } from '@utils/collections/domains';
import { getNodesAndEdges as getSystemNodesAndEdges } from './systems-node-graph';
import { getNodesAndEdges as getServiceNodesAndEdges } from './services-node-graph';
import { getNodesAndEdgesForDomainSystems as getDomainContextNodesAndEdges } from './system-context-node-graph';
import { getServices } from '@utils/collections/services';
import { getAgents } from '@utils/collections/agents';
import { versionMatches, createVersionedMap, findInMap } from '@utils/collections/util';
import { getCollection } from 'astro:content';
import { createTriggerMessageNode } from './message-node-graph';
import {
  createEdge,
  generateIdForNode,
  getEdgeLabelForMessageAsSource,
  getEdgeLabelForServiceAsTarget,
} from '@utils/node-graphs/utils/utils';
import { layoutLevels } from '@utils/node-graphs/layout-node-graph';
import { getMessagesLabel, hideMessageNodes, isCarrier } from '@eventcatalog/visualiser/layout';

interface NodesAndEdgesProps {
  id: string;
  version: string;
  mode?: 'simple' | 'full';
  channelRenderMode?: 'single' | 'flat';
}

const CACHE_ENABLED = process.env.DISABLE_EVENTCATALOG_CACHE !== 'true';

type Graph = { nodes: any[]; edges: any[] };
type Tree = { domain: any; groupId: string; parentId?: string }[];
type Owners = Map<string, { domain: any; system?: any }>;

const MESSAGE_TYPES = new Set(['events', 'commands', 'queries']);
// Commands and queries belong to what receives them (it handles them), as events do to what sends them
const RECEIVER_OWNED_TYPES = new Set(['commands', 'queries']);
// What does work, so is owned by a domain (and system): services, agents and containers (data stores, drawn as `data`),
// which can send and receive messages themselves too
const SERVICE_TYPES = new Set(['services', 'agents', 'data']);

/** A resource's own data on its node: a service's, an agent's or a container's */
const resourceOf = (node: any) => node?.data?.service ?? node?.data?.agent ?? node?.data?.data;

const systemGroupId = (system: any) => `system-group-${system.data.id}-${system.data.version}`;
const CONTEXT_EDGE_PREFIX = 'context-';
const domainGroupId = (domain: any) => `domain-group-${domain.data.id}-${domain.data.version}`;
const domainNodeId = (domain: any) => `domain-${domain.data.id}-${domain.data.version}`;

/** Whether a node is inside a group (a domain or system), at any depth */
const isInside = (nodes: Map<string, any>, nodeId: string, groupId: string) => {
  for (let node = nodes.get(nodeId); node?.parentId; node = nodes.get(node.parentId)) {
    if (node.parentId === groupId) return true;
  }
  return false;
};

/**
 * Whether a node (or the services another domain stands for, `receivedBy`) says
 * it receives a message: its id, and its version (or range, or latest). Undefined
 * when it doesn't say what it receives
 */
const saysItReceives = (node: any, message: any, receivedBy?: any[]): boolean | undefined => {
  const receives = resourceOf(node)?.receives ?? receivedBy;
  if (!receives) return undefined;
  const { id, version } = message?.data?.message ?? {};
  return receives.some((pointer: any) => {
    const received = pointer.data ?? pointer;
    return received.id === id && versionMatches(version ?? '', received.version ?? 'latest');
  });
};

/**
 * What a message reaches, through any channels (not the channels themselves).
 * Past a channel, only what doesn't say it receives something else: a channel
 * can carry other messages, to consumers of their own
 */
const receiversThroughChannels = (messageId: string, nodes: Map<string, any>, receiversOf: Map<string, string[]>) => {
  const message = nodes.get(messageId);
  const receivers: string[] = [];
  const seen = new Set([messageId]);
  for (let current = [messageId]; current.length > 0; ) {
    const throughChannel = current[0] !== messageId;
    const next = current.flatMap((nodeId) => receiversOf.get(nodeId) ?? []).filter((nodeId) => !seen.has(nodeId));
    next.forEach((nodeId) => seen.add(nodeId));
    receivers.push(
      ...next.filter(
        (nodeId) =>
          nodes.get(nodeId)?.type !== 'channels' && (!throughChannel || saysItReceives(nodes.get(nodeId), message) !== false)
      )
    );
    current = next.filter((nodeId) => nodes.get(nodeId)?.type === 'channels');
  }
  return receivers;
};

/** A system shown as a single node (not expanded into what's inside it) */
const createSystemNode = (system: any, parentId?: string) => ({
  id: generateIdForNode(system),
  type: 'systems',
  parentId,
  position: { x: 0, y: 0 },
  data: {
    mode: 'full',
    system: {
      id: system.data.id,
      version: system.data.version,
      name: system.data.name,
      summary: system.data.summary,
      scope: system.data.scope,
    },
    servicesCount: (system.data.services || []).length,
    containersCount: (system.data.containers || []).length,
  },
});

/** A domain shown as a single card, with counts of what's in it */
const createDomainCard = (domain: any, { parentId, subdomain = false }: { parentId?: string; subdomain?: boolean } = {}) => {
  const systems = (domain.data.systems || []) as any[];
  return {
    id: domainNodeId(domain),
    type: 'context-domain',
    ...(parentId ? { parentId } : {}),
    position: { x: 0, y: 0 },
    data: {
      mode: 'full',
      domain: {
        id: domain.data.id,
        version: domain.data.version,
        name: domain.data.name,
        summary: domain.data.summary,
      },
      subdomain,
      systemsCount: systems.length,
      servicesCount:
        systems.reduce((count, system) => count + (system.data.services || []).length, 0) + (domain.data.services || []).length,
      entitiesCount: (domain.data.entities || []).length,
    },
  };
};

/**
 * Level 1: the domain with its subdomains and systems, its context (related
 * systems and actors) and the other domains its systems send messages to or
 * receive them from. Everything inside a system collapses into the system, and
 * anything else in a (sub)domain (e.g. a service not in a system) into the
 * domain, so edges connect domains, systems and actors. A subdomain without
 * systems is shown as a card. Messages a (sub)domain sends or receives itself
 * (`domainMessages`: by message, the boxes drawn with it) fold into it, as a
 * system's do into the system, when only one does (more than one, they connect
 * through the message instead, rather than to each other). `receivedBy` has
 * what the services other domains stand for receive, by the node shown for them.
 */
export const collapseSystems = (
  graph: Graph,
  systems: any[],
  contextNodes: Map<string, any>,
  subdomains: Map<string, any>,
  domainMessages: Map<string, Set<string>> = new Map(),
  receivedBy: Map<string, any[]> = new Map()
): Graph => {
  const nodesById = new Map(graph.nodes.map((node) => [node.id, node]));
  const systemsByGroupId = new Map<string, any>(systems.map((system: any) => [systemGroupId(system), system]));
  const ancestors = (nodeId: string) => {
    const ids: string[] = [];
    for (let node = nodesById.get(nodeId); node?.parentId; node = nodesById.get(node.parentId)) ids.push(node.parentId);
    return ids;
  };

  // Subdomains without systems (in them or their subdomains) become cards,
  // along with everything in them
  const withSystems = new Set([...systemsByGroupId.keys()].flatMap((groupId) => ancestors(groupId)));
  const cards = new Map<string, any>();
  subdomains.forEach((subdomain, groupId) => {
    if (withSystems.has(groupId) || ancestors(groupId).some((id) => subdomains.has(id) && !withSystems.has(id))) return;
    cards.set(groupId, createDomainCard(subdomain, { parentId: nodesById.get(groupId)?.parentId, subdomain: true }));
  });

  const sendersOf = new Map<string, string[]>();
  graph.edges.forEach((edge) => sendersOf.set(edge.target, [...(sendersOf.get(edge.target) ?? []), edge.source]));
  const carries = (nodeId: string) => nodesById.has(nodeId) && isCarrier(nodesById.get(nodeId));
  const isMessage = (nodeId: string) => MESSAGE_TYPES.has(nodesById.get(nodeId)?.type);
  const isChannel = (nodeId: string) => nodesById.get(nodeId)?.type === 'channels';

  // A message is shown as what sends it, not where it's drawn, which can be with
  // one of its consumers. Sent from more than one, it's left as it is (connecting
  // each sender to what receives it, rather than one to the rest). None when nothing sends it
  const senderHomes = new Map<string, string | undefined>();
  const senderHome = (nodeId: string): string | undefined => {
    if (!senderHomes.has(nodeId)) {
      const senders = new Set((sendersOf.get(nodeId) ?? []).filter((sender) => !carries(sender)).map(representative));
      const [sender] = [...senders];
      senderHomes.set(nodeId, senders.size > 1 ? nodeId : sender);
    }
    return senderHomes.get(nodeId);
  };

  // The node something is shown as: its system, the card of the subdomain it's
  // in, the (sub)domain it's in, or itself
  const representative = (nodeId: string): string => {
    const boxes = domainMessages.get(nodeId);
    if (boxes?.size === 1) return representative([...boxes][0]);
    const home = isMessage(nodeId) ? senderHome(nodeId) : undefined;
    if (home) return home;
    for (let node = nodesById.get(nodeId); node; node = node.parentId ? nodesById.get(node.parentId) : undefined) {
      const system: any = systemsByGroupId.get(node.id);
      if (system) return generateIdForNode(system);
      const card = cards.get(node.id);
      if (card) return card.id;
      if (node.type === 'domain-group' || node.type === 'context-domain') return node.id;
    }
    return nodeId;
  };

  const systemNodes = [...systemsByGroupId].map(([groupId, system]) => {
    const parentId = nodesById.get(groupId)?.parentId;
    // Prefer the node from the context diagram, it has the system's details
    const contextNode = contextNodes.get(generateIdForNode(system));
    return contextNode ? { ...contextNode, parentId } : createSystemNode(system, parentId);
  });
  const otherNodes = graph.nodes.filter(
    (node) => representative(node.id) === node.id && !systemsByGroupId.has(node.id) && node.type !== 'data'
  );
  const shownNodes = new Map([...otherNodes, ...systemNodes, ...cards.values()].map((node) => [node.id, node]));

  // The messages sent through a channel (and the channels before it)
  const messagesThrough = (channelId: string, seen = new Set<string>()): string[] => {
    if (seen.has(channelId)) return [];
    seen.add(channelId);
    return (sendersOf.get(channelId) ?? []).flatMap((sender) =>
      isMessage(sender) ? [sender] : isChannel(sender) ? messagesThrough(sender, seen) : []
    );
  };
  const receives = (nodeId: string, messageId: string) =>
    saysItReceives(nodesById.get(nodeId), nodesById.get(messageId), receivedBy.get(nodeId)) ?? false;

  // Where an edge is from and the messages it carries. A channel is one node for
  // all its messages, so an edge out of one is from each message sent through it
  // that its target receives (all of them when that isn't known), as those
  // messages are shown. Edges into a channel are shown by the edges out of it
  const edgeSources = (edge: any): { from: string; messages: string[] }[] => {
    if (isChannel(edge.target) && carries(edge.source)) return [];
    const through = isChannel(edge.source) ? messagesThrough(edge.source) : [];
    if (through.length === 0) return [{ from: edge.source, messages: [edge.source, edge.target].filter(isMessage) }];
    const sent = through.filter((messageId) => receives(edge.target, messageId));
    return (sent.length > 0 ? sent : through).map((messageId) => ({ from: messageId, messages: [messageId] }));
  };

  // Edges between systems / actors / domains: context relationships as they
  // are, edges to nodes kept as their first label, the rest labelled with the
  // messages they carry
  const connections = new Map<
    string,
    { source: string; target: string; messages: Map<string, string>; relationship?: any; label?: string; crossDomain?: boolean }
  >();
  graph.edges.forEach((edge) =>
    edgeSources(edge).forEach(({ from, messages }) => {
      const source = representative(from);
      const target = representative(edge.target);
      if (
        source === target ||
        !shownNodes.has(source) ||
        !shownNodes.has(target) ||
        // One shown node inside another (e.g. a system in its domain)
        isInside(shownNodes, source, target) ||
        isInside(shownNodes, target, source)
      )
        return;
      const key = `${source}->${target}`;
      const connection = connections.get(key) ?? { source, target, messages: new Map<string, string>() };
      if (edge.id.startsWith(CONTEXT_EDGE_PREFIX)) connection.relationship = edge;
      if (edge.data?.crossDomain) connection.crossDomain = true;
      messages.forEach((messageId) => {
        const node = nodesById.get(messageId);
        connection.messages.set(node.data?.message?.name ?? messageId, node.type);
      });
      connections.set(key, connection);
    })
  );

  // A relationship already connects the pair (either way), so skip messages
  const related = new Set(
    [...connections.values()]
      .filter((c) => c.relationship)
      .flatMap((c) => [`${c.source}->${c.target}`, `${c.target}->${c.source}`])
  );

  return {
    nodes: [...shownNodes.values()],
    edges: [...connections.values()]
      .filter((c) => c.relationship || !related.has(`${c.source}->${c.target}`))
      .map(({ source, target, messages, relationship, label, crossDomain }) =>
        relationship
          ? { ...relationship, source, target }
          : createEdge({
              id: `${source}->${target}`,
              source,
              target,
              label: label ?? getMessagesLabel(messages),
              ...(crossDomain ? { data: { crossDomain } } : {}),
            })
      ),
  };
};

/**
 * The domain and its subdomains (and theirs), each drawn as a group inside the
 * group of the domain it's a subdomain of.
 */
export const buildDomainTree = (domain: any, findDomain: (id: string, version?: string) => any): Tree => {
  const tree: Tree = [];
  const addToTree = (d: any, parentId?: string) => {
    if (tree.some((entry) => entry.domain.data.id === d.data.id)) return;
    tree.push({ domain: d, groupId: domainGroupId(d), parentId });
    (d.data.domains || []).forEach((subdomain: any) => {
      const found = findDomain(subdomain.data.id, subdomain.data.version);
      if (found) addToTree(found, domainGroupId(d));
    });
  };
  addToTree(domain);
  return tree;
};

/**
 * Which domain (and system) each service, agent and container belongs to, and the domain each subdomain is in.
 * A container belongs to the system that lists it, otherwise to where the services that write to it are (or, when
 * nothing writes to it, the services that read from it), when they're all in one place. A container none of those
 * place belongs to no domain, and is drawn outside every box, as a service in no domain is (e.g. a warehouse a sink
 * connector loads, which no service reads or writes). `containers` resolves services' writesTo and readsFrom pointers.
 */
export const collectOwners = (domains: any[], containers: any[] = []) => {
  const owners: Owners = new Map();
  const parentDomainOf = new Map<string, any>();
  domains.forEach((d: any) => {
    (d.data.systems || []).forEach((system: any) => {
      (system.data.services || []).forEach((service: any) => owners.set(generateIdForNode(service), { domain: d, system }));
      (system.data.containers || [])
        .filter((container: any) => container?.data)
        .forEach((container: any) => owners.set(generateIdForNode(container), { domain: d, system }));
    });
    (d.data.domains || []).forEach((subdomain: any) => {
      if (!parentDomainOf.has(subdomain.data.id)) parentDomainOf.set(subdomain.data.id, d);
    });
  });
  // Services outside systems, unless a system already claims them, and agents (systems don't have them)
  domains.forEach((d: any) =>
    [...(d.data.services || []), ...(d.data.agents || [])].forEach((service: any) => {
      const serviceId = generateIdForNode(service);
      if (!owners.has(serviceId)) owners.set(serviceId, { domain: d });
    })
  );
  addContainerOwnersFromServices(domains, owners, containers);
  return { owners, parentDomainOf };
};

/**
 * Containers no system lists, owned where the services that write to them are (or read from them, when nothing
 * writes to them): their system when they're all in one, else their domain when they're all in one (e.g. a database
 * two of a domain's systems share). Messages a container sends or receives don't place it.
 */
const addContainerOwnersFromServices = (domains: any[], owners: Owners, containers: any[]) => {
  // A service's writesTo and readsFrom are pointers, unless it was hydrated with the containers they point at
  const containerMap = createVersionedMap(containers);
  const resolve = (pointer: any) => (pointer?.data ? pointer : findInMap(containerMap, pointer?.id, pointer?.version));
  const services = new Map<string, any>();
  domains.forEach((d: any) =>
    [...(d.data.systems || []).flatMap((system: any) => system.data.services || []), ...(d.data.services || [])].forEach(
      (service: any) => services.set(generateIdForNode(service), service)
    )
  );
  const ownerKey = (owner: { domain: any; system?: any }) => `${owner.domain.data.id}/${owner.system?.data.id ?? ''}`;
  // Containers something writes to: readers never place these, even when their writers leave them unowned
  const written = new Set<string>();
  (['writesTo', 'readsFrom'] as const).forEach((key) => {
    const placedBy = new Map<string, Map<string, { domain: any; system?: any }>>();
    services.forEach((service, serviceId) => {
      const owner = owners.get(serviceId);
      if (!owner) return;
      ((service.data[key] || []) as any[])
        .map(resolve)
        .filter((container) => container?.data)
        .forEach((container) => {
          const containerId = generateIdForNode(container);
          if (owners.has(containerId)) return;
          if (key === 'writesTo') written.add(containerId);
          else if (written.has(containerId)) return;
          placedBy.set(containerId, (placedBy.get(containerId) ?? new Map()).set(ownerKey(owner), owner));
        });
    });
    placedBy.forEach((ownersOfContainer, containerId) => {
      const placed = [...ownersOfContainer.values()];
      if (placed.length === 1) return owners.set(containerId, placed[0]);
      const domainIds = new Set(placed.map((owner) => owner.domain.data.id));
      if (domainIds.size === 1) owners.set(containerId, { domain: placed[0].domain });
    });
  });
};

/**
 * The domain's graph from the graphs of its (and its subdomains') systems and
 * services outside systems: each node placed in its (sub)domain or system, and
 * services in other domains replaced by those domains, as a card (or a box
 * around their subdomains' cards). Returns the nodes, the edges (pointed at the
 * replacements) and the nodes standing for other domains.
 */
export const buildDomainGraph = ({
  tree,
  owners,
  parentDomainOf,
  systems,
  systemGraphs,
  looseServices,
  serviceGraphs,
  mode,
  domains,
  catalogServices,
}: {
  tree: Tree;
  owners: Owners;
  parentDomainOf: Map<string, any>;
  systems: { system: any; groupId: string }[];
  systemGraphs: Graph[];
  looseServices: { service: any; groupId: string }[];
  serviceGraphs: Graph[];
  mode: 'simple' | 'full';
  /** Every domain, for the ones sending or receiving the tree's domain-level messages themselves */
  domains: any[];
  /** Every service and agent, for the producers and consumers of the tree's domain-level messages */
  catalogServices: any[];
}) => {
  const groupOfDomain = new Map(tree.map((entry) => [entry.domain.data.id, entry.groupId]));
  const groupOfSystem = new Map(systems.map(({ system, groupId }) => [systemGroupId(system), groupId]));
  const nodes = new Map<string, any>(
    tree.map(({ domain: d, groupId, parentId }) => [
      groupId,
      {
        id: groupId,
        type: 'domain-group',
        position: { x: 0, y: 0 },
        ...(parentId ? { parentId } : {}),
        draggable: false,
        selectable: false,
        data: {
          domain: { id: d.data.id, name: d.data.name, version: d.data.version },
          // The domain viewed may itself be a subdomain of another
          subdomain: !!parentId || parentDomainOf.has(d.data.id),
          isFocused: !parentId,
        },
      },
    ])
  );
  const edges: any[] = [];
  // Nodes replaced by another (services in other domains become the domain),
  // and what each of them receives
  const replacedBy = new Map<string, string>();
  const replacedReceives = new Map<string, any[]>();

  // Other domains are shown as a single card, with counts of what's in them. A
  // subdomain of another domain is shown inside a box for that domain (and
  // that inside its domain's, if it's a subdomain too)
  const inParentDomain = (other: any) => {
    const parent = parentDomainOf.get(other.data.id);
    return parent && (groupOfDomain.get(parent.data.id) ?? addOtherDomainBox(parent));
  };
  // Cards replaced by a box, when a domain's subdomains are shown in it
  const cardBoxes = new Map<string, string>();
  const addOtherDomain = (other: any): string => {
    const boxId = domainGroupId(other);
    if (nodes.has(boxId)) return boxId;
    const nodeId = domainNodeId(other);
    if (!nodes.has(nodeId)) {
      const parentId = inParentDomain(other);
      const card = createDomainCard(other, { parentId, subdomain: !!parentId });
      nodes.set(nodeId, { ...card, data: { ...card.data, otherDomain: true } });
    }
    return nodeId;
  };
  const addOtherDomainBox = (other: any): string => {
    const boxId = domainGroupId(other);
    if (!nodes.has(boxId)) {
      const parentId = inParentDomain(other);
      nodes.set(boxId, {
        id: boxId,
        type: 'domain-group',
        position: { x: 0, y: 0 },
        ...(parentId ? { parentId } : {}),
        data: {
          domain: { id: other.data.id, name: other.data.name, version: other.data.version },
          subdomain: !!parentId,
          isFocused: false,
          otherDomain: true,
        },
      });
      // Shown as the box from now on, rather than a card as well
      const cardId = domainNodeId(other);
      if (nodes.has(cardId)) {
        nodes.delete(cardId);
        cardBoxes.set(cardId, boxId);
      }
    }
    return boxId;
  };

  // Adds a graph's nodes: a system's (its nodes are in its group), or a service's
  // outside any system, whose messages, channels and data stores go `inside`
  // the (sub)domain it's in
  const addNodes = (graphNodes: any[], inside?: string) =>
    graphNodes.forEach((node: any) => {
      if (node.type === 'system-group') {
        nodes.set(node.id, {
          ...node,
          parentId: groupOfSystem.get(node.id) ?? inside,
          data: { ...node.data, isFocused: false },
        });
        return;
      }

      const owner = SERVICE_TYPES.has(node.type) ? owners.get(node.id) : undefined;
      if (owner && !groupOfDomain.has(owner.domain.data.id)) {
        replacedBy.set(node.id, addOtherDomain(owner.domain));
        replacedReceives.set(node.id, resourceOf(node)?.receives ?? []);
        return;
      }
      if (owner && owner.system) {
        // Only placed by the system that owns it
        if (systemGroupId(owner.system) === node.parentId) nodes.set(node.id, node);
        return;
      }
      if (owner) {
        // A service in the domain (or a subdomain), but not in any of its
        // systems (not marked as the one being viewed, as it is in its own diagram)
        nodes.set(node.id, {
          ...node,
          parentId: groupOfDomain.get(owner.domain.data.id),
          extent: undefined,
          data: { ...node.data, isFocused: false },
        });
        return;
      }
      // Messages, channels, data stores: kept in the first graph they appear in
      if (nodes.has(node.id)) return;
      // A service or agent in no domain isn't in the system whose graph it came from
      if (SERVICE_TYPES.has(node.type)) {
        nodes.set(node.id, { ...node, parentId: undefined, extent: undefined });
        return;
      }
      nodes.set(node.id, node.parentId || !inside ? node : { ...node, parentId: inside });
    });

  systems.forEach(({ system, groupId: domainGroup }, index) => {
    const graph = systemGraphs[index];
    const groupId = systemGroupId(system);
    // A system's graph carries its group, even when the system is empty. If the graph
    // couldn't be built, still show the system as an empty group
    if (!graph.nodes.some((node: any) => node.id === groupId)) {
      nodes.set(groupId, {
        id: groupId,
        type: 'system-group',
        parentId: domainGroup,
        position: { x: 0, y: 0 },
        data: { system: { id: system.data.id, name: system.data.name, version: system.data.version } },
      });
    }
    addNodes(graph.nodes);
    edges.push(...graph.edges);
  });
  serviceGraphs.forEach((graph, index) => {
    addNodes(graph.nodes, looseServices[index].groupId);
    edges.push(...graph.edges);
  });

  // Services outside systems that weren't in any graph
  looseServices.forEach(({ service, groupId }) => {
    const serviceId = generateIdForNode(service);
    if (nodes.has(serviceId)) return;
    nodes.set(serviceId, {
      id: serviceId,
      type: service.collection,
      parentId: groupId,
      position: { x: 0, y: 0 },
      data: { mode, service: { ...service.data } },
    });
  });

  const { otherDomainIds, domainMessages } = addDomainMessages({
    tree,
    owners,
    domains,
    catalogServices,
    nodes,
    edges,
    addOtherDomain,
    mode,
  });

  // Other domains shown as a box (around their subdomains) rather than a card
  replacedBy.forEach((nodeId, replaced) => {
    const boxId = cardBoxes.get(nodeId);
    if (boxId) replacedBy.set(replaced, boxId);
  });

  const connectedEdges = connectEdges(edges, new Map([...cardBoxes, ...replacedBy]), nodes);
  const graphEdges = dropReceivesThroughChannels(connectedEdges, nodes);
  placeMessagesWithOwners(nodes, graphEdges, new Set(domainMessages.keys()));
  // What the services each other domain stands for receive, by the node shown for the domain
  const receivedBy = new Map<string, any[]>();
  replacedBy.forEach((nodeId, replaced) =>
    receivedBy.set(nodeId, [...(receivedBy.get(nodeId) ?? []), ...(replacedReceives.get(replaced) ?? [])])
  );
  // Listed on the node too, for level 2 to tell which messages of a shared channel reach it. With the ones drawn
  // straight to it, as dropReceivesThroughChannels leaves only the channel's edge
  receivedBy.forEach((received, nodeId) => {
    const node = nodes.get(nodeId);
    const drawn = connectedEdges
      .filter((edge) => edge.target === nodeId && edge.id.startsWith('domain-receives-'))
      .map((edge) => nodes.get(edge.source).data.message);
    const receives = [...received, ...drawn].flatMap((message) => (message ? [{ id: (message.data ?? message).id }] : []));
    nodes.set(nodeId, { ...node, data: { ...node.data, domain: { ...node.data.domain, receives } } });
  });
  return {
    nodes,
    edges: graphEdges,
    otherDomainIds: new Set([...replacedBy.values(), ...[...otherDomainIds].map((id) => cardBoxes.get(id) ?? id)]),
    domainMessages,
    receivedBy,
  };
};

/**
 * Messages domains send or receive themselves (`sends` and `receives` in their
 * frontmatter). The domain's (and its subdomains') are connected to its box,
 * outside it, and joined to the other side outside it: services in other
 * domains (shown as those domains) and services in no domain. A message one of
 * the domain's services already sends (or receives) is left as it is. Other
 * domains sending a message the domain receives themselves (or receiving one it
 * sends) are connected to it, as those domains. Returns the other domains added
 * and, by message, the (sub)domain boxes it's drawn sent from or received by.
 */
const addDomainMessages = ({
  tree,
  owners,
  domains,
  catalogServices,
  nodes,
  edges,
  addOtherDomain,
  mode,
}: {
  tree: Tree;
  owners: Owners;
  domains: any[];
  catalogServices: any[];
  nodes: Map<string, any>;
  edges: any[];
  addOtherDomain: (domain: any) => string;
  mode: 'simple' | 'full';
}) => {
  const treeDomainIds = new Set(tree.map((entry) => entry.domain.data.id));
  const otherDomainIds = new Set<string>();
  const domainMessages = new Map<string, Set<string>>();
  // Whether a domain or service sends (or receives) the message (their messages are already looked up)
  const lists = (resource: any, key: 'sends' | 'receives', messageId: string) =>
    (resource.data[key] || []).some((message: any) => message.data && generateIdForNode(message) === messageId);
  const addOther = (domain: any) => {
    const nodeId = addOtherDomain(domain);
    otherDomainIds.add(nodeId);
    return nodeId;
  };
  // Whether a message's senders (or receivers) include something in a (sub)domain's box: a service, or the box
  // itself, at the other end of its edges, through any channels
  const carries = (nodeId: string) => nodes.has(nodeId) && isCarrier(nodes.get(nodeId));
  const reaches = (messageId: string, direction: 'senders' | 'receivers', groupId: string) => {
    const seen = new Set([messageId]);
    for (let current = [messageId]; current.length > 0; ) {
      const next = edges
        .filter((edge) => current.includes(direction === 'receivers' ? edge.source : edge.target))
        .map((edge) => (direction === 'receivers' ? edge.target : edge.source))
        .filter((nodeId) => !seen.has(nodeId));
      next.forEach((nodeId) => seen.add(nodeId));
      if (next.some((nodeId) => !carries(nodeId) && (nodeId === groupId || isInside(nodes, nodeId, groupId)))) return true;
      current = next.filter(carries);
    }
    return false;
  };
  // Whether a service in a (sub)domain's box says it sends (or receives) the message: e.g. one it sends in a
  // message group, which its graph shows as the group rather than the message. Services only: a domain's
  // agents are only drawn when another graph brings them in
  const groupOfTreeDomain = new Map(tree.map((entry) => [entry.domain.data.id, entry.groupId]));
  const declaredIn = (groupId: string, key: 'sends' | 'receives', messageId: string) =>
    catalogServices.some((service) => {
      if (service.collection === 'agents' || !lists(service, key, messageId)) return false;
      const ownerGroup = groupOfTreeDomain.get(owners.get(generateIdForNode(service))?.domain.data.id);
      return !!ownerGroup && (ownerGroup === groupId || isInside(nodes, ownerGroup, groupId));
    });
  // The node standing for a service (or agent) on the other side, or none when it's in the domain
  const otherSide = (service: any) => {
    const serviceId = generateIdForNode(service);
    const ownerDomain = owners.get(serviceId)?.domain;
    if (ownerDomain) return treeDomainIds.has(ownerDomain.data.id) ? undefined : addOther(ownerDomain);
    if (!nodes.has(serviceId)) {
      nodes.set(serviceId, {
        id: serviceId,
        type: service.collection,
        position: { x: 0, y: 0 },
        data: {
          mode,
          ...(service.collection === 'agents' ? { agent: { ...service.data } } : { service: { ...service.data } }),
        },
      });
    }
    return serviceId;
  };
  const sendEdge = (source: string, message: any) =>
    createEdge({
      id: `domain-sends-${source}-${generateIdForNode(message)}`,
      source,
      target: generateIdForNode(message),
      label: getEdgeLabelForServiceAsTarget(message),
    });
  const receiveEdge = (message: any, target: string) =>
    createEdge({
      id: `domain-receives-${generateIdForNode(message)}-${target}`,
      source: generateIdForNode(message),
      target,
      label: getEdgeLabelForMessageAsSource(message),
    });

  tree.forEach(({ domain, groupId }) => {
    (['sends', 'receives'] as const).forEach((key) =>
      (domain.data[key] || []).forEach((message: any) => {
        if (!message.data) return;
        const messageId = generateIdForNode(message);
        const sends = key === 'sends';
        if (reaches(messageId, sends ? 'senders' : 'receivers', groupId) || declaredIn(groupId, key, messageId)) return;
        // Outside the box, as the box sends or receives it (e.g. not left in it by a service in it consuming it)
        const node = nodes.get(messageId);
        if (!node) nodes.set(messageId, createTriggerMessageNode(message, mode));
        else if (isInside(nodes, messageId, groupId)) nodes.set(messageId, { ...node, parentId: undefined, extent: undefined });
        domainMessages.set(messageId, (domainMessages.get(messageId) ?? new Set()).add(groupId));
        edges.push(sends ? sendEdge(groupId, message) : receiveEdge(message, groupId));

        // Who receives what the domain sends, and who sends what it receives
        new Set(
          catalogServices
            .filter((service) => lists(service, sends ? 'receives' : 'sends', messageId))
            .map(otherSide)
            .filter((nodeId): nodeId is string => !!nodeId)
        ).forEach((nodeId) => edges.push(sends ? receiveEdge(message, nodeId) : sendEdge(nodeId, message)));
      })
    );
  });

  // Other domains sending a message the domain receives themselves, or receiving one it sends
  const listed = new Map<string, { message: any; sends: any[]; receives: any[] }>();
  domains
    .filter((domain) => !treeDomainIds.has(domain.data.id))
    .forEach((domain) =>
      (['sends', 'receives'] as const).forEach((key) =>
        (domain.data[key] || []).forEach((message: any) => {
          if (!message.data) return;
          const messageId = generateIdForNode(message);
          const entry = listed.get(messageId) ?? { message, sends: [], receives: [] };
          entry[key].push(domain);
          listed.set(messageId, entry);
        })
      )
    );
  const rootGroupId = tree[0].groupId;
  listed.forEach(({ message, sends, receives }, messageId) => {
    if (!MESSAGE_TYPES.has(nodes.get(messageId)?.type)) return;
    if (sends.length && reaches(messageId, 'receivers', rootGroupId))
      sends.forEach((domain) => edges.push(sendEdge(addOther(domain), message)));
    if (receives.length && reaches(messageId, 'senders', rootGroupId))
      receives.forEach((domain) => edges.push(receiveEdge(message, addOther(domain))));
  });
  return { otherDomainIds, domainMessages };
};

/**
 * Messages are placed in the first graph they appear in, which can be a
 * system consuming them. Moves each message into the system (or domain) of the
 * services it belongs to, when they're all in the same one: an event's
 * publishers, a command's or query's receivers (through any channels). Each
 * channel goes with the messages sent through it. Messages a domain
 * sends or receives itself (`kept`) stay outside its box, where its edge to them
 * is drawn.
 */
export const placeMessagesWithOwners = (nodes: Map<string, any>, edges: any[], kept: Set<string> = new Set()) => {
  const ownerGroups = new Map<string, Set<string | undefined>>();
  const addOwner = (messageId: string, owner: any) =>
    ownerGroups.set(messageId, (ownerGroups.get(messageId) ?? new Set()).add(owner.parentId));
  const receiversOf = new Map<string, string[]>();
  edges.forEach((edge) => receiversOf.set(edge.source, [...(receiversOf.get(edge.source) ?? []), edge.target]));
  edges.forEach((edge) => {
    const publisher = nodes.get(edge.source);
    const type = nodes.get(edge.target)?.type;
    if (!MESSAGE_TYPES.has(type) || RECEIVER_OWNED_TYPES.has(type) || !SERVICE_TYPES.has(publisher?.type)) return;
    addOwner(edge.target, publisher);
  });
  nodes.forEach((message, messageId) => {
    if (!RECEIVER_OWNED_TYPES.has(message.type)) return;
    receiversThroughChannels(messageId, nodes, receiversOf)
      .filter((nodeId) => SERVICE_TYPES.has(nodes.get(nodeId)?.type))
      .forEach((nodeId) => addOwner(messageId, nodes.get(nodeId)));
  });
  ownerGroups.forEach((groups, messageId) => {
    if (kept.has(messageId)) return;
    const [parentId] = [...groups];
    const message = nodes.get(messageId);
    // Owners are drawn nodes, so no parent means outside every box (e.g. a service or agent in no domain)
    if (groups.size === 1 && message.parentId !== parentId) {
      nodes.set(messageId, { ...message, parentId, extent: undefined });
    }
  });

  // Channels go with what sends through them (messages, or channels before them), when that's all in one place
  const sendersOf = new Map<string, string[]>();
  edges.forEach((edge) => sendersOf.set(edge.target, [...(sendersOf.get(edge.target) ?? []), edge.source]));
  for (let moved = true; moved; ) {
    moved = false;
    nodes.forEach((channel, channelId) => {
      if (channel.type !== 'channels' || kept.has(channelId)) return;
      const senders = (sendersOf.get(channelId) ?? []).filter((sender) => nodes.has(sender));
      const groups = new Set(senders.map((sender) => nodes.get(sender).parentId));
      const [parentId] = [...groups];
      if (groups.size === 1 && channel.parentId !== parentId) {
        nodes.set(channelId, { ...channel, parentId, extent: undefined });
        moved = true;
      }
    });
  }
};

/**
 * Drops the edges drawn for domains receiving a message themselves (`domain-receives-`)
 * when the message already reaches them through its channels, e.g. another
 * domain listing a command in its `receives` whose service receives it from a
 * queue: the domain is drawn receiving it from the queue, not from the command too.
 */
const dropReceivesThroughChannels = (edges: any[], nodes: Map<string, any>) => {
  const isChannel = (nodeId: string) => nodes.get(nodeId)?.type === 'channels';
  const reachesThroughChannels = (messageId: string, targetId: string) => {
    const seen = new Set<string>();
    for (let current = [messageId]; current.length > 0; ) {
      const next = edges.filter((edge) => current.includes(edge.source) && isChannel(edge.target) && !seen.has(edge.target));
      if (next.some((edge) => edges.some((out) => out.source === edge.target && out.target === targetId))) return true;
      next.forEach((edge) => seen.add(edge.target));
      current = next.map((edge) => edge.target);
    }
    return false;
  };
  return edges.filter((edge) => !edge.id.startsWith('domain-receives-') || !reachesThroughChannels(edge.source, edge.target));
};

/**
 * Edges pointed at the nodes replacing their ends, dropping duplicates, ones to
 * nowhere and ones between a domain and a subdomain in it.
 */
export const connectEdges = (edges: any[], replacedBy: Map<string, string>, nodes: Map<string, any>) => {
  const seen = new Set<string>();
  return edges
    .map((edge) => ({
      ...edge,
      source: replacedBy.get(edge.source) ?? edge.source,
      target: replacedBy.get(edge.target) ?? edge.target,
    }))
    .filter((edge) => {
      const key = `${edge.source}->${edge.target}`;
      if (
        edge.source === edge.target ||
        !nodes.has(edge.source) ||
        !nodes.has(edge.target) ||
        isInside(nodes, edge.source, edge.target) ||
        isInside(nodes, edge.target, edge.source) ||
        seen.has(key)
      )
        return false;
      seen.add(key);
      return true;
    });
};

/**
 * The context diagrams of the domain and its subdomains: relationships between
 * their systems, and to related systems and actors outside them. Their systems
 * are shown expanded, so relationships connect to the expanded systems.
 */
export const addContext = (contexts: Graph[], systems: { system: any }[], nodes: Map<string, any>) => {
  const contextNodesById = new Map(contexts.flatMap((context) => context.nodes.map((node: any) => [node.id, node])));
  const contextEdgesById = new Map(contexts.flatMap((context) => context.edges.map((edge: any) => [edge.id, edge])));
  const domainSystemIds = new Set(systems.map(({ system }) => generateIdForNode(system)));
  const toSystemGroup = (nodeId: string) => (domainSystemIds.has(nodeId) ? `system-group-${nodeId}` : nodeId);
  return {
    contextNodesById,
    nodes: [...contextNodesById.values()].filter((node: any) => !domainSystemIds.has(node.id) && !nodes.has(node.id)),
    edges: [...contextEdgesById.values()].map((edge: any) => ({
      ...edge,
      id: `${CONTEXT_EDGE_PREFIX}${edge.id}`,
      source: toSystemGroup(edge.source),
      target: toSystemGroup(edge.target),
    })),
  };
};

/**
 * Marks cross-domain communication. Events and channels only other domains
 * send to (e.g. an event this domain consumes, and the topic it comes
 * through) are another domain's: they sit outside this domain, between the
 * domain sending them and their consumers, rather than in the system that
 * consumes them. Commands and queries belong to what receives them, so those
 * (and the channels only they're sent through) only other domains receive are
 * another domain's, and those this domain receives are its own, whoever sends
 * them. Messages and channels other domains send, and this domain's that reach
 * other domains, are on a cross-domain path (`data.crossDomain`), as are the
 * edges to and from them and other domains.
 */
export const markCrossDomain = (graph: Graph, otherDomainIds: Set<string>): Graph => {
  const nodesById = new Map(graph.nodes.map((node) => [node.id, node]));
  const sendersOf = new Map<string, string[]>();
  const receiversOf = new Map<string, string[]>();
  graph.edges.forEach((edge) => {
    const senders = sendersOf.get(edge.target) || [];
    senders.push(edge.source);
    sendersOf.set(edge.target, senders);
    const receivers = receiversOf.get(edge.source) || [];
    receivers.push(edge.target);
    receiversOf.set(edge.source, receivers);
  });
  const carriers = graph.nodes.filter(isCarrier);

  // Along chains (message -> channel -> channel), until nothing more is found
  const spread = (reached: Set<string>, isReached: (nodeId: string, reached: Set<string>) => boolean) => {
    for (let found = true; found; ) {
      found = false;
      carriers.forEach((node) => {
        if (!reached.has(node.id) && isReached(node.id, reached)) {
          reached.add(node.id);
          found = true;
        }
      });
    }
    return reached;
  };
  // Sent only by other domains (or their messages and channels)
  const sentByOthers = spread(new Set(otherDomainIds), (nodeId, reached) => {
    const senders = sendersOf.get(nodeId) || [];
    return senders.length > 0 && senders.every((sender) => reached.has(sender));
  });
  // Received only by other domains (or their messages and channels)
  const receivedByOthers = spread(new Set(otherDomainIds), (nodeId, reached) => {
    const receivers = receiversOf.get(nodeId) || [];
    return receivers.length > 0 && receivers.every((receiver) => reached.has(receiver));
  });
  // Reaching other domains (directly, or through messages and channels that do)
  const outgoing = spread(new Set(sentByOthers), (nodeId, reached) =>
    (receiversOf.get(nodeId) || []).some((receiver) => reached.has(receiver))
  );

  // A command or query, or a channel only they're sent through (by channel, worked out once: routes can split and
  // join again)
  const receiverOwnedChannels = new Map<string, boolean>();
  const isReceiverOwned = (nodeId: string): boolean => {
    const node = nodesById.get(nodeId);
    if (MESSAGE_TYPES.has(node?.type)) return RECEIVER_OWNED_TYPES.has(node.type);
    if (node?.type !== 'channels') return false;
    if (!receiverOwnedChannels.has(nodeId)) {
      // Not the receiver's while it's being worked out, so a loop of channels ends
      receiverOwnedChannels.set(nodeId, false);
      const carried = (sendersOf.get(nodeId) || []).filter((sender) => nodesById.has(sender) && isCarrier(nodesById.get(sender)));
      receiverOwnedChannels.set(nodeId, carried.length > 0 && carried.every(isReceiverOwned));
    }
    return receiverOwnedChannels.get(nodeId)!;
  };
  // A command or query only other domains receive (not counting consumers of other messages on its channels)
  const receivedOnlyByOthers = (messageId: string) => {
    const receivers = receiversThroughChannels(messageId, nodesById, receiversOf);
    return receivers.length > 0 && receivers.every((receiver) => otherDomainIds.has(receiver));
  };
  const isExternalCarrier = (node: any) => {
    if (!isCarrier(node) || otherDomainIds.has(node.id)) return false;
    if (RECEIVER_OWNED_TYPES.has(node.type)) return receivedOnlyByOthers(node.id);
    return (isReceiverOwned(node.id) ? receivedByOthers : sentByOthers).has(node.id);
  };
  const onCrossDomainPath = (nodeId: string) => outgoing.has(nodeId);
  return {
    nodes: graph.nodes.map((node) => {
      if (isExternalCarrier(node)) {
        return {
          ...node,
          parentId: undefined,
          extent: undefined,
          data: { ...node.data, otherDomain: true, crossDomain: true },
        };
      }
      return isCarrier(node) && onCrossDomainPath(node.id) ? { ...node, data: { ...node.data, crossDomain: true } } : node;
    }),
    edges: graph.edges.map((edge) =>
      onCrossDomainPath(edge.source) || onCrossDomainPath(edge.target)
        ? { ...edge, data: { ...edge.data, crossDomain: true } }
        : edge
    ),
  };
};

/**
 * Level 3: the domain with its subdomains (as domains inside it) and systems
 * expanded into their services, data stores, messages and channels. Services in
 * other domains are shown as those domains. Returns level 1 (`overview`, when
 * the domain has systems or subdomains) and level 2 (`hiddenMessages`) too,
 * built from the same graph.
 */
type DomainLevels = Graph & { overview?: Graph; hiddenMessages: Graph };

// Built once for each domain version and options: the Diagram page and every
// docs page embedding the domain share it
const levelsCache = new Map<string, Promise<DomainLevels>>();

export const getNodesAndEdges = (props: NodesAndEdgesProps): Promise<DomainLevels> => {
  if (!CACHE_ENABLED) return buildLevels(props);
  const { id, version, mode = 'full', channelRenderMode } = props;
  const key = [id, version, mode, channelRenderMode].join('/');
  if (!levelsCache.has(key)) levelsCache.set(key, buildLevels(props));
  return levelsCache.get(key)!;
};

/**
 * Each service and agent in the version a domain has (it can pin an older one),
 * or its latest when no domain has it: who sends or receives a domain's own
 * messages is matched against these.
 */
const inVersionsUsed = (resources: any[], owners: Owners) => {
  const used = new Set(owners.keys());
  const key = (resource: any) => `${resource.collection}:${resource.data.id}`;
  const usedKeys = new Set(resources.filter((resource) => used.has(generateIdForNode(resource))).map(key));
  return resources.filter((resource) =>
    usedKeys.has(key(resource))
      ? used.has(generateIdForNode(resource))
      : (resource.data.latestVersion ?? resource.data.version) === resource.data.version
  );
};

const buildLevels = async ({ id, version, mode = 'full', channelRenderMode }: NodesAndEdgesProps): Promise<DomainLevels> => {
  // Each domain with only its own services (not its subdomains'): the version
  // shown (which may be an older one), and the latest of every domain for its
  // subdomains and the other domains around it
  const [allVersions, domains, services, agents, containers] = await Promise.all([
    getDomains({ getAllVersions: true, includeServicesInSubdomains: false }),
    getDomains({ getAllVersions: false, includeServicesInSubdomains: false }),
    getServices({ getAllVersions: true }),
    getAgents({ getAllVersions: true }),
    getCollection('containers'),
  ]);
  const domain = allVersions.find((d) => d.data.id === id && d.data.version === version);
  if (!domain) return { nodes: [], edges: [], hiddenMessages: { nodes: [], edges: [] } };
  // Subdomains' versions in frontmatter can be loose, so fall back to the latest
  const findDomain = (domainId: string, domainVersion?: string) =>
    domains.find((d) => d.data.id === domainId && d.data.version === domainVersion) ??
    domains.find((d) => d.data.id === domainId);

  const tree = buildDomainTree(domain, findDomain);
  // The tree's domains last, so the versions shown own their services
  const { owners, parentDomainOf } = collectOwners([...domains, ...tree.map((entry) => entry.domain)], containers);
  // A service (or agent) the domain or a subdomain lists itself is shown as its
  // own, even when a system in another domain has it too
  const treeDomainIds = new Set(tree.map((entry) => entry.domain.data.id));
  tree.forEach(({ domain: d }) =>
    [...(d.data.services || []), ...(d.data.agents || [])].forEach((service: any) => {
      const serviceId = generateIdForNode(service);
      if (!treeDomainIds.has(owners.get(serviceId)?.domain.data.id)) owners.set(serviceId, { domain: d });
    })
  );

  // Every system in the domain and its subdomains, and the group each is in,
  // and the services in them that aren't in any system
  const systems = tree.flatMap(({ domain: d, groupId }) =>
    ((d.data.systems || []) as any[]).map((system) => ({ system, groupId }))
  );
  const looseServices = tree.flatMap(({ domain: d, groupId }) =>
    ((d.data.services || []) as any[])
      .filter((service) => !owners.get(generateIdForNode(service))?.system)
      .map((service) => ({ service, groupId }))
  );
  const [systemGraphs, serviceGraphs, contexts] = await Promise.all([
    Promise.all(
      systems.map(({ system }) =>
        getSystemNodesAndEdges({
          id: system.data.id,
          version: system.data.version,
          mode,
          channelRenderMode,
          wrapInSystemGroup: true,
          layout: false,
        })
      )
    ),
    Promise.all(
      looseServices.map(({ service }) =>
        getServiceNodesAndEdges({
          id: service.data.id,
          version: service.data.version,
          mode,
          renderAllEdges: true,
          channelRenderMode,
          collection: service.collection === 'agents' ? 'agents' : 'services',
          layout: false,
        })
      )
    ),
    Promise.all(
      tree.map(({ domain: d }) => getDomainContextNodesAndEdges({ id: d.data.id, version: d.data.version, mode, layout: false }))
    ),
  ]);

  const { nodes, edges, otherDomainIds, domainMessages, receivedBy } = buildDomainGraph({
    tree,
    owners,
    parentDomainOf,
    systems,
    systemGraphs,
    looseServices,
    serviceGraphs,
    mode,
    domains,
    catalogServices: inVersionsUsed([...services, ...agents], owners),
  });
  const context = addContext(contexts, systems, nodes);
  const graph = { nodes: [...nodes.values(), ...context.nodes], edges: [...edges, ...context.edges] };
  const detailedGraph = markCrossDomain(graph, otherDomainIds);

  // Level 1 (domains, systems and their relationships) collapses each system,
  // including the messages its services consume. Messages outside systems (sent
  // by services not in one) are hidden too, with the nodes either side connected
  // directly. A domain without systems or subdomains has no level 1.
  if (systems.length === 0 && tree.length === 1) return layoutLevels(detailedGraph);
  // Built from the graph before other domains' messages were moved out of the
  // systems they were drawn in, so they collapse into those systems
  const collapsed = collapseSystems(
    { ...graph, edges: detailedGraph.edges },
    systems.map(({ system }) => system),
    context.contextNodesById,
    new Map(tree.filter((entry) => entry.parentId).map((entry) => [entry.groupId, entry.domain])),
    domainMessages,
    receivedBy
  );
  const overview = hideMessageNodes(collapsed.nodes, collapsed.edges, { channelRoutes: false });

  return layoutLevels(detailedGraph, overview);
};
