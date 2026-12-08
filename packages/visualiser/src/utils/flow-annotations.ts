import type { Node } from "@xyflow/react";

/**
 * A note an author pins to some of a flow's steps (`annotations` in the flow's
 * frontmatter). Each step it covers carries it in `data.annotations`, and the
 * diagram draws one titled box around all of them.
 */
export type FlowAnnotation = {
  /** Unique in the graph (a sub-flow inlined twice gets two) */
  id: string;
  title: string;
  description?: string;
  /** One of FLOW_ANNOTATION_COLORS (the default when not set, or not one of them) */
  color?: string;
};

/** The colours an annotation's box can be, by the name authors pick them with (`color` in the frontmatter) */
export const FLOW_ANNOTATION_COLORS = {
  gray: "#8f8f8f",
  blue: "#0070f3",
  purple: "#7928ca",
  pink: "#ff0080",
  red: "#e5484d",
  orange: "#f76b15",
  amber: "#f5a623",
  green: "#30a46c",
  teal: "#12a594",
} as const;
export type FlowAnnotationColor = keyof typeof FLOW_ANNOTATION_COLORS;
/** Amber, as notes are elsewhere in the visualiser */
export const DEFAULT_FLOW_ANNOTATION_COLOR: FlowAnnotationColor = "amber";

/** The colour to draw an annotation in */
export const getFlowAnnotationColor = (color?: string): string =>
  FLOW_ANNOTATION_COLORS[color as FlowAnnotationColor] ??
  FLOW_ANNOTATION_COLORS[DEFAULT_FLOW_ANNOTATION_COLOR];

export type FlowAnnotationGroup = FlowAnnotation & {
  /**
   * The annotation it's (part of). When the flow's steps are grouped (e.g. by
   * domain), an annotation is drawn in each group it has steps in, as a part
   * of it with its own id.
   */
  annotationId: string;
  /** The nodes the annotation covers, in the order they're in the graph */
  nodeIds: string[];
  /** How many levels of annotations are inside this one (its steps include all of theirs): its box is drawn that much further out */
  level: number;
};

const annotationsOf = (node: Node): FlowAnnotation[] => {
  const annotations = (node.data as { annotations?: unknown })?.annotations;
  return Array.isArray(annotations) ? annotations : [];
};

/**
 * Each annotation in the graph, with the nodes it covers. Nodes in different
 * groups (e.g. swimlanes) are different parts of it, each with its own box.
 */
export function getFlowAnnotationGroups(nodes: Node[]): FlowAnnotationGroup[] {
  const groups = new Map<string, FlowAnnotationGroup>();
  for (const node of nodes) {
    for (const annotation of annotationsOf(node)) {
      const id = node.parentId
        ? `${annotation.id}@${node.parentId}`
        : annotation.id;
      const group = groups.get(id);
      if (group) group.nodeIds.push(node.id);
      else
        groups.set(id, {
          ...annotation,
          id,
          annotationId: annotation.id,
          nodeIds: [node.id],
          level: 0,
        });
    }
  }
  const all = [...groups.values()];
  const parents = nestAnnotationGroups(all);
  // A group is a level above the deepest group inside it
  const children = new Map<string, FlowAnnotationGroup[]>();
  for (const group of all) {
    const parent = parents.get(group.id);
    if (parent)
      children.set(parent.id, [...(children.get(parent.id) ?? []), group]);
  }
  const levelOf = (group: FlowAnnotationGroup): number =>
    Math.max(
      0,
      ...(children.get(group.id) ?? []).map((child) => levelOf(child) + 1),
    );
  for (const group of all) group.level = levelOf(group);
  return all;
}

/**
 * Which annotation each annotation is inside (the smallest one covering all of
 * its steps), by id. Annotations on the same steps nest in the order they're
 * written.
 */
export function nestAnnotationGroups<
  G extends { id: string; nodeIds: string[] },
>(groups: G[]): Map<string, G> {
  const sets = new Map(
    groups.map((group) => [group.id, new Set(group.nodeIds)]),
  );
  const parents = new Map<string, G>();
  groups.forEach((group, index) => {
    // The smallest group covering it. Of groups on the same steps, the one written just before it, so three
    // annotations on the same steps nest one inside the next rather than two inside the first.
    let parent: G | undefined;
    let parentIndex = -1;
    groups.forEach((other, otherIndex) => {
      if (other === group) return;
      const otherSet = sets.get(other.id)!;
      if (!group.nodeIds.every((id) => otherSet.has(id))) return;
      const same = other.nodeIds.length === group.nodeIds.length;
      if (same && otherIndex > index) return;
      const closer =
        !parent ||
        other.nodeIds.length < parent.nodeIds.length ||
        (other.nodeIds.length === parent.nodeIds.length &&
          otherIndex > parentIndex);
      if (closer) {
        parent = other;
        parentIndex = otherIndex;
      }
    });
    if (parent) parents.set(group.id, parent);
  });
  return parents;
}

const LAYOUT_GROUP_PREFIX = "__flow-annotation__";
// Room around an annotation's steps for its box and title (see FlowAnnotations)
const LAYOUT_GROUP_PADDING = "[top=48,left=36,bottom=36,right=36]";

