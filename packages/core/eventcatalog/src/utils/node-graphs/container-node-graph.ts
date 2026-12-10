import type { CollectionEntry } from 'astro:content';
import {
  createEdge,
  generatedIdForEdge,
  generateIdForNode,
  buildContextMenuForService,
  buildContextMenuForResource,
} from './utils/utils';
import { layoutNodeGraph } from '@utils/node-graphs/layout-node-graph';
import { MarkerType } from '@xyflow/react';
import { createVersionedMap, findInMap, findMatchingNodes, isCurrentVersion } from '@utils/collections/util';
import { getContainers } from '@utils/collections/containers';
import { getChannels } from '@utils/collections/channels';
import { getCollection } from 'astro:content';
import type { CollectionMessageTypes } from '@types';
import { getNodesAndEdgesForConsumedMessage, getNodesAndEdgesForProducedMessage } from './message-node-graph';

interface Props {
  id: string;
  version: string;
  mode?: 'simple' | 'full';
  channelRenderMode?: 'flat' | 'single';
  collection?: CollectionEntry<'containers'>[];
  layout?: boolean;
}

export const getNodesAndEdges = async ({ id, version, mode = 'simple', channelRenderMode = 'flat', layout = true }: Props) => {
  // 1. Fetch data
  const [containers, allServices, agents, rawContainers, events, commands, queries, channels] = await Promise.all([
    getContainers(),
    getCollection('services'),
    getCollection('agents'),
    getCollection('containers'),
    getCollection('events'),
    getCollection('commands'),
    getCollection('queries'),
    getChannels(),
  ]);

  const nodes: any[] = [],
    edges: any[] = [];

  // Optimized: Use find since we're looking for a specific item
  const container = containers.find((container) => container.data.id === id && container.data.version === version);
  // The container as written: getContainers hydrates its sends and receives to messages, and its node is drawn from
  // this entry (as every other graph draws containers), so graphs merging their nodes (e.g. a system's) see one shape
  // and never write one's data into the other's
  const rawContainer = rawContainers.find((c) => c.data.id === id && c.data.version === version);

  // Nothing found...
  if (!container) {
    return {
      nodes: [],
      edges: [],
    };
  }

  const servicesThatWriteToContainer = (container.data.servicesThatWriteToContainer as CollectionEntry<'services'>[]) || [];
  const servicesThatReadFromContainer = (container.data.servicesThatReadFromContainer as CollectionEntry<'services'>[]) || [];
  const dataProductsThatWriteToContainer =
    (container.data.dataProductsThatWriteToContainer as CollectionEntry<'data-products'>[]) || [];
  const dataProductsThatReadFromContainer =
    (container.data.dataProductsThatReadFromContainer as CollectionEntry<'data-products'>[]) || [];

  // Track nodes that are both sent and received
  const bothSentAndReceived = findMatchingNodes(servicesThatWriteToContainer, servicesThatReadFromContainer);
  const dataProductsBothSentAndReceived = findMatchingNodes(dataProductsThatWriteToContainer, dataProductsThatReadFromContainer);

  servicesThatWriteToContainer.forEach((service) => {
    nodes.push({
      id: generateIdForNode(service),
      type: service?.collection,
      sourcePosition: 'right',
      targetPosition: 'left',
      data: {
        mode,
        service: { ...service.data },
        contextMenu: buildContextMenuForService({
          id: service.data.id,
          version: service.data.version,
          specifications: (service.data as any).specifications as { type: string; path: string }[],
          repository: service.data.repository as { url: string },
        }),
      },
      position: { x: 0, y: 0 },
    });

    if (!bothSentAndReceived.includes(service)) {
      edges.push({
        id: generatedIdForEdge(service, container),
        source: generateIdForNode(service),
        target: generateIdForNode(container),
        label: 'writes to',
        data: { service },
        animated: false,
        type: 'default',
        style: {
          strokeWidth: 1,
          stroke: 'var(--ec-edge-stroke, #6b7280)',
        },
      });
    }
  });

  // Data products that write to the container
  dataProductsThatWriteToContainer.forEach((dataProduct) => {
    nodes.push({
      id: generateIdForNode(dataProduct),
      type: 'data-products',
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
      position: { x: 0, y: 0 },
    });

    if (!dataProductsBothSentAndReceived.includes(dataProduct)) {
      edges.push({
        id: generatedIdForEdge(dataProduct, container),
        source: generateIdForNode(dataProduct),
        target: generateIdForNode(container),
        label: 'writes to',
        data: { dataProduct },
        animated: false,
        type: 'default',
        style: {
          strokeWidth: 1,
          stroke: 'var(--ec-edge-stroke, #6b7280)',
        },
      });
    }
  });

  // The container itself
  nodes.push({
    id: generateIdForNode(container),
    sourcePosition: 'right',
    targetPosition: 'left',
    data: {
      mode,
      isFocused: true,
      data: {
        ...(rawContainer ?? container).data,
      },
      contextMenu: buildContextMenuForResource({
        collection: 'containers',
        id: container.data.id,
        version: container.data.version,
      }),
    },
    position: { x: 0, y: 0 },
    type: 'data',
  });

  //   // The messages the service sends
  servicesThatReadFromContainer.forEach((service) => {
    nodes.push({
      id: generateIdForNode(service),
      sourcePosition: 'left',
      targetPosition: 'right',
      data: {
        title: service?.data.id,
        mode,
        service: { ...service.data },
        contextMenu: buildContextMenuForService({
          id: service.data.id,
          version: service.data.version,
          specifications: (service.data as any).specifications as { type: string; path: string }[],
          repository: service.data.repository as { url: string },
        }),
      },
      position: { x: 0, y: 0 },
      type: service?.collection,
    });

    if (!bothSentAndReceived.includes(service)) {
      edges.push(
        createEdge({
          id: generatedIdForEdge(service, container),
          source: generateIdForNode(container),
          target: generateIdForNode(service),
          label: `reads from \n (${container.data.technology})`,
          data: { service },
          type: 'multiline',
          // type: 'animatedData',
          markerStart: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
          markerEnd: undefined,
        })
      );
    }
  });

  // Data products that read from the container
  dataProductsThatReadFromContainer.forEach((dataProduct) => {
    nodes.push({
      id: generateIdForNode(dataProduct),
      sourcePosition: 'left',
      targetPosition: 'right',
      data: {
        title: dataProduct?.data.id,
        mode,
        dataProduct: { ...dataProduct.data },
        contextMenu: buildContextMenuForResource({
          collection: 'data-products',
          id: dataProduct.data.id,
          version: dataProduct.data.version,
        }),
      },
      position: { x: 0, y: 0 },
      type: 'data-products',
    });

    if (!dataProductsBothSentAndReceived.includes(dataProduct)) {
      edges.push(
        createEdge({
          id: generatedIdForEdge(dataProduct, container),
          source: generateIdForNode(container),
          target: generateIdForNode(dataProduct),
          label: `reads from \n (${container.data.technology})`,
          data: { dataProduct },
          type: 'multiline',
          markerStart: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
          markerEnd: undefined,
        })
      );
    }
  });

  // Handle services that are both sent and received
  bothSentAndReceived.forEach((_service) => {
    if (container) {
      edges.push(
        createEdge({
          id: generatedIdForEdge(_service, container) + '-both',
          source: generateIdForNode(_service),
          target: generateIdForNode(container),
          label: `read and writes to \n (${container.data.technology})`,
          type: 'multiline',
          markerStart: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
        })
      );
    }
  });

  // Handle data products that both read and write
  dataProductsBothSentAndReceived.forEach((_dataProduct) => {
    if (container) {
      edges.push(
        createEdge({
          id: generatedIdForEdge(_dataProduct, container) + '-both',
          source: generateIdForNode(_dataProduct),
          target: generateIdForNode(container),
          label: `read and writes to \n (${container.data.technology})`,
          type: 'multiline',
          markerStart: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 20,
            height: 20,
          },
        })
      );
    }
  });

  // The messages the container sends and receives itself (e.g. change data capture, a storage notification or a
  // sink connector), through the channels it names, with what else produces and consumes them: as a service's are
  const messageMap = createVersionedMap([...events, ...commands, ...queries]);
  const channelMap = createVersionedMap(channels);
  const services = allServices.filter(isCurrentVersion);
  const otherContainers = rawContainers.filter(isCurrentVersion);
  const messageGraphProps = { services, agents, containers: otherContainers, channels, channelMap, mode };
  // The messages are drawn against the raw container, which has the pointers (with their channels)
  const target = rawContainer ?? container;

  for (const pointer of rawContainer?.data.receives || []) {
    const message = findInMap(messageMap, pointer.id, pointer.version) as CollectionEntry<CollectionMessageTypes> | undefined;
    if (!message) continue;
    const graph = getNodesAndEdgesForConsumedMessage({
      ...messageGraphProps,
      message,
      targetChannels: pointer.from,
      currentNodes: nodes,
      target,
    });
    nodes.push(...graph.nodes);
    edges.push(...graph.edges);
  }

  for (const pointer of rawContainer?.data.sends || []) {
    const message = findInMap(messageMap, pointer.id, pointer.version) as CollectionEntry<CollectionMessageTypes> | undefined;
    if (!message) continue;
    const graph = getNodesAndEdgesForProducedMessage({
      ...messageGraphProps,
      message,
      sourceChannels: pointer.to,
      currentNodes: nodes,
      currentEdges: edges,
      source: target,
    });
    nodes.push(...graph.nodes);
    edges.push(...graph.edges);
  }

  // Resources that both read and write are added twice (as a writer and as a reader), keep the first
  const uniqueNodes = nodes.filter((node: any, index: number) => nodes.findIndex((n: any) => n.id === node.id) === index);
  const uniqueEdges = edges.filter((edge: any, index: number) => edges.findIndex((e: any) => e.id === edge.id) === index);
  const graph = { nodes: uniqueNodes, edges: uniqueEdges };

  return layout ? await layoutNodeGraph(graph) : graph;
};
