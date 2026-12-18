// import { getColor } from '@utils/colors';
import { getEvents } from '@utils/collections/events';
import { getCollection, type CollectionEntry } from 'astro:content';
import {
  createEdge,
  generatedIdForEdge,
  generateIdForNode,
  getColorFromString,
  getEdgeLabelForMessageAsSource,
  getEdgeLabelForServiceAsTarget,
  findMessageEdge,
  getSendsAndReceivesText,
  withMessageEdgeText,
  withReceivesText,
  withSendsText,
  versionMatches,
  type MessageEdgeText,
} from './utils/utils';
import { layoutNodeGraph } from '@utils/node-graphs/layout-node-graph';
import { MarkerType, type Node, type Edge } from '@xyflow/react';
import {
  findMatchingNodes,
  getItemsFromCollectionByIdAndSemverOrLatest,
  getLatestVersionInCollectionById,
  createVersionedMap,
  findInMap,
  isCurrentVersion,
} from '@utils/collections/util';
import type { CollectionMessageTypes } from '@types';
import { getCommands } from '@utils/collections/commands';
import { getQueries } from '@utils/collections/queries';
import {
  createNode,
  buildContextMenuForMessage,
  buildContextMenuForAgent,
  buildContextMenuForService,
  buildContextMenuForResource,
  getOperationFields,
  getContainerNodeData,
  CONTAINER_NODE_TYPE,
} from './utils/utils';
import { getConsumersOfMessage, getProducersOfMessage } from '@utils/collections/services';
import {
  getConsumersOfMessage as getAgentConsumersOfMessage,
  getProducersOfMessage as getAgentProducersOfMessage,
} from '@utils/collections/agents';
import { getNodesAndEdgesForChannelChain } from './channel-node-graph';
import { getChannelChain, isChannelsConnected } from '@utils/collections/channels';
import { getChannels } from '@utils/collections/channels';
import { getTriggeredByOfMessage, getTriggersOfMessage, type MessageReceiver } from '@utils/collections/message-triggers';

// What sends and receives messages itself, through channels it can name: services, agents and containers (e.g. a
// database's change data capture, or a sink connector loading a topic into a warehouse)
type RoutableResource = CollectionEntry<'agents'> | CollectionEntry<'services'> | CollectionEntry<'containers'>;
type ProducerConsumerResource = RoutableResource | CollectionEntry<'data-products'>;

interface Props {
  id: string;
  version: string;
  mode?: 'simple' | 'full';
  channelRenderMode?: 'flat' | 'single';
  layout?: boolean;
  collection?: CollectionEntry<CollectionMessageTypes>[];
  channels?: CollectionEntry<'channels'>[];
}

const isAgent = (resource: ProducerConsumerResource | RoutableResource): resource is CollectionEntry<'agents'> =>
  resource.collection === 'agents';
const isDataProduct = (resource: ProducerConsumerResource): resource is CollectionEntry<'data-products'> =>
  resource.collection === 'data-products';
const isContainer = (resource: ProducerConsumerResource | MessageReceiver): resource is CollectionEntry<'containers'> =>
  resource.collection === 'containers';
const isRoutable = (resource: ProducerConsumerResource): resource is RoutableResource =>
  resource.collection === 'services' || resource.collection === 'agents' || resource.collection === 'containers';

/** The node type a resource is drawn with: containers are drawn as data stores */
export const getNodeType = (resource: ProducerConsumerResource | MessageReceiver) =>
  isContainer(resource) ? CONTAINER_NODE_TYPE : resource.collection;

const getRoutableContextMenu = (resource: CollectionEntry<'agents'> | CollectionEntry<'services'>) => {
  if (isAgent(resource)) {
    return buildContextMenuForAgent({
      id: resource.data.id,
      version: resource.data.version,
      repository: resource.data.repository as { url: string },
    });
  }

  return buildContextMenuForService({
    id: resource.data.id,
    version: resource.data.version,
    specifications: (resource.data as any).specifications,
    repository: (resource.data as any).repository,
  });
};

const getRoutableNodeData = (resource: RoutableResource, mode: 'simple' | 'full') => {
  if (isContainer(resource)) return getContainerNodeData(resource, mode);
  return {
    title: resource.data.id,
    mode,
    ...(isAgent(resource) ? { agent: { ...resource.data } } : { service: { ...resource.data } }),
    contextMenu: getRoutableContextMenu(resource),
  };
};

const getDataProductNodeData = (resource: CollectionEntry<'data-products'>, mode: 'simple' | 'full') => ({
  title: resource.data.id,
  mode,
  dataProduct: { ...resource.data },
  contextMenu: buildContextMenuForResource({ collection: 'data-products', id: resource.data.id, version: resource.data.version }),
});

export const getTriggerReceiverNodeData = (receiver: MessageReceiver, mode: 'simple' | 'full') => {
  if (receiver.collection !== 'domains') return getRoutableNodeData(receiver, mode);

  return {
    title: receiver.data.id,
    mode,
    domain: {
      ...receiver,
      data: {
        ...receiver.data,
        // Raw domain entries contain service pointers, while the visualiser's
        // domain node expects hydrated services in full mode.
        services: [],
      },
    },
    contextMenu: buildContextMenuForResource({
      collection: 'domains',
      id: receiver.data.id,
      version: receiver.data.version,
    }),
  };
};