/**
 * Before a layout: a group node for each annotation with its steps inside it,
 * so the layout keeps an annotation's steps together and apart from the rest
 * (and boxes drawn around them don't cover other steps or each other).
 * Annotations that only share some of their steps with another can't both be
 * groups: the first one written is. Only for steps that aren't in a group
 * already (e.g. a swimlane).
 */
export function addAnnotationLayoutGroups(nodes: Node[]): Node[] {
  // Only steps: not the groups they're in (a swimlane, an expanded sub-flow)
  const groupIds = new Set(nodes.map((node) => node.parentId));
  const groups = getFlowAnnotationGroups(
    nodes.filter((node) => !groupIds.has(node.id)),
  );
  if (groups.length === 0) return nodes;
  const parents = nestAnnotationGroups(groups);
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  // Biggest first, so a group is placed before those inside it
  const placed: FlowAnnotationGroup[] = [];
  const placedSets = new Map<string, Set<string>>();
  for (const group of [...groups].sort(
    (a, b) => b.nodeIds.length - a.nodeIds.length,
  )) {
    const parent = parents.get(group.id);
    const clashes = placed.some((other) => {
      if (other === parent) return false;
      const otherSet = placedSets.get(other.id)!;
      const shared = group.nodeIds.filter((id) => otherSet.has(id)).length;
      // Inside it (or around it) is fine; sharing only some steps isn't
      return (
        shared > 0 &&
        shared < group.nodeIds.length &&
        shared < other.nodeIds.length
      );
    });
    if (clashes || (parent && !placedSets.has(parent.id))) continue;
    placed.push(group);
    placedSets.set(group.id, new Set(group.nodeIds));
  }

  // Each step goes in the smallest group it's in
  const groupOf = new Map<string, string>();
  for (const group of placed)
    for (const id of group.nodeIds) groupOf.set(id, group.id);

  const groupNodes: Node[] = placed.map((group) => {
    const parent = parents.get(group.id);
    // Inside the annotation around it, or the group its steps are in (e.g. a swimlane)
    const parentId = parent
      ? `${LAYOUT_GROUP_PREFIX}${parent.id}`
      : nodesById.get(group.nodeIds[0])?.parentId;
    return {
      id: `${LAYOUT_GROUP_PREFIX}${group.id}`,
      position: { x: 0, y: 0 },
      data: { layoutOptions: { "elk.padding": LAYOUT_GROUP_PADDING } },
      ...(parentId ? { parentId } : {}),
    };
  });
  // After the groups they're in (parents come first), before their steps
  const result: Node[] = [];
  const added = new Set<string>();
  const addGroupsIn = (parentId?: string) =>
    groupNodes
      .filter((node) => node.parentId === parentId && !added.has(node.id))
      .forEach((node) => {
        added.add(node.id);
        result.push(node);
        addGroupsIn(node.id);
      });
  addGroupsIn(undefined);
  for (const node of nodes) {
    const group = groupOf.get(node.id);
    result.push(
      group ? { ...node, parentId: `${LAYOUT_GROUP_PREFIX}${group}` } : node,
    );
    addGroupsIn(node.id);
  }
  return result;
}

/** After the layout: the steps where they were laid out, without the groups */
export function removeAnnotationLayoutGroups(nodes: Node[]): Node[] {
  const groups = new Map(
    nodes
      .filter((node) => node.id.startsWith(LAYOUT_GROUP_PREFIX))
      .map((node) => [node.id, node]),
  );
  if (groups.size === 0) return nodes;
  // Where a layout group is in the group around it that stays (e.g. a swimlane), and which that is
  const placeOf = (
    id?: string,
  ): { x: number; y: number; parentId?: string } => {
    const group = id ? groups.get(id) : undefined;
    if (!group) return { x: 0, y: 0, parentId: id };
    const parent = placeOf(group.parentId);
    return {
      x: parent.x + group.position.x,
      y: parent.y + group.position.y,
      parentId: parent.parentId,
    };
  };
  return nodes
    .filter((node) => !groups.has(node.id))
    .map((node) => {
      if (!node.parentId || !groups.has(node.parentId)) return node;
      const place = placeOf(node.parentId);
      const { parentId: _parentId, ...rest } = node;
      return {
        ...rest,
        ...(place.parentId ? { parentId: place.parentId } : {}),
        position: {
          x: node.position.x + place.x,
          y: node.position.y + place.y,
        },
      };
    });
}

export type Bounds = { x: number; y: number; width: number; height: number };

type BoundsNode = {
  hidden?: boolean;
  width?: number;
  height?: number;
  measured: { width?: number; height?: number };
  internals: { positionAbsolute: { x: number; y: number } };
};

/**
 * The box around the shown nodes of a group (null when none of them are
 * shown), from React Flow's internal nodes, whose absolute position is their
 * top left corner.
 */
export function getAnnotationBounds(
  nodeIds: string[],
  nodeLookup: { get(id: string): BoundsNode | undefined },
  padding: number,
): Bounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const id of nodeIds) {
    const node = nodeLookup.get(id);
    if (!node || node.hidden) continue;
    const width = node.measured.width ?? node.width ?? 0;
    const height = node.measured.height ?? node.height ?? 0;
    const { x, y } = node.internals.positionAbsolute;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + width);
    maxY = Math.max(maxY, y + height);
  }
  if (minX === Infinity) return null;
  return {
    x: minX - padding,
    y: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
}
