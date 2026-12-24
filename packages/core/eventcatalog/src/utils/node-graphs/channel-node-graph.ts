import { getCollection, type CollectionEntry } from 'astro:content';
import {
  buildContextMenuForAgent,
  buildContextMenuForMessage,
  buildContextMenuForResource,
  buildContextMenuForService,
  createEdge,
  createNode,
  generatedIdForEdge,
  generateIdForNode,
  getColorFromString,
  getEdgeLabelForMessageAsSource,
  getEdgeLabelForServiceAsTarget,
  getOperationFields,
  getContainerNodeData,
  CONTAINER_NODE_TYPE,
  withReceivesText,
  withSendsText,
} from './utils/utils';
import { layoutNodeGraph } from '@utils/node-graphs/layout-node-graph';
import {
  DEAD_LETTER_EDGE_CLASS,
  DEAD_LETTER_EDGE_LABEL,
  DEAD_LETTER_EDGE_MARKER,
  DEAD_LETTER_EDGE_STYLE,
  DEAD_LETTER_HANDLE,
} from '@eventcatalog/visualiser/layout';
import { createVersionedMap, findInMap } from '@utils/collections/util';
import { getChannelChain, getChannels, getDeadLetterChannel } from '@utils/collections/channels';
import { type Node, type Edge } from '@xyflow/react';
import type { CollectionMessageTypes } from '@types';

interface CollectionItem {
  collection: string;
  data: any;
}

export const getNodesAndEdgesForChannelChain = ({
  source,
  target,
  channelChain = [],
  mode = 'simple',
}: {
  source: CollectionItem;
  target: CollectionItem;
  channelChain: CollectionEntry<'channels'>[];
  mode?: 'simple' | 'full';
}) => {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  // We found a channel chain, we need to render all the channels in the chain
  for (const channel of channelChain) {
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
  }

  // Connect the source to the first channel in the chain
  edges.push(
    createEdge({
      id: generatedIdForEdge(source, channelChain[0]),
      source: generateIdForNode(source),
      target: generateIdForNode(channelChain[0]),
      label: 'routes to',
      data: { customColor: getColorFromString(source.data.id) },
    })
  );

  // Make sure all the channels in the chain are connected together
  for (const channel of channelChain) {
    const index = channelChain.findIndex((c) => c.id === channel.id);
    if (channelChain[index + 1]) {
      edges.push(
        createEdge({
          id: generatedIdForEdge(channel, channelChain[index + 1]),
          source: generateIdForNode(channel),
          target: generateIdForNode(channelChain[index + 1]),
          label: `routes to`,
          data: { customColor: getColorFromString(source.data.id) },
        })
      );
    }
  }

  // Connect the last channel to the target, which accepts a command or query (it handles them) and consumes an event,
  // in the words of the target's receives entry for the message when it gives some
  edges.push(
    withReceivesText(
      createEdge({
        id: generatedIdForEdge(channelChain[channelChain.length - 1], target),
        source: generateIdForNode(channelChain[channelChain.length - 1]),
        target: generateIdForNode(target),
        label: ['commands', 'queries'].includes(source.collection) ? 'accepts' : 'consumes',
        data: { customColor: getColorFromString(source.data.id) },
      }),
      target,
      source
    )
  );

  return { nodes, edges };
};

// Containers send and receive through channels themselves too (e.g. change data capture, a sink connector)
type MessageProducerOrConsumer = CollectionEntry<'services'> | CollectionEntry<'agents'> | CollectionEntry<'containers'>;
type ChannelPointer = { id: string; version?: string };
type ChannelRoute = CollectionEntry<'channels'>[];
type RoutedResource = {
  resource: MessageProducerOrConsumer;
  channelRoutes: ChannelRoute[];
};

interface Props {
  id: string;
  version: string;
  mode?: 'simple' | 'full';
  layout?: boolean;
}

/**
 * Builds the graph for a single channel: everything that publishes into it on the left,
 * everything that consumes out of it on the right, and any channels it routes to (or is
 * routed from) either side of it.
 */
