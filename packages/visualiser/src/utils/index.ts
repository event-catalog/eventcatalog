/**
 * Utility functions for EventCatalog Visualizer
 * These are framework-agnostic utilities for working with node graphs
 */

// Mermaid export
export { convertToMermaid, type MermaidExportOptions } from "./export-mermaid";

// Node graph export
export { exportNodeGraphForStudio } from "./export-node-graph";

// Dagre and node generation utilities
export * from "./utils/utils";

// Layout utilities (DSL graph → ReactFlow nodes/edges)
export { layoutGraph, buildNodeData } from "./layout";

// Grouping a flow's steps (by domain, system or team)
export {
  isFlowGroupBy,
  type FlowGroupBy,
  type FlowGroupStyle,
} from "./swimlanes";
// Notes pinned to a flow's steps (`annotations` in its frontmatter)
export {
  getFlowAnnotationGroups,
  FLOW_ANNOTATION_COLORS,
  type FlowAnnotation,
  type FlowAnnotationColor,
  type FlowAnnotationGroup,
} from "./flow-annotations";
export { DIAGRAM_FIT_VIEW_OPTIONS } from "./fit-view";
// Memoizing custom nodes (ignoring their position, which React Flow passes on every frame they move)
export { memoNode } from "./node-memo";
// Pausing message animations while the canvas moves
export { pauseEdgeAnimations } from "./edge-animations";