export const createTriggerMessageNode = (
  message: CollectionEntry<CollectionMessageTypes>,
  mode: 'simple' | 'full',
  isFocused = false
) =>
  createNode({
    id: generateIdForNode(message),
    type: message.collection,
    data: {
      mode,
      ...(isFocused ? { isFocused: true } : {}),
      message: { ...message.data, ...getOperationFields(message.data) },
      contextMenu: buildContextMenuForMessage({
        id: message.data.id,
        version: message.data.version,
        name: message.data.name,
        collection: message.collection,
        schemaPath: (message.data as any).schemaPath,
      }),
    },
    position: { x: 0, y: 0 },
  });

const getNodesAndEdges = async ({
  id,
  version,
  mode = 'simple',
  channelRenderMode = 'flat',
  collection = [],
  channels = [],
  layout = true,
}: Props) => {
  const nodes: any[] = [],
    edges: any[] = [];

  const message = collection.find((message) => {
    return message.data.id === id && message.data.version === version;
  });

  // Nothing found...
  if (!message) {
    return {
      nodes: [],
      edges: [],
    };
  }

  // Pre-calculate channel map for O(1) lookups
  const channelMap = createVersionedMap(channels);

  // Trigger metadata lives on raw receive pointers. Hydrated resources replace
  // those pointers with messages, so load the raw collections for this relation.
  const [events, commands, queries, services, agents, domains, containers] = await Promise.all([
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('services'),
    getCollection('agents'),
    getCollection('domains'),
    getCollection('containers'),
  ]);
  const allMessages = [...events, ...commands, ...queries] as CollectionEntry<CollectionMessageTypes>[];
  const messageReceivers = [...services, ...agents, ...domains, ...containers] as MessageReceiver[];

  // We always render the message itself
  nodes.push({
    id: generateIdForNode(message),
    sourcePosition: 'right',
    targetPosition: 'left',
    data: {
      mode,
      isFocused: true,
      message: {
        ...message.data,
        ...getOperationFields(message.data),
      },
      contextMenu: buildContextMenuForMessage({
        id: message.data.id,
        version: message.data.version,
        name: message.data.name,
        collection: message.collection,
        schemaPath: (message.data as any).schemaPath,
      }),
    },
    position: { x: 0, y: 0 },
    type: message.collection,
  });

  // Services and containers are drawn at their current version, not once per archived version
  const isDrawn = (resource: ProducerConsumerResource) =>
    (resource.collection !== 'services' && resource.collection !== 'containers') || isCurrentVersion(resource);
  const producers = ((message.data.producers as ProducerConsumerResource[]) || []).filter(isDrawn);
  const consumers = ((message.data.consumers as ProducerConsumerResource[]) || []).filter(isDrawn);

  // Resources that both send and receive the message get a direct "publishes and subscribes" edge, unless they do
  // both through channels: then the channel loops already draw the route from the message back to them
  const routableProducers = producers.filter(isRoutable);
  const routableConsumers = consumers.filter(isRoutable);
  const matchesMessage = (pointer: { id: string; version?: string }) =>
    pointer.id === message.data.id && versionMatches(pointer.version, message.data.version);
  const sendsAndReceivesThroughChannels = (resource: RoutableResource) =>
    (resource.data.sends?.find(matchesMessage)?.to ?? []).length > 0 &&
    (resource.data.receives?.find(matchesMessage)?.from ?? []).length > 0;
  const bothSentAndReceived = (
    findMatchingNodes(routableProducers as any, routableConsumers as any) as RoutableResource[]
  ).filter((resource) => !sendsAndReceivesThroughChannels(resource));

  for (const producer of producers) {
    nodes.push({
      id: generateIdForNode(producer),
      type: getNodeType(producer),
      sourcePosition: 'right',
      targetPosition: 'left',
      data: isDataProduct(producer) ? getDataProductNodeData(producer, mode) : getRoutableNodeData(producer, mode),
      position: { x: 0, y: 0 },
    });

    // Data products don't have channel configuration, so connect directly to the message
    if (isDataProduct(producer)) {
      const rootSourceAndTarget = {
        source: { id: generateIdForNode(producer), collection: producer.collection },
        target: { id: generateIdForNode(message), collection: message.collection },
      };

      edges.push({
        id: generatedIdForEdge(producer, message),
        source: generateIdForNode(producer),
        target: generateIdForNode(message),
        label: 'produces',
        data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
        animated: false,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
        },
      });
      continue;
    }

    // Service/agent-specific channel handling
    const routableProducer = producer as RoutableResource;

    // Is the producer sending this message to a channel?
    const producerConfigurationForMessage = routableProducer.data.sends?.find(
      (send) => send.id === message.data.id && versionMatches(send.version, message.data.version)
    );
    const producerChannelConfiguration = producerConfigurationForMessage?.to ?? [];

    const producerHasChannels = producerChannelConfiguration?.length > 0;

    const rootSourceAndTarget = {
      source: { id: generateIdForNode(producer), collection: producer.collection },
      target: { id: generateIdForNode(message), collection: message.collection },
    };

    // If the producer does not have any channels defined, then we just connect the producer to the event directly
    if (!producerHasChannels) {
      edges.push(
        withSendsText(
          {
            id: generatedIdForEdge(producer, message),
            source: generateIdForNode(producer),
            target: generateIdForNode(message),
            label: getEdgeLabelForServiceAsTarget(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            animated: false,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 20,
              height: 20,
            },
          },
          producer,
          message
        )
      );
      continue;
    }

    // If the producer has channels defined, we need to render them
    for (const producerChannel of producerChannelConfiguration) {
      const channel = findInMap(channelMap, producerChannel.id, producerChannel.version) as CollectionEntry<'channels'>;

      // If we cannot find the channel in EventCatalog, we just connect the producer to the event directly
      if (!channel) {
        edges.push(
          withSendsText(
            createEdge({
              id: generatedIdForEdge(producer, message),
              source: generateIdForNode(producer),
              target: generateIdForNode(message),
              label: getEdgeLabelForMessageAsSource(message),
              data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            }),
            producer,
            message
          )
        );
        continue;
      }

      // We render the channel node
      nodes.push(
        createNode({
          id: generateIdForNode(channel),
          type: channel.collection,
          data: {
            mode,
            channel: { ...channel.data },
            contextMenu: buildContextMenuForResource({
              collection: 'channels',
              id: channel.data.id,
              version: channel.data.version,
            }),
          },
          position: { x: 0, y: 0 },
        })
      );

      // Connect the producer to the message
      edges.push(
        withSendsText(
          createEdge({
            id: generatedIdForEdge(producer, message),
            source: generateIdForNode(producer),
            target: generateIdForNode(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            label: getEdgeLabelForServiceAsTarget(message),
          }),
          producer,
          message
        )
      );

      // Connect the message to the channel
      edges.push(
        createEdge({
          id: generatedIdForEdge(message, channel),
          source: generateIdForNode(message),
          target: generateIdForNode(channel),
          data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          label: 'routes to',
        })
      );
    }
  }

  // The resources that consume the message
  for (const consumer of consumers) {
    nodes.push({
      id: generateIdForNode(consumer),
      sourcePosition: 'right',
      targetPosition: 'left',
      data: isDataProduct(consumer) ? getDataProductNodeData(consumer, mode) : getRoutableNodeData(consumer, mode),
      position: { x: 0, y: 0 },
      type: getNodeType(consumer),
    });

    // Data products don't have channel configuration, so connect directly from the message
    if (isDataProduct(consumer)) {
      const rootSourceAndTarget = {
        source: { id: generateIdForNode(message), collection: message.collection },
        target: { id: generateIdForNode(consumer), collection: consumer.collection },
      };

      edges.push(
        createEdge({
          id: generatedIdForEdge(message, consumer),
          source: generateIdForNode(message),
          target: generateIdForNode(consumer),
          label: 'consumed by',
          data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
        })
      );
      continue;
    }

    // Service/agent-specific channel handling
    const routableConsumer = consumer as RoutableResource;

    // Is the consumer receiving this message from a channel?
    const consumerConfigurationForMessage = routableConsumer.data.receives?.find(
      (receive) => receive.id === message.data.id && versionMatches(receive.version, message.data.version)
    );
    const consumerChannelConfiguration = consumerConfigurationForMessage?.from ?? [];

    const consumerHasChannels = consumerChannelConfiguration.length > 0;

    const rootSourceAndTarget = {
      source: { id: generateIdForNode(message), collection: message.collection },
      target: { id: generateIdForNode(consumer), collection: consumer.collection },
    };

    // If the consumer does not have any channels defined, connect the consumer to the event directly
    if (!consumerHasChannels) {
      edges.push(
        withReceivesText(
          createEdge({
            id: generatedIdForEdge(message, consumer),
            source: generateIdForNode(message),
            target: generateIdForNode(consumer),
            label: getEdgeLabelForMessageAsSource(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          }),
          consumer,
          message
        )
      );
    }

    // If the consumer has channels defined, we try and render them
    for (const consumerChannel of consumerChannelConfiguration) {
      const channel = findInMap(channelMap, consumerChannel.id, consumerChannel.version) as CollectionEntry<'channels'>;

      // If we cannot find the channel in EventCatalog, we connect the message directly to the consumer
      if (!channel) {
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(message, consumer),
              source: generateIdForNode(message),
              target: generateIdForNode(consumer),
              label: getEdgeLabelForMessageAsSource(message),
              data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            }),
            consumer,
            message
          )
        );
        continue;
      }

      // Can any of the consumer channels be linked to any of the producer channels?
      // Only consider producers that send through channels for channel linking (data products don't have sends/receives)
      const producerChannels = routableProducers
        .map((producer) => {
          const config = producer.data.sends?.find(
            (send) => send.id === message.data.id && versionMatches(send.version, message.data.version)
          );
          return config?.to ?? [];
        })
        .flat();
      const consumerChannels =
        routableConsumer.data.receives?.find(
          (receive) => receive.id === message.data.id && versionMatches(receive.version, message.data.version)
        )?.from ?? [];

      const resolvedProducerChannels = producerChannels
        .map(
          (producerChannel) =>
            findInMap(channelMap, producerChannel.id, producerChannel.version) as CollectionEntry<'channels'> | undefined
        )
        .filter((resolved): resolved is CollectionEntry<'channels'> => resolved !== undefined);
      const resolvedConsumerChannels = consumerChannels
        .map(
          (consumerChannel) =>
            findInMap(channelMap, consumerChannel.id, consumerChannel.version) as CollectionEntry<'channels'> | undefined
        )
        .filter((resolved): resolved is CollectionEntry<'channels'> => resolved !== undefined);

      for (const producerChannelValue of resolvedProducerChannels) {
        for (const consumerChannelValue of resolvedConsumerChannels) {
          const channelChainToRender = getChannelChain(producerChannelValue, consumerChannelValue, channels);

          // If there is a chain between them we need to render them al
          if (channelChainToRender.length > 0) {
            const { nodes: channelNodes, edges: channelEdges } = getNodesAndEdgesForChannelChain({
              source: message,
              target: consumer,
              channelChain: channelChainToRender,
              mode,
            });

            nodes.push(...channelNodes);
            edges.push(...channelEdges);
          } else {
            // There is no chain found, we need to render the channel between message and the consumers
            nodes.push(
              createNode({
                id: generateIdForNode(channel),
                type: channel.collection,
                data: { mode, channel: { ...channel.data } },
                position: { x: 0, y: 0 },
              })
            );
            edges.push(
              createEdge({
                id: generatedIdForEdge(message, channel),
                source: generateIdForNode(message),
                target: generateIdForNode(channel),
                label: 'routes to',
                data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
              })
            );
            edges.push(
              withReceivesText(
                createEdge({
                  id: generatedIdForEdge(channel, consumer),
                  source: generateIdForNode(channel),
                  target: generateIdForNode(consumer),
                  label: getEdgeLabelForMessageAsSource(message),
                  data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
                }),
                consumer,
                message
              )
            );
          }
        }
      }

      // If producer does not have any resolved channels, connect via the consumer channel
      if (resolvedProducerChannels.length === 0 && channel) {
        // Create the channel node
        nodes.push(
          createNode({
            id: generateIdForNode(channel),
            type: channel.collection,
            data: { mode, channel: { ...channel.data } },
            position: { x: 0, y: 0 },
          })
        );

        // Connect the message to the channel
        edges.push(
          createEdge({
            id: generatedIdForEdge(message, channel),
            source: generateIdForNode(message),
            target: generateIdForNode(channel),
            label: 'routes to',
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          })
        );

        // Connect the channel to the consumer
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(channel, consumer),
              source: generateIdForNode(channel),
              target: generateIdForNode(consumer),
              label: getEdgeLabelForMessageAsSource(message),
              data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            }),
            consumer,
            message
          )
        );
      }
    }
  }

  // Handle messages that are both sent and received
  bothSentAndReceived.forEach((_message) => {
    if (message) {
      edges.push(
        withMessageEdgeText(
          createEdge({
            id: generatedIdForEdge(message, _message) + '-both',
            source: generateIdForNode(message),
            target: generateIdForNode(_message),
            label: 'publishes and subscribes',
            data: {
              customColor: getColorFromString(message.data.id),
              rootSourceAndTarget: { source: message, target: _message },
            },
          }),
          getSendsAndReceivesText(_message, message, { sends: 'publishes', receives: 'subscribes' })
        )
      );
    }
  });

  const appendNode = (node: Node) => {
    if (!nodes.some((existingNode: Node) => existingNode.id === node.id)) nodes.push(node);
  };
  const appendEdge = (
    source: any,
    target: any,
    label: string,
    colorMessage: CollectionEntry<CollectionMessageTypes>,
    text?: MessageEdgeText
  ) => {
    const id = generatedIdForEdge(source, target);
    if (edges.some((edge: Edge) => edge.id === id)) return;

    edges.push(
      withMessageEdgeText(
        createEdge({
          id,
          source: generateIdForNode(source),
          target: generateIdForNode(target),
          label,
          data: {
            customColor: getColorFromString(colorMessage.data.id),
            rootSourceAndTarget: {
              source: { id: generateIdForNode(source), collection: source.collection },
              target: { id: generateIdForNode(target), collection: target.collection },
            },
          },
        }),
        text
      )
    );
  };
  const appendReceiver = (receiver: MessageReceiver) => {
    const receiverId = generateIdForNode(receiver);
    if (nodes.some((node: Node) => node.id === receiverId)) return;

    appendNode(
      createNode({
        id: receiverId,
        type: getNodeType(receiver),
        data: getTriggerReceiverNodeData(receiver, mode),
        position: { x: 0, y: 0 },
      })
    );
  };

  // Complete both sides of a trigger chain around the focused message:
  // triggering message -> receiver -> triggered message.
  for (const relation of getTriggeredByOfMessage(messageReceivers, message, allMessages)) {
    appendNode(createTriggerMessageNode(relation.message, mode));
    appendReceiver(relation.receiver);
    appendEdge(
      relation.message,
      relation.receiver,
      getEdgeLabelForMessageAsSource(relation.message),
      relation.message,
      findMessageEdge(relation.receiver, 'receives', relation.message)
    );
    appendEdge(
      relation.receiver,
      message,
      getEdgeLabelForServiceAsTarget(message),
      message,
      findMessageEdge(relation.receiver, 'sends', message)
    );
  }

  for (const relation of getTriggersOfMessage(messageReceivers, message, allMessages)) {
    appendReceiver(relation.receiver);
    appendNode(createTriggerMessageNode(relation.message, mode));
    appendEdge(
      message,
      relation.receiver,
      getEdgeLabelForMessageAsSource(message),
      message,
      findMessageEdge(relation.receiver, 'receives', message)
    );
    appendEdge(
      relation.receiver,
      relation.message,
      getEdgeLabelForServiceAsTarget(relation.message),
      relation.message,
      findMessageEdge(relation.receiver, 'sends', relation.message)
    );
  }

  // Each producer and consumer pair adds the channels between them, so a channel several of them use is added
  // more than once: keep the first of each node and edge
  const graph = { nodes: uniqueById(nodes), edges: uniqueById(edges) };

  if (!layout) return graph;

  return layoutNodeGraph(graph);
};