export const getNodesAndEdges = async ({ id, version, mode = 'simple', layout = true }: Props) => {
  const nodes: any[] = [];
  const edges: any[] = [];

  const [channels, services, agents, events, commands, queries, containers] = await Promise.all([
    getChannels(),
    getCollection('services'),
    getCollection('agents'),
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getCollection('containers'),
  ]);

  const channel = channels.find((c) => c.data.id === id && c.data.version === version);

  // Nothing found...
  if (!channel) {
    return { nodes: [], edges: [] };
  }

  const allMessages = [...events, ...commands, ...queries] as CollectionEntry<CollectionMessageTypes>[];
  const messageMap = createVersionedMap(allMessages);
  const channelMap = createVersionedMap(channels);

  const getRoutesThroughFocusedChannel = (
    pointers: ChannelPointer[] | undefined,
    direction: 'producers' | 'consumers'
  ): ChannelRoute[] =>
    (pointers ?? []).flatMap((pointer) => {
      const resolved = findInMap(channelMap, pointer.id, pointer.version) as CollectionEntry<'channels'> | undefined;
      if (!resolved) return [];

      const route =
        direction === 'producers' ? getChannelChain(resolved, channel, channels) : getChannelChain(channel, resolved, channels);

      return route.length > 0 ? [route] : [];
    });

  const routesDirectlyToFocusedChannel = (pointers: ChannelPointer[] | undefined) =>
    (pointers ?? []).some((pointer) => {
      const resolved = findInMap(channelMap, pointer.id, pointer.version) as CollectionEntry<'channels'> | undefined;
      return !!resolved && generateIdForNode(resolved) === generateIdForNode(channel);
    });

  // messageNodeId -> { message, producers, consumers }
  const messageFlows = new Map<
    string,
    {
      message: CollectionEntry<CollectionMessageTypes>;
      producers: RoutedResource[];
      consumers: RoutedResource[];
    }
  >();

  const trackFlow = (
    message: CollectionEntry<CollectionMessageTypes>,
    resource: MessageProducerOrConsumer,
    direction: 'producers' | 'consumers',
    channelRoutes: ChannelRoute[]
  ) => {
    const messageNodeId = generateIdForNode(message);
    const flowForMessage = messageFlows.get(messageNodeId) ?? { message, producers: [], consumers: [] };
    const alreadyTracked = flowForMessage[direction].some(
      (existing) => existing.resource.data.id === resource.data.id && existing.resource.data.version === resource.data.version
    );

    if (!alreadyTracked) {
      flowForMessage[direction].push({ resource, channelRoutes });
    }

    messageFlows.set(messageNodeId, flowForMessage);
  };

  // The channels each message is put on: where its producers send it, or else the channels the message declares
  const channelsMessagesArePutOn = new Map<string, CollectionEntry<'channels'>[]>();
  const addChannelsMessageIsPutOn = (
    message: CollectionEntry<CollectionMessageTypes>,
    pointers: ChannelPointer[] | undefined
  ) => {
    const putOn = channelsMessagesArePutOn.get(generateIdForNode(message)) ?? [];
    for (const pointer of pointers ?? []) {
      const resolved = findInMap(channelMap, pointer.id, pointer.version) as CollectionEntry<'channels'> | undefined;
      if (resolved) putOn.push(resolved);
    }
    channelsMessagesArePutOn.set(generateIdForNode(message), putOn);
  };
  for (const resource of [...services, ...agents, ...containers] as MessageProducerOrConsumer[]) {
    for (const pointer of (resource.data.sends ?? []) as any[]) {
      const message = findInMap(messageMap, pointer.id, pointer.version) as CollectionEntry<CollectionMessageTypes> | undefined;
      if (!message) continue;
      const sentTo = pointer.to as ChannelPointer[] | undefined;
      addChannelsMessageIsPutOn(message, sentTo?.length ? sentTo : (message.data.channels as ChannelPointer[] | undefined));
    }
  }
  for (const message of allMessages) addChannelsMessageIsPutOn(message, message.data.channels as ChannelPointer[] | undefined);

  // A channel this one routes to can be fed by other channels too (e.g. a saga's queue fed by several topics), so a
  // message received from it only passed through this channel if it's put on a channel that leads here. When nothing
  // says where the message is put, it's kept.
  const passesThroughFocusedChannel = (message: CollectionEntry<CollectionMessageTypes>) => {
    const putOn = channelsMessagesArePutOn.get(generateIdForNode(message)) ?? [];
    return putOn.length === 0 || putOn.some((putOnChannel) => getChannelChain(putOnChannel, channel, channels).length > 0);
  };

  for (const resource of [...services, ...agents, ...containers] as MessageProducerOrConsumer[]) {
    const pointerGroups = [
      { pointers: resource.data.sends ?? [], channelKey: 'to' as const, direction: 'producers' as const },
      { pointers: resource.data.receives ?? [], channelKey: 'from' as const, direction: 'consumers' as const },
    ];

    for (const { pointers, channelKey, direction } of pointerGroups) {
      for (const pointer of pointers as any[]) {
        const message = findInMap(messageMap, pointer.id, pointer.version) as CollectionEntry<CollectionMessageTypes> | undefined;

        if (!message) continue;

        const channelPointers = pointer[channelKey] as ChannelPointer[] | undefined;
        const hasExplicitChannels = Array.isArray(channelPointers) && channelPointers.length > 0;
        const effectiveChannelPointers = hasExplicitChannels
          ? channelPointers
          : (message.data.channels as ChannelPointer[] | undefined);
        // A consumer receiving straight from this channel is kept; one receiving from a channel further on, only if
        // the message passed through this channel to get there
        const channelRoutes = getRoutesThroughFocusedChannel(effectiveChannelPointers, direction).filter(
          (route) => direction === 'producers' || route.length === 1 || passesThroughFocusedChannel(message)
        );

        if (channelRoutes.length > 0) {
          trackFlow(message, resource, direction, channelRoutes);
        }
      }
    }
  }

  // Messages whose declared channel routes into the focused channel still belong on the graph,
  // even when no producer or consumer references them.
  for (const message of allMessages) {
    const messageNodeId = generateIdForNode(message);
    const declaredRoutes = getRoutesThroughFocusedChannel(message.data.channels as ChannelPointer[] | undefined, 'producers');
    if (declaredRoutes.length > 0 && !messageFlows.has(messageNodeId)) {
      messageFlows.set(messageNodeId, { message, producers: [], consumers: [] });
    }
  }

  const channelNodeId = generateIdForNode(channel);
  const addedNodeIds = new Set<string>();
  const addedEdgeIds = new Set<string>();

  const addNode = (node: any) => {
    if (addedNodeIds.has(node.id)) return;
    addedNodeIds.add(node.id);
    nodes.push(node);
  };

  const addEdge = (edge: any) => {
    if (addedEdgeIds.has(edge.id)) return;
    addedEdgeIds.add(edge.id);
    edges.push(edge);
  };

  const addResourceNode = (resource: MessageProducerOrConsumer) => {
    if (resource.collection === 'containers') {
      addNode(
        createNode({
          id: generateIdForNode(resource),
          type: CONTAINER_NODE_TYPE,
          data: getContainerNodeData(resource, mode),
          position: { x: 0, y: 0 },
        })
      );
      return;
    }
    addNode(
      createNode({
        id: generateIdForNode(resource),
        type: resource.collection,
        data: {
          mode,
          ...(resource.collection === 'agents' ? { agent: { ...resource.data } } : { service: { ...resource.data } }),
          contextMenu:
            resource.collection === 'agents'
              ? buildContextMenuForAgent({ id: resource.data.id, version: resource.data.version })
              : buildContextMenuForService({
                  id: resource.data.id,
                  version: resource.data.version,
                  specifications: (resource.data as any).specifications,
                  repository: (resource.data as any).repository,
                }),
        },
        position: { x: 0, y: 0 },
      })
    );
  };

  // The channels drawn, for their dead letter channels to be drawn too
  const channelsOnGraph = new Map<string, CollectionEntry<'channels'>>();
  const addChannelNode = (channelToAdd: CollectionEntry<'channels'>, isFocused = false) => {
    channelsOnGraph.set(generateIdForNode(channelToAdd), channelToAdd);
    addNode(
      createNode({
        id: generateIdForNode(channelToAdd),
        type: channelToAdd.collection,
        data: {
          mode,
          ...(isFocused ? { isFocused: true } : {}),
          channel: { ...channelToAdd.data },
          contextMenu: buildContextMenuForResource({
            collection: 'channels',
            id: channelToAdd.data.id,
            version: channelToAdd.data.version,
          }),
        },
        position: { x: 0, y: 0 },
      })
    );
  };

  // The channel itself
  addChannelNode(channel, true);

  const addChannelRoute = (route: ChannelRoute, colorSourceId: string) => {
    route.forEach((channelInRoute) => addChannelNode(channelInRoute, generateIdForNode(channelInRoute) === channelNodeId));

    for (let index = 0; index < route.length - 1; index++) {
      const sourceChannel = route[index];
      const targetChannel = route[index + 1];
      addEdge(
        createEdge({
          id: generatedIdForEdge(sourceChannel, targetChannel),
          source: generateIdForNode(sourceChannel),
          target: generateIdForNode(targetChannel),
          label: 'routes to',
          data: { customColor: getColorFromString(colorSourceId) },
        })
      );
    }
  };

  // channelNodeId + consumerNodeId -> messages consumed, so each channel/consumer pair gets one edge.
  const messagesByConsumer = new Map<
    string,
    {
      sourceChannel: CollectionEntry<'channels'>;
      consumer: MessageProducerOrConsumer;
      messages: CollectionEntry<CollectionMessageTypes>[];
    }
  >();

  for (const { message, producers, consumers } of messageFlows.values()) {
    const messageNodeId = generateIdForNode(message);

    addNode(
      createNode({
        id: messageNodeId,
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

    const producerRoutes = producers.flatMap((producer) => producer.channelRoutes);
    const declaredRoutes = getRoutesThroughFocusedChannel(message.data.channels as ChannelPointer[] | undefined, 'producers');
    const ingressRoutes = producerRoutes.length > 0 ? producerRoutes : declaredRoutes;

    // When only a consumer declares the focused channel, the message still enters at the
    // focused channel, matching the message graph's no-producer-channel behaviour.
    const routesToRender = ingressRoutes.length > 0 ? ingressRoutes : [[channel]];
    for (const route of routesToRender) {
      addChannelRoute(route, message.data.id);
      const firstChannel = route[0];
      addEdge(
        createEdge({
          id: generatedIdForEdge(message, firstChannel),
          source: messageNodeId,
          target: generateIdForNode(firstChannel),
          label: 'routes to',
          data: { customColor: getColorFromString(message.data.id) },
        })
      );
    }

    for (const { resource: producer } of producers) {
      addResourceNode(producer);
      addEdge(
        withSendsText(
          createEdge({
            id: generatedIdForEdge(producer, message),
            source: generateIdForNode(producer),
            target: messageNodeId,
            label: getEdgeLabelForServiceAsTarget(message),
            // A message edge, which "Simulate messages" animates (as on a message's diagram)
            data: { customColor: getColorFromString(message.data.id) },
          }),
          producer,
          message
        )
      );
    }

    for (const { resource: consumer, channelRoutes } of consumers) {
      for (const route of channelRoutes) {
        addChannelRoute(route, message.data.id);
        const sourceChannel = route[route.length - 1];
        const consumerNodeId = generateIdForNode(consumer);
        const groupKey = `${generateIdForNode(sourceChannel)}:${consumerNodeId}`;
        const grouped = messagesByConsumer.get(groupKey) ?? { sourceChannel, consumer, messages: [] };
        if (!grouped.messages.some((groupedMessage) => generateIdForNode(groupedMessage) === messageNodeId)) {
          grouped.messages.push(message);
        }
        messagesByConsumer.set(groupKey, grouped);
      }
    }
  }

  // One edge per consumer, labelled with the message when there is only one (in the words of the consumer's receives
  // entry for it, when it gives some)
  for (const { sourceChannel, consumer, messages } of messagesByConsumer.values()) {
    addResourceNode(consumer);
    const edge = createEdge({
      id: generatedIdForEdge(sourceChannel, consumer),
      source: generateIdForNode(sourceChannel),
      target: generateIdForNode(consumer),
      label: messages.length === 1 ? getEdgeLabelForMessageAsSource(messages[0], true) : `consumes ${messages.length}\nmessages`,
      data: { customColor: getColorFromString(sourceChannel.data.id) },
    });
    addEdge(messages.length === 1 ? withReceivesText(edge, consumer, messages[0]) : edge);
  }

  // Channels this channel routes messages on to
  for (const route of (channel.data.routes ?? []) as { id: string; version?: string }[]) {
    const routedChannel = findInMap(channelMap, route.id, route.version) as CollectionEntry<'channels'> | undefined;
    if (!routedChannel || generateIdForNode(routedChannel) === channelNodeId) continue;

    addChannelNode(routedChannel);
    addEdge(
      createEdge({
        id: generatedIdForEdge(channel, routedChannel),
        source: channelNodeId,
        target: generateIdForNode(routedChannel),
        label: 'routes to',
        data: { customColor: getColorFromString(channel.data.id) },
      })
    );
  }

  // Channels that route messages into this channel
  for (const upstreamChannel of channels) {
    if (generateIdForNode(upstreamChannel) === channelNodeId) continue;
    if (!routesDirectlyToFocusedChannel(upstreamChannel.data.routes as ChannelPointer[] | undefined)) continue;

    addChannelNode(upstreamChannel);
    addEdge(
      createEdge({
        id: generatedIdForEdge(upstreamChannel, channel),
        source: generateIdForNode(upstreamChannel),
        target: channelNodeId,
        label: 'routes to',
        data: { customColor: getColorFromString(upstreamChannel.data.id) },
      })
    );
  }

  // Dead letters: where this channel sends the messages it can't deliver, and the channels that send theirs here
  const addDeadLetterEdge = (source: CollectionEntry<'channels'>, deadLetterChannel: CollectionEntry<'channels'>) =>
    addEdge(
      createEdge({
        // Its own id: a channel can route to the channel it dead letters to as well
        id: `${generatedIdForEdge(source, deadLetterChannel)}-dead-letter`,
        source: generateIdForNode(source),
        // From the bottom of the channel: down, then right into its dead letter channel (put below its consumers)
        sourceHandle: DEAD_LETTER_HANDLE,
        target: generateIdForNode(deadLetterChannel),
        label: DEAD_LETTER_EDGE_LABEL,
        // Red and dashed, an error path (Studio draws it the same from its label)
        className: DEAD_LETTER_EDGE_CLASS,
        style: DEAD_LETTER_EDGE_STYLE,
        markerEnd: DEAD_LETTER_EDGE_MARKER,
        // Not animated by "Simulate messages": a steady flow into a dead letter channel would look like constant failure
        data: { animated: false },
      })
    );

  // The channels that send their dead letters here (worked out by getChannels)
  for (const { id: sourceId, version: sourceVersion } of channel.data.deadLetterFor ?? []) {
    const source = findInMap(channelMap, sourceId, sourceVersion) as CollectionEntry<'channels'> | undefined;
    if (!source) continue;
    addChannelNode(source);
    addDeadLetterEdge(source, channel);
  }

  // Where every channel on the graph sends its dead letters: this channel's, and those of the channels it routes
  // to or from (e.g. each queue a topic fans out to). Not the dead letter channels' own.
  for (const channelOnGraph of [...channelsOnGraph.values()]) {
    const deadLetterChannel = getDeadLetterChannel(channelOnGraph, channels);
    if (!deadLetterChannel) continue;
    addChannelNode(deadLetterChannel);
    addDeadLetterEdge(channelOnGraph, deadLetterChannel);
  }

  if (!layout) return { nodes, edges };

  return layoutNodeGraph({ nodes, edges });
};
