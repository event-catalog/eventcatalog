import { getCollection, type CollectionEntry } from 'astro:content';
import { getChannels } from '@utils/collections/channels';
import {
  generateIdForNode,
  generatedIdForEdge,
  createEdge,
  getColorFromString,
  buildContextMenuForResource,
} from '@utils/node-graphs/utils/utils';
import { layoutNodeGraph } from '@utils/node-graphs/layout-node-graph';

import { findInMap, createVersionedMap, mergeMaps, collectionToResourceMap, isCurrentVersion } from '@utils/collections/util';
import { MarkerType } from '@xyflow/react';
import { getMessages, isCollectionAMessage } from '@utils/collections/messages';
import { getProducersOfMessage } from '@utils/collections/services';
import type { CollectionMessageTypes } from '@types';
import { getNodesAndEdgesForProducedMessage } from './message-node-graph';

interface Props {
  id: string;
  version: string;
  mode?: 'simple' | 'full';
  layout?: boolean;
}

const getNodePropertyFromCollectionType = (type: string) => {
  if (isCollectionAMessage(type)) return 'message';
  if (type === 'containers') return 'data';
  return collectionToResourceMap[type as keyof typeof collectionToResourceMap];
};

export const getNodesAndEdges = async ({ id, version, mode = 'simple', layout = true }: Props) => {
  let nodes: any[] = [],
    edges: any[] = [];

  const [dataProducts, containers, services, events, queries, commands, channels] = await Promise.all([
    getCollection('data-products'),
    getCollection('containers'),
    getCollection('services'),
    getCollection('events'),
    getCollection('queries'),
    getCollection('commands'),
    // With what's worked out about each channel (e.g. whether it's a dead letter channel), for its card
    getChannels(),
  ]);

  const dataProduct = dataProducts.find((dp) => dp.data.id === id && dp.data.version === version);

  // Nothing found...
  if (!dataProduct) {
    return {
      nodes: [],
      edges: [],
    };
  }

  // Build maps for O(1) lookups
  const messages = [...events, ...commands, ...queries];

  const messageMap = createVersionedMap(messages);
  const containerMap = createVersionedMap(containers);
  const serviceMap = createVersionedMap(services);
  const channelMap = createVersionedMap(channels);

  const inputsRaw = dataProduct?.data.inputs || [];
  const outputsRaw = dataProduct?.data.outputs || [];

  const resourceMap = mergeMaps<
    | CollectionEntry<CollectionMessageTypes>
    | CollectionEntry<'services'>
    | CollectionEntry<'containers'>
    | CollectionEntry<'channels'>
  >(messageMap, serviceMap, containerMap, channelMap);

  // Process inputs - messages, containers, services, channels (etc)
  inputsRaw.forEach((inputConfig) => {
    let inputResource = findInMap(resourceMap, inputConfig.id, inputConfig.version) as
      | CollectionEntry<CollectionMessageTypes>
      | CollectionEntry<'services'>
      | CollectionEntry<'containers'>
      | CollectionEntry<'channels'>;

    const existingNode = nodes.find((n: any) => n.id === generateIdForNode(inputResource));

    if (!existingNode) {
      const nodeDataKey = getNodePropertyFromCollectionType(inputResource?.collection);

      nodes.push({
        id: generateIdForNode(inputResource),
        position: { x: 0, y: 0 },
        sourcePosition: 'right',
        targetPosition: 'left',
        data: { mode, [nodeDataKey]: { ...inputResource?.data } },
        type: (inputResource?.collection as any) === 'containers' ? 'data' : inputResource?.collection,
      });
    }

    // If collection is a message we render the producers of the message
    if (isCollectionAMessage(inputResource?.collection)) {
      // Services and containers (e.g. change data capture) that send the message
      const producersOfMessage = [
        ...getProducersOfMessage(
          services as CollectionEntry<'services'>[],
          inputResource as CollectionEntry<CollectionMessageTypes>
        ),
        ...getProducersOfMessage(
          (containers as CollectionEntry<'containers'>[]).filter(isCurrentVersion),
          inputResource as CollectionEntry<CollectionMessageTypes>
        ),
      ];
      for (const producer of producersOfMessage) {
        const { nodes: producerNodes, edges: producerEdges } = getNodesAndEdgesForProducedMessage({
          message: inputResource as CollectionEntry<CollectionMessageTypes>,
          // We dont render any other services that consume this event for now
          services: [],
          // We dont render channels on this view for now...
          channels: [],
          currentNodes: nodes,
          currentEdges: edges,
          source: producer,
          mode,
        });

        nodes.push(...producerNodes);
        edges.push(...producerEdges);
      }
    }

    // Add edge from resource to data product
    edges.push(
      createEdge({
        id: generatedIdForEdge(inputResource, dataProduct),
        source: generateIdForNode(inputResource),
        target: generateIdForNode(dataProduct),
        label: 'input',
        type: 'animated',
        data: {
          customColor: getColorFromString(inputResource.data.id),
          rootSourceAndTarget: { source: inputResource, target: dataProduct },
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#666',
          width: 20,
          height: 20,
        },
      })
    );
  });

  // The data product itself
  nodes.push({
    id: generateIdForNode(dataProduct),
    position: { x: 0, y: 0 },
    sourcePosition: 'right',
    targetPosition: 'left',
    data: {
      mode,
      dataProduct: { ...dataProduct.data },
      contextMenu: buildContextMenuForResource({
        collection: 'data-products',
        id: dataProduct.data.id,
        version: dataProduct.data.version,
      }),
    },
    type: 'data-products',
  });

  // Process outputs - messages, services, containers, channels that the data product produces
  outputsRaw.forEach((outputConfig) => {
    // Find the output resource (can be message, service, container, or channel)
    const outputResource = findInMap(resourceMap, outputConfig.id, outputConfig.version) as
      | CollectionEntry<CollectionMessageTypes>
      | CollectionEntry<'services'>
      | CollectionEntry<'containers'>
      | CollectionEntry<'channels'>;

    if (!outputResource) return;

    // Add the node if it doesn't exist
    const existingNode = nodes.find((n: any) => n.id === generateIdForNode(outputResource));
    if (!existingNode) {
      const nodeDataKey = getNodePropertyFromCollectionType(outputResource?.collection);

      nodes.push({
        id: generateIdForNode(outputResource),
        position: { x: 0, y: 0 },
        sourcePosition: 'right',
        targetPosition: 'left',
        data: { mode, [nodeDataKey]: { ...outputResource?.data } },
        type: (outputResource?.collection as any) === 'containers' ? 'data' : outputResource?.collection,
      });
    }

    // Add edge from data product to the output resource
    edges.push(
      createEdge({
        id: generatedIdForEdge(dataProduct, outputResource),
        source: generateIdForNode(dataProduct),
        target: generateIdForNode(outputResource),
        label: 'output',
        type: 'animated',
        data: {
          customColor: getColorFromString(outputResource.data.id),
          rootSourceAndTarget: { source: dataProduct, target: outputResource },
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#666',
          width: 20,
          height: 20,
        },
      })
    );
  });

  // Find any duplicated edges, and merge them into one edge
  const uniqueEdgesById = new Map<string, any>();
  edges.forEach((edge: any) => {
    if (!uniqueEdgesById.has(edge.id)) {
      uniqueEdgesById.set(edge.id, edge);
    }
  });
  const uniqueEdges = Array.from(uniqueEdgesById.values());

  const graph = {
    nodes: nodes.map((node: any) => ({ ...node, position: node.position ?? { x: 0, y: 0 } })),
    edges: uniqueEdges,
  };

  return layout ? await layoutNodeGraph(graph) : graph;
};