const uniqueById = <T extends { id: string }>(items: T[]): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(item.id) && !!seen.add(item.id));
};

export const getNodesAndEdgesForQueries = async ({
  id,
  version,
  mode = 'simple',
  channelRenderMode = 'flat',
  layout = true,
}: Props) => {
  const [queries, channels] = await Promise.all([getQueries(), getChannels()]);
  return getNodesAndEdges({ id, version, mode, channelRenderMode, collection: queries, channels, layout });
};

export const getNodesAndEdgesForCommands = async ({
  id,
  version,
  mode = 'simple',
  channelRenderMode = 'flat',
  layout = true,
}: Props) => {
  const [commands, channels] = await Promise.all([getCommands(), getChannels()]);
  return getNodesAndEdges({ id, version, mode, channelRenderMode, collection: commands, channels, layout });
};

export const getNodesAndEdgesForEvents = async ({
  id,
  version,
  mode = 'simple',
  channelRenderMode = 'flat',
  layout = true,
}: Props) => {
  const [events, channels] = await Promise.all([getEvents(), getChannels()]);
  return getNodesAndEdges({ id, version, mode, channelRenderMode, collection: events, channels, layout });
};

export const getNodesAndEdgesForConsumedMessage = ({
  message,
  targetChannels = [],
  services,
  agents = [],
  containers = [],
  channels,
  currentNodes = [],
  target,
  mode = 'simple',
  channelMap,
}: {
  message: CollectionEntry<CollectionMessageTypes>;
  targetChannels?: { id: string; version: string }[];
  services: CollectionEntry<'services'>[];
  agents?: CollectionEntry<'agents'>[];
  /** Containers that send the message themselves (e.g. change data capture), drawn as its producers */
  containers?: CollectionEntry<'containers'>[];
  channels: CollectionEntry<'channels'>[];
  currentNodes: Node[];
  target: RoutableResource;
  mode?: 'simple' | 'full';
  channelMap?: Map<string, CollectionEntry<'channels'>[]>;
}) => {
  let nodes = [] as Node[],
    edges: any[] = [];

  // Use the provided map or create one if missing
  const map = channelMap || createVersionedMap(channels);

  const messageId = generateIdForNode(message);

  const rootSourceAndTarget = {
    source: { id: generateIdForNode(message), collection: message.collection },
    target: { id: generateIdForNode(target), collection: target.collection },
  };

  // Render the message node
  nodes.push(
    createNode({
      id: messageId,
      type: message.collection,
      data: {
        mode,
        message: { ...message.data, ...getOperationFields(message.data) },
        contextMenu: buildContextMenuForMessage({
          id: message.data.id,
          version: message.data.version,
          name: message.data.name,
          collection: message.collection,
          schemaPath: (message.data as any).schemaPath,
        }),
      },
      position: { x: 0, y: 0 },
    })
  );

  // Render the target node
  nodes.push(
    createNode({
      id: generateIdForNode(target),
      type: getNodeType(target),
      data: getRoutableNodeData(target, mode),
      position: { x: 0, y: 0 },
    })
  );

  const targetMessageConfiguration = target.data.receives?.find(
    (receive) => receive.id === message.data.id && versionMatches(receive.version, message.data.version)
  );
  const channelsFromMessageToTarget = targetMessageConfiguration?.from ?? [];
  const hydratedChannelsFromMessageToTarget = channelsFromMessageToTarget
    .map((channel) => findInMap(map, channel.id, channel.version))
    .filter((channel): channel is CollectionEntry<'channels'> => channel !== undefined);

  // Now we get the producers of the message and create nodes and edges for them
  const producers = [
    ...getAgentProducersOfMessage(agents, message),
    ...getProducersOfMessage(services, message),
    ...getProducersOfMessage(containers, message),
  ] as RoutableResource[];

  const hasProducers = producers.length > 0;
  const targetHasDefinedChannels = targetChannels.length > 0;

  // Warning edge if no producers or target channels are defined
  if (!hasProducers && !targetHasDefinedChannels) {
    edges.push(
      withReceivesText(
        createEdge({
          id: generatedIdForEdge(message, target) + '-warning',
          source: messageId,
          target: generateIdForNode(target),
          label: getEdgeLabelForMessageAsSource(message),
          data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
        }),
        target,
        message
      )
    );
  }

  // If the target defined channels they consume the message from, we need to create the channel nodes and edges
  if (targetHasDefinedChannels) {
    for (const targetChannel of targetChannels) {
      const channel = findInMap(map, targetChannel.id, targetChannel.version) as CollectionEntry<'channels'>;

      if (!channel) {
        // No channe found, we just connect the message to the target directly
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(message, target),
              source: messageId,
              target: generateIdForNode(target),
              label: getEdgeLabelForMessageAsSource(message),
              data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            }),
            target,
            message
          )
        );
        continue;
      }

      const channelId = generateIdForNode(channel);

      // Create the channel node
      nodes.push(
        createNode({
          id: channelId,
          type: channel.collection,
          data: {
            mode,
            channel: { ...channel.data, ...channel, id: channel.data.id },
            contextMenu: buildContextMenuForResource({
              collection: 'channels',
              id: channel.data.id,
              version: channel.data.version,
            }),
          },
          position: { x: 0, y: 0 },
        })
      );

      // Connect the channel to the target
      edges.push(
        withReceivesText(
          createEdge({
            id: generatedIdForEdge(channel, target),
            source: channelId,
            target: generateIdForNode(target),
            label: getEdgeLabelForMessageAsSource(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          }),
          target,
          message
        )
      );

      // If we dont have any producers, we will connect the message to the channel directly
      if (producers.length === 0) {
        edges.push(
          createEdge({
            id: generatedIdForEdge(message, channel),
            source: messageId,
            target: channelId,
            label: 'routes to',
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          })
        );
      }
    }
  }

  // Process the producers for the message
  for (const producer of producers) {
    const producerId = generateIdForNode(producer);

    // Create the producer node
    nodes.push(
      createNode({
        id: producerId,
        type: getNodeType(producer),
        data: getRoutableNodeData(producer, mode),
        position: { x: 0, y: 0 },
      })
    );

    // The message is always connected directly to the producer
    edges.push(
      withSendsText(
        createEdge({
          id: generatedIdForEdge(producer, message),
          source: producerId,
          target: messageId,
          label: getEdgeLabelForServiceAsTarget(message),
          data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
        }),
        producer,
        message
      )
    );

    // Check if the producer is sending the message to a channel
    const producerConfigurationForMessage = producer.data.sends?.find(
      (send) => send.id === message.data.id && versionMatches(send.version, message.data.version)
    );
    const producerChannelConfiguration = producerConfigurationForMessage?.to ?? [];

    const producerHasChannels = producerChannelConfiguration.length > 0;
    const targetHasChannels = hydratedChannelsFromMessageToTarget.length > 0;

    // If the producer or target (consumer) has no channels defined, we just connect the message to the consumer directly
    // of the target has no channels defined, we just connect the message to the target directly
    if ((!producerHasChannels && !targetHasChannels) || !targetHasChannels) {
      edges.push(
        withReceivesText(
          createEdge({
            id: generatedIdForEdge(message, target),
            source: messageId,
            target: generateIdForNode(target),
            label: getEdgeLabelForMessageAsSource(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          }),
          target,
          message
        )
      );
      continue;
    }

    // If the target has channels but the producer does not
    // We then connect the message to the channels directly
    if (targetHasChannels && !producerHasChannels) {
      for (const targetChannel of hydratedChannelsFromMessageToTarget) {
        edges.push(
          createEdge({
            id: generatedIdForEdge(message, targetChannel),
            source: messageId,
            target: generateIdForNode(targetChannel),
            label: 'routes to',
            data: {
              customColor: getColorFromString(message.data.id),
              rootSourceAndTarget: {
                source: { id: generateIdForNode(message), collection: message.collection },
                target: { id: generateIdForNode(target), collection: target.collection },
              },
            },
          })
        );
      }
      continue;
    }

    // Process each producer channel configuration
    for (const producerChannel of producerChannelConfiguration) {
      const channel = findInMap(map, producerChannel.id, producerChannel.version) as CollectionEntry<'channels'>;

      // If we cannot find the channel in EventCatalog, we just connect the message to the target directly
      if (!channel) {
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(message, target),
              source: messageId,
              target: generateIdForNode(target),
              label: getEdgeLabelForMessageAsSource(message),
              data: {
                customColor: getColorFromString(message.data.id),
                rootSourceAndTarget: {
                  source: { id: generateIdForNode(message), collection: message.collection },
                  target: { id: generateIdForNode(target), collection: target.collection },
                },
              },
            }),
            target,
            message
          )
        );
        continue;
      }

      // Does the producer have any channels defined? If not, we just connect the message to the target directly
      if (!producerHasChannels) {
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(message, target),
              source: messageId,
              target: generateIdForNode(target),
              label: getEdgeLabelForMessageAsSource(message),
              data: {
                customColor: getColorFromString(message.data.id),
                rootSourceAndTarget: {
                  source: { id: generateIdForNode(message), collection: message.collection },
                  target: { id: generateIdForNode(target), collection: target.collection },
                },
              },
            }),
            target,
            message
          )
        );
        continue;
      }

      // The producer does have channels defined, we need to try and work out the path the message takes to the target
      for (const targetChannel of hydratedChannelsFromMessageToTarget) {
        const channelChainToRender = getChannelChain(channel, targetChannel, channels);
        if (channelChainToRender.length > 0) {
          const { nodes: channelNodes, edges: channelEdges } = getNodesAndEdgesForChannelChain({
            source: message,
            target: target,
            channelChain: channelChainToRender,
            mode,
          });

          nodes.push(...channelNodes);
          edges.push(...channelEdges);

          break;
        } else {
          // No chain found create the channel, and connect the message to the target channel directly
          nodes.push(
            createNode({
              id: generateIdForNode(targetChannel),
              type: targetChannel.collection,
              data: { mode, channel: { ...targetChannel.data, ...targetChannel } },
              position: { x: 0, y: 0 },
            })
          );
          edges.push(
            createEdge({
              id: generatedIdForEdge(message, targetChannel),
              source: messageId,
              target: generateIdForNode(targetChannel),
              label: 'routes to',
              data: {
                rootSourceAndTarget: {
                  source: { id: generateIdForNode(message), collection: message.collection },
                  target: { id: generateIdForNode(targetChannel), collection: targetChannel.collection },
                },
              },
            })
          );
        }
      }
    }
  }

  // Remove any nodes that are already in the current nodes (already on the UI)
  nodes = nodes.filter((node) => !currentNodes.find((n) => n.id === node.id));

  //  Make sure all nodes are unique
  const uniqueNodes = nodes.filter((node, index, self) => index === self.findIndex((t) => t.id === node.id));

  const uniqueEdges = edges.filter(
    (edge: any, index: number, self: any[]) => index === self.findIndex((t: any) => t.id === edge.id)
  );

  return { nodes: uniqueNodes, edges: uniqueEdges };
};

export const getNodesAndEdgesForProducedMessage = ({
  message,
  sourceChannels,
  services,
  agents = [],
  containers = [],
  channels,
  currentNodes = [],
  currentEdges = [],
  source,
  mode = 'simple',
  channelMap,
}: {
  message: CollectionEntry<CollectionMessageTypes>;
  sourceChannels?: { id: string; version: string }[];
  services: CollectionEntry<'services'>[];
  agents?: CollectionEntry<'agents'>[];
  /** Containers that receive the message themselves (e.g. a sink connector), drawn as its consumers */
  containers?: CollectionEntry<'containers'>[];
  channels: CollectionEntry<'channels'>[];
  currentNodes: Node[];
  currentEdges: Edge[];
  source: RoutableResource;
  mode?: 'simple' | 'full';
  channelMap?: Map<string, CollectionEntry<'channels'>[]>;
}) => {
  let nodes = [] as Node[],
    edges: any[] = [];

  // Use provided map or create one
  const map = channelMap || createVersionedMap(channels);

  const messageId = generateIdForNode(message);

  const rootSourceAndTarget = {
    source: { id: generateIdForNode(source), collection: source.collection },
    target: { id: generateIdForNode(message), collection: message.collection },
  };

  // Render the message node
  nodes.push(
    createNode({
      id: messageId,
      type: message.collection,
      data: {
        mode,
        message: { ...message.data, ...getOperationFields(message.data) },
        contextMenu: buildContextMenuForMessage({
          id: message.data.id,
          version: message.data.version,
          name: message.data.name,
          collection: message.collection,
          schemaPath: (message.data as any).schemaPath,
        }),
      },
      position: { x: 0, y: 0 },
    })
  );

  // Render the producer node
  nodes.push(
    createNode({
      id: generateIdForNode(source),
      type: getNodeType(source),
      data: getRoutableNodeData(source, mode),
      position: { x: 0, y: 0 },
    })
  );

  // Render the edge from the producer to the message
  edges.push(
    withSendsText(
      createEdge({
        id: generatedIdForEdge(source, message),
        source: generateIdForNode(source),
        target: messageId,
        label: getEdgeLabelForServiceAsTarget(message),
        data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
      }),
      source,
      message
    )
  );

  const sourceMessageConfiguration = source.data.sends?.find(
    (send) => send.id === message.data.id && versionMatches(send.version, message.data.version)
  );
  const channelsFromSourceToMessage = sourceMessageConfiguration?.to ?? [];

  const hydratedChannelsFromSourceToMessage = channelsFromSourceToMessage
    .map((channel) => findInMap(map, channel.id, channel.version))
    .filter((channel): channel is CollectionEntry<'channels'> => channel !== undefined);

  // If the source defined channels they send the message to, we need to create the channel nodes and edges
  if (sourceChannels && sourceChannels.length > 0) {
    for (const sourceChannel of sourceChannels) {
      const channel = findInMap(map, sourceChannel.id, sourceChannel.version) as CollectionEntry<'channels'>;

      if (!channel) {
        // No channel found, we just connect the source directly to the message
        edges.push(
          withSendsText(
            createEdge({
              id: generatedIdForEdge(source, message),
              source: generateIdForNode(source),
              target: messageId,
              label: getEdgeLabelForServiceAsTarget(message),
              data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
            }),
            source,
            message
          )
        );
        continue;
      }

      const channelId = generateIdForNode(channel);

      // Create the channel node
      nodes.push(
        createNode({
          id: channelId,
          type: channel.collection,
          data: {
            mode,
            channel: { ...channel.data, ...channel, mode, id: channel.data.id },
            contextMenu: buildContextMenuForResource({
              collection: 'channels',
              id: channel.data.id,
              version: channel.data.version,
            }),
          },
          position: { x: 0, y: 0 },
        })
      );

      // Connect the produced message to the channel
      edges.push(
        createEdge({
          id: generatedIdForEdge(message, channel),
          source: messageId,
          target: channelId,
          label: 'routes to',
          data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
        })
      );
    }
  }

  // Now we get the consumers of the message and create nodes and edges for them
  const consumers = [
    ...getAgentConsumersOfMessage(agents, message),
    ...getConsumersOfMessage(services, message),
    ...getConsumersOfMessage(containers, message),
  ] as RoutableResource[];

  // TODO: Make this a UI Switch in the future....
  const latestConsumers = consumers.filter((consumer) => {
    const collection = consumer.collection === 'agents' ? agents : consumer.collection === 'containers' ? containers : services;
    return getLatestVersionInCollectionById(collection as any, consumer.data.id) === consumer.data.version;
  });

  // Process the consumers for the message
  for (const consumer of latestConsumers) {
    const consumerId = generateIdForNode(consumer);

    // Create the consumer node
    nodes.push(
      createNode({
        id: consumerId,
        type: getNodeType(consumer),
        data: getRoutableNodeData(consumer, mode),
        position: { x: 0, y: 0 },
      })
    );

    // Check if the consumer is consuming the message from a channel
    const consumerConfigurationForMessage = consumer.data.receives?.find(
      (receive) => receive.id === message.data.id && versionMatches(receive.version, message.data.version)
    );
    const consumerChannelConfiguration = consumerConfigurationForMessage?.from ?? [];

    const consumerHasChannels = consumerChannelConfiguration.length > 0;
    const producerHasChannels = hydratedChannelsFromSourceToMessage.length > 0;

    // If the consumer and producer have no channels defined,
    // or the consumer has no channels defined, we just connect the message to the consumer directly
    if ((!consumerHasChannels && !producerHasChannels) || !consumerHasChannels) {
      edges.push(
        withReceivesText(
          createEdge({
            id: generatedIdForEdge(message, consumer),
            source: messageId,
            target: consumerId,
            label: getEdgeLabelForMessageAsSource(message),
            data: { customColor: getColorFromString(message.data.id), rootSourceAndTarget },
          }),
          consumer,
          message
        )
      );
      continue;
    }

    // Process each consumer channel configuration
    for (const consumerChannel of consumerChannelConfiguration) {
      const channel = findInMap(map, consumerChannel.id, consumerChannel.version) as CollectionEntry<'channels'>;

      const edgeProps = { customColor: getColorFromString(message.data.id), rootSourceAndTarget };

      // If the channel cannot be found in EventCatalog, we just connect the message to the consumer directly
      // as a fallback, rather than just an empty node floating around
      if (!channel) {
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(message, consumer),
              source: messageId,
              target: consumerId,
              label: 'consumes',
              data: edgeProps,
            }),
            consumer,
            message
          )
        );
        continue;
      }

      // We always add the consumer channel to be rendered
      nodes.push(
        createNode({
          id: generateIdForNode(channel),
          type: channel.collection,
          data: {
            mode,
            channel: { ...channel.data, ...channel },
            contextMenu: buildContextMenuForResource({
              collection: 'channels',
              id: channel.data.id,
              version: channel.data.version,
            }),
          },
          position: { x: 0, y: 0 },
        })
      );

      // If the producer does not have any channels defined, we connect the message to the consumers channel directly
      if (!producerHasChannels) {
        edges.push(
          createEdge({
            id: generatedIdForEdge(message, channel),
            source: messageId,
            target: generateIdForNode(channel),
            label: 'routes to',
            data: edgeProps,
          })
        );
        edges.push(
          withReceivesText(
            createEdge({
              id: generatedIdForEdge(channel, consumer),
              source: generateIdForNode(channel),
              target: generateIdForNode(consumer),
              label: getEdgeLabelForMessageAsSource(message),
              data: {
                ...edgeProps,
                rootSourceAndTarget: {
                  source: { id: generateIdForNode(message), collection: message.collection },
                  target: { id: generateIdForNode(consumer), collection: consumer.collection },
                },
              },
            }),
            consumer,
            message
          )
        );
        continue;
      }

      // The producer has channels defined, we need to try and work out the path the message takes to the consumer
      for (const sourceChannel of hydratedChannelsFromSourceToMessage) {
        const channelChainToRender = getChannelChain(sourceChannel, channel, channels);

        if (channelChainToRender.length > 0) {
          const { nodes: channelNodes, edges: channelEdges } = getNodesAndEdgesForChannelChain({
            source: message,
            target: consumer,
            channelChain: channelChainToRender,
            mode,
          });

          nodes.push(...channelNodes);
          edges.push(...channelEdges);
        } else {
          // No chain found, we need to connect to the message to the channel
          // And the channel to the consumer
          edges.push(
            createEdge({
              id: generatedIdForEdge(message, channel),
              source: messageId,
              target: generateIdForNode(channel),
              label: 'routes to',
              data: {
                ...edgeProps,
                rootSourceAndTarget: {
                  source: { id: generateIdForNode(message), collection: message.collection },
                  target: { id: generateIdForNode(consumer), collection: consumer.collection },
                },
              },
            })
          );
          // Says which message, after the consumer's own words for receiving it when its receives entry gives some
          const receivesEdge = findMessageEdge(consumer, 'receives', message);
          edges.push(
            withMessageEdgeText(
              createEdge({
                id: generatedIdForEdge(channel, consumer),
                source: generateIdForNode(channel),
                target: generateIdForNode(consumer),
                label: `${receivesEdge?.label?.trim() || getEdgeLabelForMessageAsSource(message, true)} \n ${message.data.name}`,
                data: {
                  ...edgeProps,
                  rootSourceAndTarget: {
                    source: { id: generateIdForNode(message), collection: message.collection },
                    target: { id: generateIdForNode(consumer), collection: consumer.collection },
                  },
                },
              }),
              { description: receivesEdge?.description }
            )
          );
        }
      }
    }
  }

  // Remove any nodes that are already in the current nodes (already on the UI)
  nodes = nodes.filter((node) => !currentNodes.find((n) => n.id === node.id));

  //  Make sure all nodes are unique
  const uniqueNodes = nodes.filter((node, index, self) => index === self.findIndex((t) => t.id === node.id));

  const uniqueEdges = edges.filter(
    (edge: any, index: number, self: any[]) => index === self.findIndex((t: any) => t.id === edge.id)
  );

  return { nodes: uniqueNodes, edges: uniqueEdges };
};
