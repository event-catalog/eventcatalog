import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
  memo,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import {
  ReactFlow,
  ConnectionLineType,
  Controls,
  Panel,
  ReactFlowProvider,
  useNodesState,
  useEdgesState,
  type Edge,
  type Node,
  type NodeChange,
  useReactFlow,
  useStoreApi,
  useNodesInitialized,
  getNodesBounds,
  getViewportForBounds,
  type NodeTypes,
  MarkerType,
} from "@xyflow/react";
// Styles are provided via styles.css / styles-core.css entry points.
// Do NOT import CSS here — it breaks SSR (Node cannot load .css files).
import {
  ExternalLink,
  HistoryIcon,
  CheckIcon,
  ClipboardIcon,
  MoreVertical,
  Waypoints,
} from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { toPng } from "html-to-image";
// Nodes and edges
import { Note as NoteNode } from "../nodes/note";
import {
  diagramNodeComponents,
  RESOURCE_NODE_TYPES,
} from "../nodes/diagram-nodes";
// Edges
import AnimatedMessageEdge from "../edges/AnimatedMessageEdge";
import MultilineEdgeLabel from "../edges/MultilineEdgeLabel";
import FlowEdge from "../edges/FlowEdge";
import {
  LabelledDefaultEdge,
  LabelledSmoothStepEdge,
  LabelledStepEdge,
} from "../edges/LabelledEdge";
import VisualiserSearch, { type VisualiserSearchRef } from "./VisualiserSearch";
import StepWalkthrough from "./StepWalkthrough";
import WalkthroughBadges from "./WalkthroughBadges";
import FlowAnnotations from "./FlowAnnotations";
import { getFlowAnnotationGroups } from "../utils/flow-annotations";
import CanvasToolbar from "./CanvasToolbar";
import SwimlanePicker from "./SwimlanePicker";
import DiagramBackground from "./DiagramBackground";
import DiagramMiniMap from "./DiagramMiniMap";
import { getStoredShowMinimap, storeShowMinimap } from "../utils/minimap";
import { getLegend, LegendPanel, type LegendEntry } from "./Legend";
import { DIAGRAM_FIT_VIEW_OPTIONS } from "../utils/fit-view";
import MermaidView from "./MermaidView";
import ExportModal from "./ExportModal";
import { setLevelInUrl, useNodeVisibility } from "../hooks/use-node-visibility";
import type { GraphTransition } from "../utils/animate-layout";
import {
  getNodeSize,
  layoutWithElk,
  type CopiedEdgeRoute,
  type EdgeRoute,
} from "../utils/elk-layout";
import {
  FLOW_GROUP_BYS,
  getGrouping,
  groupIntoBoxes,
  countGroups,
  hasSwimlanes,
  isFlowGroupBy,
  isFlowGroupStyle,
  isSwimlaneNode,
  layoutSwimlanes,
  removeSwimlanes,
  type FlowGroupBy,
  type FlowGroupStyle,
} from "../utils/swimlanes";
import {
  ANIMATE_MESSAGES_STORAGE_KEY,
  applyMessageAnimation,
  shouldAnimateMessages,
} from "../utils/message-animation";
import {
  hideMessageNodes,
  isLevel3Detail,
  isMessageNode,
} from "../utils/hide-messages";
import VisualizerDropdownContent from "./VisualizerDropdownContent";
import {
  DIAGRAM_MENU,
  DIAGRAM_MENU_BUTTON,
  DIAGRAM_MENU_BUTTON_COMPACT,
  DIAGRAM_MENU_BUTTON_ICON,
  DIAGRAM_MENU_BUTTON_ICON_COMPACT,
  DIAGRAM_MENU_TITLE,
} from "./diagram-menu";
import NodeContextMenu from "./NodeContextMenu";
import { memoNode } from "../utils/node-memo";
import { pauseEdgeAnimations } from "../utils/edge-animations";
import { convertToMermaid } from "../utils/export-mermaid";
import {
  addExportBranding,
  EXPORT_PADDING,
  getExportImageDimensions,
  injectExportStyles,
} from "../utils/export-image";
import { copyToClipboard } from "../utils/clipboard";
import { layoutGraph } from "../utils/layout";
import { packNodesAroundBounds } from "../utils/local-packing";
import {
  buildMessageGroupExpansionNodes,
  getExpandedMessageGroupNode,
} from "../utils/message-group-expansion";
import { AllNotesModal, getNotesFromNode } from "./NotesToolbarButton";
import { buildUrl, navigateTo, setBuildUrlFn } from "../utils/url-builder";
import NodeInfoCard, { type NodeInfoCardProps } from "./NodeInfoCard";
import { getNodeDocUrl, getNodeInfo } from "../utils/node-labels";
import { getNodeNeighbours } from "../utils/node-neighbours";
import { PortalContainerProvider } from "../context/PortalContainerContext";
import type { DslGraph } from "../types";

// Minimum pixel change to detect layout modifications (avoids floating point comparison issues)
const POSITION_CHANGE_THRESHOLD = 1;

// Static props for ReactFlow - defined outside component to avoid new references on every render
const NODE_ORIGIN: [number, number] = [0.1, 0.1];

// Nodes levels 2 and 3 are about: services, data stores, messages and channels
const LEVEL_NODE_TYPES = [
  "services",
  "service",
  "agents",
  "agent",
  "externalSystem",
  "data",
  "data-products",
  "events",
  "event",
  "commands",
  "command",
  "queries",
  "query",
  "messageGroup",
  "messageGroupExpanded",
  "channels",
  "channel",
];

// Nodes a level 1 (context) graph has, besides notes
const CONTEXT_NODE_TYPES = [
  "domains",
  "domain",
  "domain-group",
  "context-domain",
  "systems",
  "system",
  "external-system",
  "externalSystem",
  "context-actor",
  "actor",
  "actors",
  "note",
  "notes",
];
const INITIAL_FIT_VIEW_OPTIONS = {
  ...DIAGRAM_FIT_VIEW_OPTIONS,
  duration: 0,
} as const;
const HIDE_ATTRIBUTION = { hideAttribution: true };

/** Shows the diagram as Mermaid, in the URL (`?render=mermaid`), as `?level=` keeps its level */
const RENDER_PARAM = "render";
const isMermaidInUrl = () =>
  new URLSearchParams(window.location.search).get(RENDER_PARAM) === "mermaid";
/** A link (relative or absolute) that opens in the Mermaid view */
const withMermaidInUrl = (link: string) => {
  const url = new URL(link, window.location.href);
  url.searchParams.set(RENDER_PARAM, "mermaid");
  return /^[a-z]+:/i.test(link)
    ? url.href
    : `${url.pathname}${url.search}${url.hash}`;
};
const setMermaidInUrl = (isMermaid: boolean) => {
  const url = new URL(window.location.href);
  if (isMermaid) url.searchParams.set(RENDER_PARAM, "mermaid");
  else url.searchParams.delete(RENDER_PARAM);
  window.history.replaceState(window.history.state, "", url);
};
// Exported images are drawn at twice their size, as Studio's are, so they stay sharp
const EXPORT_PIXEL_RATIO = 2;
// Nothing to show yet (e.g. a graph still being laid out): the same arrays every render, or the graph is set again
const NO_NODES: Node[] = [];
const NO_EDGES: Edge[] = [];

const LAYOUT_CHANGE_PANEL_STYLE_WITH_WALKTHROUGH = {
  marginBottom: "20px",
  marginLeft: "420px",
} as const;
const LAYOUT_CHANGE_PANEL_STYLE_DEFAULT = { marginLeft: "60px" } as const;

// Expanded wrapper containers are structural only — they host grouped/inlined
// child nodes and never represent a business step themselves. Centralised so
// the walkthrough, click handler, and collapse handler agree on the set.
const EXPANDED_WRAPPER_TYPES = new Set([
  "flowExpanded",
  "messageGroupExpanded",
]);
const isExpandedWrapper = (type: string | undefined) =>
  type != null && EXPANDED_WRAPPER_TYPES.has(type);
// System and domain cards, which open their diagram themselves (nodes/System.tsx, nodes/DomainCard.tsx)
const OPENS_ITS_OWN_DIAGRAM = new Set(["system", "systems", "context-domain"]);
const opensItsOwnDiagram = (type: string | undefined) =>
  type != null && OPENS_ITS_OWN_DIAGRAM.has(type);
// Domains and systems drawn as boxes around what's in them
const CONTAINER_TYPES = new Set(["domain-group", "system-group"]);
const isContainerNode = (type: string | undefined) =>
  type != null && CONTAINER_TYPES.has(type);
const isOnContainerHeader = (event: React.MouseEvent) =>
  !!(event.target as Element | null)?.closest?.("[data-ec-container-header]");
// Written on the diagram, not something with a card
const NO_CARD_TYPES = new Set(["note", "text"]);
/** Whether a link is to the page this is (the resource whose page it is has nothing to open) */
const isThisPage = (url: string) => {
  const path = (value: string) => value.replace(/\/+$/, "");
  return (
    path(new URL(url, window.location.href).pathname) ===
    path(window.location.pathname)
  );
};
type CardState = Omit<
  NodeInfoCardProps,
  "onOpenDiagram" | "onOpenNode" | "containerRef" | "onClose"
>;

// The step the flow walkthrough is on is ringed and glowing (see styles)
const WALKTHROUGH_CURRENT_CLASS = "ec-walkthrough-current";
const withWalkthroughCurrent = (node: Node, current: boolean) => {
  const classes = (node.className ?? "")
    .split(" ")
    .filter((name) => name && name !== WALKTHROUGH_CURRENT_CLASS);
  if (current) classes.push(WALKTHROUGH_CURRENT_CLASS);
  return classes.length > 0 ? classes.join(" ") : undefined;
};

const isOpaque = (style?: { opacity?: unknown }) =>
  style?.opacity === undefined || style.opacity === 1;

/** A node as it's shown with nothing picked out: the node itself when it already is (so it doesn't re-render) */
const unpickedNode = (node: Node): Node => {
  const className = withWalkthroughCurrent(node, false);
  if (!node.selected && className === node.className && isOpaque(node.style))
    return node;
  return {
    ...node,
    style: { ...node.style, opacity: 1 },
    className,
    selected: false,
  };
};

/**
 * An edge as it's shown with nothing picked out, animated as Simulate messages is set (only message edges
 * animate: see applyMessageAnimation). The edge itself when it already is.
 */
const unpickedEdge = (edge: Edge, animateMessages: boolean): Edge => {
  const animated = edge.data?.canAnimate === false ? false : animateMessages;
  if (
    isOpaque(edge.style) &&
    isOpaque(edge.labelStyle) &&
    isOpaque(edge.data as { opacity?: unknown } | undefined) &&
    !!edge.animated === animated &&
    !!edge.data?.animated === animated
  )
    return edge;
  return {
    ...edge,
    style: { ...edge.style, opacity: 1 },
    labelStyle: { ...edge.labelStyle, opacity: 1 },
    data: { ...edge.data, opacity: 1, animated },
    animated,
  };
};

/** Items mapped, or the same array when none changed */
const mapChanged = <T,>(items: T[], map: (item: T) => T): T[] => {
  let changed = false;
  const next = items.map((item) => {
    const mapped = map(item);
    if (mapped !== item) changed = true;
    return mapped;
  });
  return changed ? next : items;
};

// Room the flow walkthrough's card takes along the bottom of the canvas,
// kept clear when showing a step. Follows the card's height in
// StepWalkthrough.tsx (about 100px, plus its margin): change them together.
const WALKTHROUGH_CARD_SPACE = 170;

// How a flow is grouped is kept in the URL, so links open grouped the same way
const GROUP_URL_PARAM = "group";
const GROUP_STYLE_URL_PARAM = "groupStyle";
// Grouped by nothing on a page that starts grouped: said in the URL, so a
// reload or a shared link doesn't group it the page's way again
const NO_GROUP_URL_VALUE = "none";
const setGroupInUrl = (
  groupBy: FlowGroupBy | null,
  style: FlowGroupStyle,
  { startsGrouped = false }: { startsGrouped?: boolean } = {},
) => {
  try {
    const url = new URL(window.location.href);
    if (groupBy) {
      url.searchParams.set(GROUP_URL_PARAM, groupBy);
      url.searchParams.set(GROUP_STYLE_URL_PARAM, style);
    } else {
      if (startsGrouped)
        url.searchParams.set(GROUP_URL_PARAM, NO_GROUP_URL_VALUE);
      else url.searchParams.delete(GROUP_URL_PARAM);
      url.searchParams.delete(GROUP_STYLE_URL_PARAM);
    }
    window.history.replaceState(window.history.state, "", url);
  } catch {
    // The choice just isn't shareable
  }
};
const readGroupFromUrl = () => {
  try {
    const params = new URL(window.location.href).searchParams;
    return {
      groupBy: params.get(GROUP_URL_PARAM),
      style: params.get(GROUP_STYLE_URL_PARAM),
    };
  } catch {
    return { groupBy: null, style: null };
  }
};

// Room for the search box above the grouping picker, when it's shown
const SWIMLANE_PICKER_PANEL_STYLE_UNDER_SEARCH = { marginTop: 64 } as const;
// Over the other panels (React Flow's are at 5), so the search's results open over the Group by picker under it
const HEADER_PANEL_STYLE = { zIndex: 6 } as const;

/**
 * What a diagram shows, to start a Studio canvas from: its full graph (level 3, whatever level is shown, as Studio
 * shows the other levels itself), its nodes where they are (as on screen when level 3 is shown), and the
 * connections between them
 */
export type VisualiserSnapshot = {
  title?: string;
  /** The level of detail shown (1 to 3), for Studio to open at. Studio gets the full graph (level 3) whatever it is. */
  level: 1 | 2 | 3;
  nodes: {
    id: string;
    type?: string;
    data: Record<string, unknown>;
    /** The container it's shown in */
    parentId?: string;
    /** Its centre on the diagram (not relative to its container) */
    center: { x: number; y: number };
    /** Its size as shown */
    width: number;
    height: number;
  }[];
  edges: {
    source: string;
    target: string;
    label?: string;
    /** What it's about (e.g. from a service's sends or receives entry), shown when its label is hovered */
    description?: string;
    /**
     * How it's drawn: the points it goes through on the diagram, where its label is, and how tall its nodes were
     * (from the layout)
     */
    route?: CopiedEdgeRoute;
  }[];
  /**
   * Levels 1 and 2 as the diagram shows them (laid out, positions relative to their parents), for Studio to show
   * them the same. Level 1 only when the diagram has an overview.
   */
  levels: { 1?: LevelGraph; 2?: LevelGraph };
  /** Levels 1 and 2 the diagram doesn't have, and why (as it says on them) */
  unavailableLevels: { 1?: string; 2?: string };
};

type LevelGraph = { nodes: Node[]; edges: Edge[] };

/** Opening a diagram in Studio: its title, and what it shows (taken when asked for, e.g. once the canvas is named) */
export type OpenInStudioRequest = {
  title?: string;
  getSnapshot: () => Promise<VisualiserSnapshot>;
};

/** The graphs a diagram shows at each level (the detail graph is level 3), for Studio */
type StudioGraphs = {
  detail: LevelGraph;
  overview?: LevelGraph;
  hiddenMessages?: LevelGraph;
};

interface Props {
  nodes: any;
  edges: any;
  title?: string;
  subtitle?: string;
  includeBackground?: boolean;
  includeControls?: boolean;
  linkTo?: "docs" | "visualiser";
  includeKey?: boolean;
  /** @deprecated Does nothing: nodes open their diagram when `getNodeDiagramUrl` gives one */
  linksToVisualiser?: boolean;
  links?: { label: string; url: string }[];
  mode?: "full" | "simple";
  showFlowWalkthrough?: boolean;
  /**
   * Start with the minimap as the person last left it on another diagram, and remember their choice. Defaults to
   * true. Turn it off for diagrams embedded in a page (e.g. docs), whose minimap starts hidden and is shown only
   * while they're there.
   */
  rememberMinimap?: boolean;
  showSearch?: boolean;
  /** Show the settings menu (top left). Defaults to true. */
  showMenu?: boolean;
  /** Use a narrower search box, for small spaces. */
  compactSearch?: boolean;
  /** Hide the React Flow attribution (bottom right). */
  hideAttribution?: boolean;
  zoomOnScroll?: boolean;
  designId?: string;
  isChatEnabled?: boolean;
  maxTextSize?: number;
  isDevMode?: boolean;
  resourceKey?: string;
  /** Controls whether message flow animation is enabled. When set, overrides URL params and localStorage. */
  animated?: boolean;
  /**
   * When true, message-flow animation is unsupported for this graph: it is forced
   * off (ignoring the `animated` prop, URL params and localStorage) and the
   * "Simulate Messages" toggle is hidden. Used by graphs that aren't message
   * flows, e.g. the System Diagram.
   */
  disableMessageAnimation?: boolean;
  /** Description of the overview graph shown as level 1 (see `overviewGraph`) */
  overviewLabel?: string;
  /** True while the overview graph is shown */
  isOverview?: boolean;
  /**
   * Switches between the overview graph and this graph, passing this graph's
   * current state for the next one to animate from
   */
  onShowOverview?: (show: boolean, from: GraphTransition) => void;
  /** The graph switched away from to show this one, to animate from */
  transitionFrom?: GraphTransition;
  /** This graph laid out with its messages and channels hidden, if precomputed */
  hiddenMessagesGraph?: { nodes: Node[]; edges: Edge[] };
  /** Legend entries hidden to start with (kept when switching graphs) */
  initialHiddenLegendKeys?: string[];
  /** Group a flow's steps to start with (the `group` URL parameter wins) */
  swimlanes?: FlowGroupBy;
  onHiddenLegendKeysChange?: (keys: string[]) => void;
  /** The level of detail to open at (2 or 3), rather than the URL's or the saved one */
  initialLevel?: 2 | 3;
  /** Show the Mermaid view to start with (kept when switching graphs, e.g. to level 1) */
  initialMermaidView?: boolean;
  onMermaidViewChange?: (isMermaidView: boolean) => void;
  /** The kind of diagram, so the level is remembered for each kind */
  preferenceScope?: string;
  /** When set, the graph will zoom to this node id. */
  focusNodeId?: string;
  /** Optional token to force repeated focus for the same node id. */
  focusRequestId?: number;
  /** Optional token to trigger fit-to-screen behavior. */
  fitRequestId?: number;

  // Callback API for framework integration
  /** Called when a node is clicked */
  onNodeClick?: (node: Node) => void;
  /** Called to build URLs for navigation (used in links dropdown) */
  onBuildUrl?: (path: string) => string;
  /** Called when navigation should occur */
  onNavigate?: (url: string) => void;
  /**
   * The diagram a node opens when clicked (built with the base path), or undefined when it has none: clicking it
   * then does nothing. Containers (domains, systems) open theirs from their header
   */
  getNodeDiagramUrl?: (node: Node) => string | undefined;
  /** Called to save layout positions (dev mode only) */
  onSaveLayout?: (
    resourceKey: string,
    positions: Record<string, { x: number; y: number }>,
  ) => Promise<boolean>;
  /** Called to reset layout positions (dev mode only) */
  onResetLayout?: (resourceKey: string) => Promise<boolean>;
  /** Starts a Studio canvas from what the diagram shows (the menu has "Open in Studio" when set) */
  onOpenInStudio?: (request: OpenInStudioRequest) => void;
  /** The graphs shown at each level, for Studio */
  studioGraphs?: StudioGraphs;
}

// The diagram's nodes and connections as Studio gets them, placed by `place` (where each is, and its size)
const toSnapshot = (
  nodes: Node[],
  edges: Edge[],
  place: (node: Node) => {
    position: { x: number; y: number };
    width: number;
    height: number;
  },
): Pick<VisualiserSnapshot, "nodes" | "edges"> => {
  const shown = nodes.filter((node) => !node.hidden);
  const ids = new Set(shown.map((node) => node.id));
  return {
    nodes: shown.map((node) => {
      const { position, width, height } = place(node);
      return {
        id: node.id,
        type: node.type,
        data: node.data,
        ...(node.parentId && { parentId: node.parentId }),
        center: { x: position.x + width / 2, y: position.y + height / 2 },
        width,
        height,
      };
    }),
    edges: edges
      .filter(
        (edge) => !edge.hidden && ids.has(edge.source) && ids.has(edge.target),
      )
      .map((edge) => {
        const { route, description } = (edge.data ?? {}) as {
          route?: EdgeRoute;
          description?: unknown;
        };
        return {
          source: edge.source,
          target: edge.target,
          ...(typeof edge.label === "string" && { label: edge.label }),
          ...(typeof description === "string" &&
            description && { description }),
          ...(route && {
            route: {
              points: route.points,
              label: route.label,
              sourceHeight: route.source?.height,
              targetHeight: route.target?.height,
            },
          }),
        };
      }),
  };
};

// A node's size as laid out (nodes not rendered yet haven't been measured)
const laidOutSize = (node: Node) => ({
  width:
    node.measured?.width ??
    node.width ??
    (typeof node.style?.width === "number" ? node.style.width : 0),
  height:
    node.measured?.height ??
    node.height ??
    (typeof node.style?.height === "number" ? node.style.height : 0),
});

// --- Shared edge style for group expand edges ---
const GROUP_EDGE_STYLE = {
  strokeWidth: 1,
  stroke: "var(--ec-edge-stroke, #6b7280)",
};
const GROUP_EDGE_MARKER = {
  type: MarkerType.ArrowClosed,
  width: 20,
  height: 20,
};

/** Label for the edge connecting the service to a message, based on direction and collection type. */
const getChildEdgeLabel = (
  direction: "sends" | "receives",
  collection: string,
) => {
  if (direction === "sends") {
    if (collection === "commands") return "invokes";
    if (collection === "queries") return "requests";
    return "publishes \nevent";
  }
  if (collection === "commands" || collection === "queries") return "accepts";
  return "subscribed by";
};

/**
 * Check if a message can reach the service through downstream edges (i.e. via channels).
 * Uses BFS over the pre-computed edge graph. If reachable, no direct child→service edge is needed.
 */
const canReachService = (
  msgId: string,
  serviceNodeId: string,
  expandedEdges: any[],
): boolean => {
  // Build adjacency list once for efficient traversal
  const adj = new Map<string, string[]>();
  for (const e of expandedEdges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push(e.target);
  }
  const visited = new Set<string>([msgId]);
  const queue = [msgId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const next of adj.get(current) || []) {
      if (next === serviceNodeId) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
};

/**
 * Build edges connecting the service to child message nodes inside an expanded group.
 * - For sends: always creates service → child edge.
 * - For receives: only creates child → service edge when no channel path exists.
 */
const buildChildEdges = (
  groupData: any,
  groupNodeId: string,
  serviceNodeId: string,
  msgIdToChildId: Map<string, string>,
): Edge[] => {
  const expandedEdges = groupData.expandedEdges || [];

  return (groupData.messages || [])
    .map((item: any) => {
      const msg = item.message;
      const msgId = `${msg.data.id}-${msg.data.version}`;
      const childId = msgIdToChildId.get(msgId)!;
      const collection = msg.collection || "events";
      const label = getChildEdgeLabel(groupData.direction, collection);

      if (groupData.direction === "sends") {
        return {
          id: `${serviceNodeId}-to-${childId}`,
          source: serviceNodeId,
          target: childId,
          label,
          type: "animated",
          style: GROUP_EDGE_STYLE,
          markerEnd: GROUP_EDGE_MARKER,
        } as Edge;
      }

      // Receives: skip if a channel path already connects this message to the service
      if (canReachService(msgId, serviceNodeId, expandedEdges)) return null;

      return {
        id: `${childId}-to-${serviceNodeId}`,
        source: childId,
        target: serviceNodeId,
        label,
        type: "animated",
        style: GROUP_EDGE_STYLE,
        markerEnd: GROUP_EDGE_MARKER,
      } as Edge;
    })
    .filter(Boolean) as Edge[];
};

const NodeGraphBuilder = ({
  nodes: initialNodes,
  edges: initialEdges,
  title,
  includeBackground = true,
  linkTo: _linkTo = "docs",
  includeKey = true,
  links = [],
  mode = "full",
  showFlowWalkthrough = true,
  rememberMinimap = true,
  showSearch = true,
  showMenu = true,
  compactSearch = false,
  hideAttribution = false,
  zoomOnScroll = false,
  isChatEnabled = false,
  maxTextSize,
  isDevMode = false,
  resourceKey,
  animated,
  disableMessageAnimation = false,
  overviewLabel,
  isOverview = false,
  onShowOverview,
  transitionFrom,
  hiddenMessagesGraph,
  initialHiddenLegendKeys,
  onHiddenLegendKeysChange,
  initialMermaidView = false,
  onMermaidViewChange,
  initialLevel,
  preferenceScope,
  swimlanes: initialSwimlanes,
  focusNodeId,
  focusRequestId,
  fitRequestId,
  onNodeClick,
  onBuildUrl,
  onNavigate,
  getNodeDiagramUrl,
  onSaveLayout,
  onResetLayout,
  onOpenInStudio,
  studioGraphs,
}: Props) => {
  // Wire up the URL builder so all nodes can use buildUrl() with the correct base path
  useEffect(() => {
    if (onBuildUrl) {
      setBuildUrlFn(onBuildUrl);
    }
  }, []);

  const nodeTypes = useMemo(() => {
    const wrapWithContextMenu = (Component: React.ComponentType<any>) => {
      const Wrapped = (props: any) => {
        const items = props.data?.contextMenu;
        if (!items?.length) return <Component {...props} />;
        return (
          <NodeContextMenu items={items}>
            <Component {...props} />
          </NodeContextMenu>
        );
      };
      Wrapped.displayName = `WithContextMenu(${Component.displayName || Component.name || "Component"})`;
      return Wrapped;
    };

    const ReadOnlyNoteNode = (props: any) => (
      <NoteNode {...props} readOnly={true} />
    );
    ReadOnlyNoteNode.displayName = "ReadOnlyNoteNode";

    const types: Record<string, React.ComponentType<any>> = {
      ...Object.fromEntries(
        Object.entries(diagramNodeComponents).map(([type, Component]) => [
          type,
          RESOURCE_NODE_TYPES.has(type)
            ? wrapWithContextMenu(Component)
            : Component,
        ]),
      ),
      note: ReadOnlyNoteNode,
    };

    // Nodes render again only when something besides their position changes, so
    // animating a layout (e.g. switching levels) moves them without re-rendering
    return Object.fromEntries(
      Object.entries(types).map(([type, Component]) => [
        type,
        memoNode(Component),
      ]),
    ) as unknown as NodeTypes;
  }, []);
  const edgeTypes = useMemo(
    () =>
      ({
        animated: AnimatedMessageEdge,
        multiline: MultilineEdgeLabel,
        "flow-edge": FlowEdge,
        default: LabelledDefaultEdge,
        smoothstep: LabelledSmoothStepEdge,
        step: LabelledStepEdge,
      }) as Record<string, any>,
    [],
  );
  // Decided before the first render: edges that start animated and then aren't are all mounted twice
  const [animateMessages, setAnimateMessages] = useState(() =>
    shouldAnimateMessages({
      disabled: disableMessageAnimation,
      animated,
      nodeCount: initialNodes.length,
    }),
  );
  // New edges (the graph's, or ones shown when nodes are shown or expanded) animate as the rest do
  const prepareEdges = useCallback(
    (eds: Edge[]) => applyMessageAnimation(eds, animateMessages),
    [animateMessages],
  );
  const [firstEdges] = useState(() => prepareEdges(initialEdges));
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(firstEdges);
  const {
    fitView,
    getNodes,
    getIntersectingNodes,
    getZoom,
    setCenter,
    getEdges,
    getViewport,
    setViewport,
    getInternalNode,
  } = useReactFlow();
  const storeApi = useStoreApi();
  const previousGraphInputRef = useRef({
    nodes: initialNodes,
    edges: initialEdges,
  });

  // Sync when parent passes new nodes/edges (e.g. playground re-parse)
  useEffect(() => {
    const previousGraphInput = previousGraphInputRef.current;
    previousGraphInputRef.current = {
      nodes: initialNodes,
      edges: initialEdges,
    };

    // React Flow's fitView prop handles the initial viewport after measuring
    // the nodes. Avoid scheduling a second animated fit on mount.
    if (
      previousGraphInput.nodes === initialNodes &&
      previousGraphInput.edges === initialEdges
    ) {
      return;
    }

    setNodes(initialNodes);
    setEdges(prepareEdges(initialEdges));
    // fitView after React Flow processes the new nodes
    requestAnimationFrame(() => {
      fitView({ duration: 300, padding: 0.2 });
    });
  }, [initialNodes, initialEdges, setNodes, setEdges, fitView, prepareEdges]);

  const [_activeStepIndex, _setActiveStepIndex] = useState<number | null>(null);
  const [_isFullscreen, _setIsFullscreen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const openExportModal = useCallback(() => setIsExportModalOpen(true), []);
  const closeExportModal = useCallback(() => setIsExportModalOpen(false), []);
  const [shareUrlCopySuccess, setShareUrlCopySuccess] = useState(false);
  const [isMermaidView, setMermaidViewState] = useState(initialMermaidView);
  const setIsMermaidView = useCallback(
    (value: boolean) => {
      setMermaidViewState(value);
      onMermaidViewChange?.(value);
    },
    [onMermaidViewChange],
  );
  const showMermaidView = useCallback(
    () => setIsMermaidView(true),
    [setIsMermaidView],
  );
  // Remembered, so the minimap stays on when switching levels (each level is its own page) or diagrams. A diagram
  // embedded in a page starts without it, and showing it there isn't remembered (see rememberMinimap)
  const [showMinimap, setShowMinimapState] = useState(
    () => rememberMinimap && getStoredShowMinimap(),
  );
  const setShowMinimap = useCallback(
    (show: boolean) => {
      setShowMinimapState(show);
      if (rememberMinimap) storeShowMinimap(show);
    },
    [rememberMinimap],
  );
  const [hasLayoutChanges, setHasLayoutChanges] = useState(false);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const initialPositionsRef = useRef<Record<string, { x: number; y: number }>>(
    {},
  );
  const [swimlanes, setSwimlanes] = useState<FlowGroupBy | null>(null);
  const swimlanesRef = useRef<FlowGroupBy | null>(null);
  const [swimlaneStyle, setSwimlaneStyle] = useState<FlowGroupStyle>("boxes");
  const swimlaneStyleRef = useRef<FlowGroupStyle>("boxes");
  const unlanedGraphRef = useRef<{ nodes: Node[]; edges: Edge[] } | null>(null);

  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const openNotesModal = useCallback(() => setIsNotesModalOpen(true), []);

  // Track user interaction (drag/pan/zoom) to pause expensive SVG animations.
  // Uses a ref + direct DOM manipulation to avoid React re-renders.
  const interactionCountRef = useRef(0);

  const startInteraction = useCallback(() => {
    interactionCountRef.current += 1;
    if (interactionCountRef.current === 1) {
      reactFlowWrapperRef.current?.classList.add("ec-interaction-active");
      pauseEdgeAnimations(reactFlowWrapperRef.current, true);
    }
  }, []);

  const endInteraction = useCallback(() => {
    interactionCountRef.current = Math.max(0, interactionCountRef.current - 1);
    if (interactionCountRef.current === 0) {
      reactFlowWrapperRef.current?.classList.remove("ec-interaction-active");
      pauseEdgeAnimations(reactFlowWrapperRef.current, false);
    }
  }, []);

  // Highlight source/target nodes when hovering an edge.
  // Uses direct DOM manipulation (like startInteraction) to avoid re-renders.
  const hoveredEdgeNodesRef = useRef<Element[]>([]);

  const handleEdgeMouseEnter = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      const wrapper = reactFlowWrapperRef.current;
      if (!wrapper) return;
      const nodes = wrapper.querySelectorAll(
        `[data-id="${edge.source}"], [data-id="${edge.target}"]`,
      );
      nodes.forEach((el) => el.classList.add("ec-edge-hover-node"));
      hoveredEdgeNodesRef.current = Array.from(nodes);
    },
    [],
  );

  const handleEdgeMouseLeave = useCallback(() => {
    hoveredEdgeNodesRef.current.forEach((el) =>
      el.classList.remove("ec-edge-hover-node"),
    );
    hoveredEdgeNodesRef.current = [];
  }, []);

  // The clicked node's card: what it is, what it's connected to, and its diagram and docs
  const [card, setCard] = useState<CardState | null>(null);
  const showCard = useCallback(
    (id: string) => {
      const currentNodes = nodesRef.current;
      const node = currentNodes.find((n) => n.id === id);
      if (!node) return;
      const parent = node.parentId
        ? currentNodes.find((n) => n.id === node.parentId)
        : undefined;
      const docsPath = getNodeDocUrl(node);
      const docsUrl = docsPath ? buildUrl(docsPath) : undefined;
      setCard({
        node: { id: node.id, type: node.type, data: node.data },
        ...(parent &&
          isContainerNode(parent.type) && {
            parentName: getNodeInfo(parent).name,
          }),
        neighbours: getNodeNeighbours(id, currentNodes, edgesRef.current),
        diagramUrl: getNodeDiagramUrl?.(node),
        docsUrl: docsUrl && !isThisPage(docsUrl) ? docsUrl : undefined,
      });
    },
    [getNodeDiagramUrl],
  );
  const closeCard = useCallback(() => setCard(null), []);
  // What it's connected to, from its card: the diagram moves to it (at the same zoom) and shows its card
  const openNeighbour = useCallback(
    (id: string) => {
      const zoom = getZoom();
      fitView({ nodes: [{ id }], duration: 400, minZoom: zoom, maxZoom: zoom });
      showCard(id);
    },
    [fitView, getZoom, showCard],
  );
  /** Whether clicking a node shows its card (nothing does in flows and entity maps, as before) */
  const showsCard = useCallback((node: Node) => {
    if (!node.type || NO_CARD_TYPES.has(node.type)) return false;
    if (opensItsOwnDiagram(node.type) || isExpandedWrapper(node.type))
      return false;
    if (
      ["domain", "domains", "context-actor", "messageGroup"].includes(node.type)
    )
      return false;
    if (isSwimlaneNode(node)) return false;
    return (
      !edgesRef.current.some((edge) => edge.type === "flow-edge") &&
      !nodesRef.current.some((n) => n.type === "entities")
    );
  }, []);

  // Highlight all connected edges + their other-end nodes when hovering a node.
  // Looks up connected edges from the edges array, then queries DOM by edge ID.
  // Uses direct DOM manipulation to avoid re-renders.
  const hoveredNodeEdgesRef = useRef<Element[]>([]);
  const hoveredNodePeersRef = useRef<Element[]>([]);
  // The hovered node (or a box's header) when clicking it shows its card: shown as something to click
  const hoveredClickableRef = useRef<Element | null>(null);

  const handleNodeMouseEnter = useCallback(
    (event: React.MouseEvent, node: Node) => {
      const wrapper = reactFlowWrapperRef.current;
      if (!wrapper) return;

      if (showsCard(node)) {
        const clickable = isContainerNode(node.type)
          ? event.currentTarget.querySelector("[data-ec-container-header]")
          : event.currentTarget;
        if (clickable) {
          clickable.classList.add("ec-node-clickable");
          hoveredClickableRef.current = clickable;
        }
      }

      const peerIds = new Set<string>();
      const edgeEls: Element[] = [];

      for (const edge of edgesRef.current) {
        if (edge.source !== node.id && edge.target !== node.id) continue;
        const el = wrapper.querySelector(
          `.react-flow__edge[data-id="${edge.id}"]`,
        );
        if (el) {
          el.classList.add("ec-node-hover-edge");
          edgeEls.push(el);
        }
        if (edge.source !== node.id) peerIds.add(edge.source);
        if (edge.target !== node.id) peerIds.add(edge.target);
      }
      hoveredNodeEdgesRef.current = edgeEls;

      // Highlight the hovered node + all peer nodes
      peerIds.add(node.id);
      const selector = Array.from(peerIds)
        .map((id) => `[data-id="${id}"]`)
        .join(", ");
      if (selector) {
        const peerEls = wrapper.querySelectorAll(selector);
        peerEls.forEach((el) => el.classList.add("ec-edge-hover-node"));
        hoveredNodePeersRef.current = Array.from(peerEls);
      }
    },
    [showsCard],
  );

  const handleNodeMouseLeave = useCallback(() => {
    hoveredClickableRef.current?.classList.remove("ec-node-clickable");
    hoveredClickableRef.current = null;
    hoveredNodeEdgesRef.current.forEach((el) =>
      el.classList.remove("ec-node-hover-edge"),
    );
    hoveredNodeEdgesRef.current = [];
    hoveredNodePeersRef.current.forEach((el) =>
      el.classList.remove("ec-edge-hover-node"),
    );
    hoveredNodePeersRef.current = [];
  }, []);

  // Check if there are channels to determine if we need the visualizer functionality
  const hasChannels = useMemo(
    () => initialNodes.some((node: any) => node.type === "channels"),
    [initialNodes],
  );
  const hasMessages = useMemo(
    () => initialNodes.some(isMessageNode),
    [initialNodes],
  );
  // What level 3 adds to level 2: messages, channels and agents' tools
  const hasLevel3Detail = useMemo(
    () => initialNodes.some(isLevel3Detail),
    [initialNodes],
  );
  // A flow (its steps are joined by flow edges). Levels don't apply to flows.
  const isFlowGraph = useMemo(
    () => initialEdges.some((edge: Edge) => edge.type === "flow-edge"),
    [initialEdges],
  );
  // Groups are sized to fit their nodes as they render, rather than as
  // estimated (a node wider than estimated would poke out of its group)
  const renderedSizeOf = useCallback(
    (node: Node) => {
      const measured = storeApi.getState().nodeLookup.get(node.id)?.measured;
      return measured?.width && measured?.height
        ? { width: measured.width, height: measured.height }
        : getNodeSize(node);
    },
    [storeApi],
  );
  // Graphs in lanes are laid out again without them (the layout doesn't know
  // about them), then put back in them. Boxes are groups the layout lays out
  // with their steps, so graphs in boxes are laid out in them.
  const beforeLayout = useCallback(
    (graph: { nodes: Node[]; edges: Edge[] }) =>
      swimlaneStyleRef.current === "lanes" ? removeSwimlanes(graph) : graph,
    [],
  );
  const afterLayout = useCallback((graph: { nodes: Node[]; edges: Edge[] }) => {
    const groupBy = swimlanesRef.current;
    const style = swimlaneStyleRef.current;
    const current = getGrouping(graph.nodes);
    if (!current && !groupBy) return graph;
    if (current?.groupBy === groupBy && current?.style === style) return graph;
    const unlaned = removeSwimlanes(graph);
    // Boxes need laying out (async), which only switching grouping does
    if (!groupBy || style === "boxes" || groupBy === "domain-system")
      return unlaned;
    unlanedGraphRef.current = unlaned;
    return layoutSwimlanes(unlaned, groupBy, { sizeOf: renderedSizeOf });
  }, []);
  // Graphs levels don't apply to (e.g. an entity map) don't show them
  const hasLevels = useMemo(
    () =>
      initialNodes.some((node: Node) =>
        LEVEL_NODE_TYPES.includes(node.type || ""),
      ),
    [initialNodes],
  );
  // Only domains, systems and actors (e.g. a context diagram): a level 1 graph
  const isContextGraph = useMemo(
    () =>
      initialNodes.every((node: Node) =>
        CONTEXT_NODE_TYPES.includes(node.type || ""),
      ),
    [initialNodes],
  );
  // Cross-domain communication to highlight (e.g. on a domain's diagram).
  // Only where the toolbar is, to turn it on and off (not e.g. docs embeds).
  const hasOtherDomains = useMemo(
    () =>
      mode === "full" &&
      initialNodes.some((node: Node<any>) => !!node.data?.otherDomain),
    [initialNodes, mode],
  );
  // The legend (set once worked out below), for which nodes its entries list
  const legendRef = useRef<Record<string, LegendEntry>>({});
  const matchesLegendKey = useCallback((node: Node<any>, key: string) => {
    const groupId = legendRef.current[key]?.groupId;
    return groupId ? node.data?.group?.id === groupId : node.type === key;
  }, []);
  const {
    hideChannels,
    toggleChannelsVisibility,
    hideMessages,
    toggleMessagesVisibility,
    setDetailLevel,
    isLayingOut,
    hiddenLegendKeys,
    toggleLegendKey,
    highlightCrossDomain,
    toggleHighlightCrossDomain,
  } = useNodeVisibility({
    nodes,
    edges,
    setNodes,
    setEdges,
    hasChannels,
    hasLevel3Detail,
    transitionFrom,
    nodeOrigin: NODE_ORIGIN,
    // The Mermaid view would draw every step of the animation between levels
    disableAnimation: isMermaidView,
    hiddenMessagesGraph,
    prepareEdges,
    matchesLegendKey,
    initialHiddenLegendKeys,
    onHiddenLegendKeysChange,
    // The page's kind (the same for its overview and detail graphs), else
    // e.g. "services" from "services/OrderService/1.0.0"
    preferenceScope: preferenceScope ?? resourceKey?.split("/")[0],
    ignoreSavedLevel: isFlowGraph,
    initialLevel,
    beforeLayout,
    afterLayout,
  });

  // Switching to or from the overview graph swaps graphs. The next graph
  // animates from this one's current state (see `transitionFrom`).
  const switchGraph = useCallback(
    (showOverview: boolean) =>
      onShowOverview?.(showOverview, {
        nodes: getNodes(),
        edges: getEdges(),
        viewport: getViewport(),
      }),
    [onShowOverview, getNodes, getEdges, getViewport],
  );

  // Levels of detail for the toolbar. With an overview graph (e.g. a system's
  // context diagram) that becomes level 1, followed by the detail levels.
  // Levels of detail for the toolbar, the same on every page: L1 the overview
  // (domains, systems and their relationships), L2 services and data stores,
  // and L3 adding messages and channels. Levels a diagram doesn't have are
  // greyed out, e.g. L1 on a service's diagram.
  const levels = useMemo(() => {
    if (isFlowGraph) return [];
    if (!overviewLabel && !isContextGraph && !hasLevels) return [];
    const selectDetailLevel = (level: 2 | 3) => {
      if (isOverview) switchGraph(false);
      setDetailLevel(level);
    };
    // With an overview graph (level 1), this graph is the detail levels
    const hasDetail = !!overviewLabel || !isContextGraph;
    return [
      {
        description: overviewLabel ?? "domains, systems and relationships",
        active: isOverview || (!overviewLabel && isContextGraph),
        disabledReason:
          !overviewLabel && !isContextGraph
            ? "Not available here: this diagram has no overview of domains or systems"
            : undefined,
        onSelect: () => {
          if (overviewLabel && !isOverview) switchGraph(true);
        },
      },
      {
        description: "services and data stores",
        active:
          !isOverview && !isContextGraph && (hideMessages || !hasLevel3Detail),
        disabledReason: hasDetail
          ? undefined
          : "Not available here: this diagram only shows domains, systems and their relationships",
        onSelect: () => selectDetailLevel(2),
      },
      {
        description: "messages and channels",
        active: !isOverview && hasLevel3Detail && !hideMessages,
        // The overview doesn't know if the detail has messages, so allows it
        disabledReason:
          isOverview || hasLevel3Detail
            ? undefined
            : "Not available here: this diagram has no messages, channels or agent tools",
        onSelect: () => selectDetailLevel(3),
      },
    ];
  }, [
    overviewLabel,
    isOverview,
    isContextGraph,
    hasLevels,
    isFlowGraph,
    hideMessages,
    hasLevel3Detail,
    setDetailLevel,
    switchGraph,
  ]);
  // Tools for the kind of resource shown, in the canvas toolbar
  const canvasTools = useMemo(
    () =>
      hasOtherDomains
        ? [
            {
              label: highlightCrossDomain
                ? "Stop highlighting cross-domain communication"
                : "Highlight cross-domain communication",
              icon: <Waypoints className="w-4 h-4" />,
              active: highlightCrossDomain,
              onClick: toggleHighlightCrossDomain,
            },
          ]
        : [],
    [hasOtherDomains, highlightCrossDomain, toggleHighlightCrossDomain],
  );
  const searchRef = useRef<VisualiserSearchRef>(null);
  const reactFlowWrapperRef = useRef<HTMLDivElement>(null);
  const scrollableContainerRef = useRef<HTMLElement | null>(null);

  // Stable refs — avoids recreating callbacks on every drag/state change
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  // Sub-flows are laid out when expanded (async), so only the latest is applied
  const subFlowLayoutRun = useRef(0);
  const hideChannelsRef = useRef(hideChannels);
  hideChannelsRef.current = hideChannels;

  // The walkthrough treats expanded wrapper containers as structural rather
  // than walkable steps. Stitched predecessor/successor edges added at expand
  // time already connect real outer steps to the sub-flow's children, so
  // dropping wrapper edges doesn't break traversal.
  // The walkthrough only needs the graph's structure (which steps there are
  // and how they connect), so it's only given a new graph when that changes,
  // not on every position change (e.g. each tick of a drag)
  const walkthroughKeyRef = useRef("");
  const computedWalkthroughKey = `${nodes
    .map((n) => `${n.id}:${n.type}`)
    .join(",")}|${edges.map((e) => `${e.source}>${e.target}`).join(",")}`;
  if (computedWalkthroughKey !== walkthroughKeyRef.current) {
    walkthroughKeyRef.current = computedWalkthroughKey;
  }
  const walkthroughKey = walkthroughKeyRef.current;
  const { walkthroughNodes, walkthroughEdges } = useMemo(() => {
    const wrapperNodeIds = new Set(
      nodes
        .filter((n) => isExpandedWrapper(n.type) || isSwimlaneNode(n))
        .map((n) => n.id),
    );
    return {
      walkthroughNodes: nodes.filter((n) => !wrapperNodeIds.has(n.id)),
      walkthroughEdges: edges.filter(
        (e) => !wrapperNodeIds.has(e.source) && !wrapperNodeIds.has(e.target),
      ),
    };
  }, [walkthroughKey]);

  const animateLayout = useCallback(() => {
    const wrapper = reactFlowWrapperRef.current;
    if (!wrapper) return;
    wrapper.classList.add("ec-animating-layout");
    setTimeout(() => wrapper.classList.remove("ec-animating-layout"), 400);
  }, []);

  const makeRoomForRenderedExpandedGroup = useCallback(
    (
      groupNodeId: string,
      groupBounds: { x: number; y: number; width: number; height: number },
    ) => {
      const padding = 80;
      const protectedBounds = {
        x: groupBounds.x - padding,
        y: groupBounds.y - padding,
        width: groupBounds.width + padding * 2,
        height: groupBounds.height + padding * 2,
      };
      const intersectingIds = new Set(
        getIntersectingNodes(protectedBounds, true)
          .filter((node) => node.id !== groupNodeId && !node.parentId)
          .map((node) => node.id),
      );

      if (intersectingIds.size === 0) return;

      setNodes((currentNodes) => {
        const plannedPositions = packNodesAroundBounds({
          nodes: currentNodes,
          movableNodeIds: intersectingIds,
          protectedBounds,
          groupNodeId,
        });

        return currentNodes.map((node) => {
          const plannedPosition = plannedPositions.get(node.id);
          if (!plannedPosition) return node;
          return { ...node, position: plannedPosition };
        });
      });
    },
    [getIntersectingNodes, setNodes],
  );

  // Read from refs inside the callback to avoid nodes/edges in the dependency array.
  // This prevents the callback from being recreated on every drag tick (Rule 2).
  const handleCollapseGroup = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      const collapseBtn = target.closest(
        ".ec-collapse-group-btn, .ec-collapse-flow-btn",
      );
      if (!collapseBtn) return;
      e.stopPropagation();

      // Find the ReactFlow node wrapper to get the node ID
      const nodeWrapper = target.closest("[data-id]");
      if (!nodeWrapper) return;
      const groupNodeId = nodeWrapper.getAttribute("data-id");
      if (!groupNodeId) return;

      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;

      // Find the expanded container node to get its data
      const expandedNode = currentNodes.find((n) => n.id === groupNodeId);
      if (!expandedNode || !isExpandedWrapper(expandedNode.type)) return;
      // A sub-flow still being laid out would expand into the collapsed graph
      subFlowLayoutRun.current++;

      // The wrapper carries a pre-expansion snapshot — use it so nested
      // wrappers (created mid-session and therefore absent from initialNodes)
      // collapse correctly. Fall back to initialNodes for wrappers expanded
      // on a top-level node that was there from page load.
      const stashed = (expandedNode.data as any).__preExpansion as
        | {
            node: Node;
            edges: Edge[];
            nodeIds: string[];
            nodePositions?: Record<string, { x: number; y: number }>;
            edgeRoutes?: Record<string, EdgeRoute>;
          }
        | undefined;
      const originalNode =
        stashed?.node ??
        initialNodes.find(
          (n: Node) =>
            n.id === groupNodeId &&
            (n.type === "messageGroup" ||
              n.type === "flows" ||
              n.type === "flow"),
        );
      if (!originalNode) return;
      const originalEdges =
        stashed?.edges ??
        initialEdges.filter(
          (edge: Edge) =>
            edge.source === groupNodeId || edge.target === groupNodeId,
        );

      const childNodeIds = new Set(
        currentNodes.filter((n) => n.parentId === groupNodeId).map((n) => n.id),
      );

      // Downstream nodes added on expand are those in the original node's
      // expandedNodes that weren't in the graph just before the expand ran.
      // Use the stashed pre-expansion id snapshot when present (so mid-
      // session wrappers diff against their own "before"), else fall back
      // to the initial page-load node set.
      const originalData = originalNode.data as any;
      const preExistingIds = new Set(
        stashed ? stashed.nodeIds : initialNodes.map((n: Node) => n.id),
      );
      const downstreamNodeIds = new Set(
        ((originalData.expandedNodes as any[]) || [])
          .map((n: any) => n.id)
          .filter((id: string) => !preExistingIds.has(id)),
      );

      const isDownstreamEdge = (edge: Edge) =>
        edge.id.startsWith(`${groupNodeId}__`);

      // Animate the layout transition
      animateLayout();

      // Swap: remove expanded container + children + downstream, restore compact node.
      // Only remove downstream nodes that aren't still referenced by surviving edges
      // (another expanded group may share the same channel/consumer nodes).
      setNodes((prev) => {
        // Compute which edges will survive the collapse
        const nextEdges = currentEdges
          .filter(
            (edge) =>
              !childNodeIds.has(edge.source) &&
              !childNodeIds.has(edge.target) &&
              !isDownstreamEdge(edge),
          )
          .concat(originalEdges);

        // Nodes still referenced by surviving edges must be kept
        const referencedByEdges = new Set<string>();
        for (const edge of nextEdges) {
          referencedByEdges.add(edge.source);
          referencedByEdges.add(edge.target);
        }

        const without = prev
          .filter(
            (n) =>
              n.id !== groupNodeId &&
              !childNodeIds.has(n.id) &&
              !(downstreamNodeIds.has(n.id) && !referencedByEdges.has(n.id)),
          )
          .map((n) => {
            const stashedPosition = stashed?.nodePositions?.[n.id];
            if (!stashedPosition || n.parentId) return n;
            return { ...n, position: stashedPosition };
          });
        const next = [
          ...without,
          {
            ...originalNode,
            position:
              stashed?.nodePositions?.[groupNodeId] ?? expandedNode.position,
          },
        ];
        return next;
      });
      setEdges((prev) => {
        const without = prev.filter(
          (edge) =>
            !childNodeIds.has(edge.source) &&
            !childNodeIds.has(edge.target) &&
            !isDownstreamEdge(edge),
        );
        // Edges go back to the routes they had before the expand
        return [...without, ...originalEdges].map((edge) => {
          const route = stashed?.edgeRoutes?.[edge.id];
          return route ? { ...edge, data: { ...edge.data, route } } : edge;
        });
      });
    },
    [initialNodes, initialEdges, setNodes, setEdges, animateLayout],
  );

  // Store initial node positions for change detection (dev mode only)
  useEffect(() => {
    if (isDevMode && initialNodes.length > 0) {
      const positions: Record<string, { x: number; y: number }> = {};
      initialNodes.forEach((node: Node) => {
        positions[node.id] = { x: node.position.x, y: node.position.y };
      });
      initialPositionsRef.current = positions;
    }
  }, [isDevMode, initialNodes]);

  // Detect layout changes by comparing current positions to initial positions
  const checkForLayoutChanges = useCallback(() => {
    if (!isDevMode) return;
    const initial = initialPositionsRef.current;
    if (Object.keys(initial).length === 0) return;

    const hasChanges = nodesRef.current.some((node) => {
      const initialPos = initial[node.id];
      return (
        initialPos &&
        (Math.abs(node.position.x - initialPos.x) > POSITION_CHANGE_THRESHOLD ||
          Math.abs(node.position.y - initialPos.y) > POSITION_CHANGE_THRESHOLD)
      );
    });

    setHasLayoutChanges(hasChanges);
  }, [isDevMode]);

  // Wrap onNodesChange to detect layout changes after node drag
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      // Check for position changes after drag ends
      const hasDragEnd = changes.some(
        (change) => change.type === "position" && !change.dragging,
      );
      if (hasDragEnd) {
        // Use setTimeout to ensure state is updated
        setTimeout(checkForLayoutChanges, 0);
      }
    },
    [onNodesChange, checkForLayoutChanges],
  );

  // Nothing picked out (e.g. clicking the canvas): only what was dimmed, picked out or selected changes, so a click
  // on a graph that has nothing picked out doesn't re-render anything
  const resetNodesAndEdges = useCallback(() => {
    setNodes((nds) => mapChanged(nds, unpickedNode));
    setEdges((eds) =>
      mapChanged(eds, (edge) => unpickedEdge(edge, animateMessages)),
    );
  }, [setNodes, setEdges, animateMessages]);

  useEffect(() => {
    if (!focusNodeId) return;
    const targetNode = nodesRef.current.find((node) => node.id === focusNodeId);
    if (!targetNode) return;

    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        selected: node.id === focusNodeId,
      })),
    );

    requestAnimationFrame(() => {
      fitView({
        duration: 450,
        padding: 0.35,
        nodes: [targetNode],
      });
    });
  }, [focusNodeId, focusRequestId, fitView, setNodes]);

  useEffect(() => {
    if (fitRequestId == null) return;
    requestAnimationFrame(() => {
      fitView({ duration: 400, padding: 0.2 });
    });
  }, [fitRequestId, fitView]);

  const handleNodeClick = useCallback(
    // No event when it's picked in search
    (event: React.MouseEvent | null, node: Node) => {
      // If custom onNodeClick is provided, use it
      if (onNodeClick) {
        onNodeClick(node);
        return;
      }

      // Shows its card (cmd/ctrl-click opens its diagram in a new tab, as a link would). Picked in search, the
      // diagram moves to it too
      const showNode = () => {
        if (event && (event.metaKey || event.ctrlKey)) {
          const url = getNodeDiagramUrl?.(node);
          if (url) window.open(url, "_blank", "noopener");
          return;
        }
        if (!event)
          fitView({ nodes: [{ id: node.id }], maxZoom: 1, duration: 800 });
        showCard(node.id);
      };

      // Clicks do nothing in flow and entity visualizations — but allow
      // flow-type nodes that carry precomputed expandedNodes to continue
      // through to the inline expand handler below.
      const isFlow = edgesRef.current.some(
        (edge: Edge) => edge.type === "flow-edge",
      );
      const isEntityVisualizer = nodesRef.current.some(
        (n: Node) => n.type === "entities",
      );
      const isExpandableFlow =
        (node.type === "flows" || node.type === "flow") &&
        Array.isArray((node.data as any)?.expandedNodes) &&
        (node.data as any).expandedNodes.length > 0;
      if ((isFlow || isEntityVisualizer) && !isExpandableFlow) {
        // Picked in search, an entity map moves to the entity and selects it, so
        // it stands out where the diagram lands (flows keep their walkthrough)
        if (!event && isEntityVisualizer) {
          setNodes((current) =>
            mapChanged(current, (n) =>
              !!n.selected === (n.id === node.id)
                ? n
                : { ...n, selected: n.id === node.id },
            ),
          );
          fitView({ nodes: [{ id: node.id }], maxZoom: 1, duration: 800 });
        }
        return;
      }
      // Sub-flows expand into the graph as laid out without lanes
      if (isExpandableFlow && swimlanesRef.current) return;
      if (isSwimlaneNode(node)) return;

      if (node.type === "domain" || node.type === "domains") return;
      // System and domain cards open their diagram themselves
      if (opensItsOwnDiagram(node.type)) return;
      // Context-diagram actor nodes are non-interactive — clicking does nothing.
      if (node.type === "context-actor") return;
      // Domain and system boxes show theirs from their header: their body holds what's in them
      if (isContainerNode(node.type)) {
        if (!event || isOnContainerHeader(event)) showNode();
        return;
      }
      if (isExpandedWrapper(node.type)) return;

      // Handle messageGroup click — expand inline
      if (node.type === "messageGroup") {
        const groupData = node.data as any;
        const groupNodeId = node.id;
        const currentGroupNode = getExpandedMessageGroupNode(
          nodesRef.current,
          groupNodeId,
        );
        if (currentGroupNode?.type === "messageGroupExpanded") {
          const measured = (currentGroupNode as any)?.measured;
          const width =
            measured?.width ??
            (currentGroupNode.style?.width as number | undefined) ??
            380;
          const height =
            measured?.height ??
            (currentGroupNode.style?.height as number | undefined) ??
            300;

          setCenter(
            currentGroupNode.position.x + width / 2,
            currentGroupNode.position.y + height / 2,
            {
              duration: 300,
              zoom: Math.min(Math.max(getZoom(), 0.55), 1),
            },
          );
          return;
        }

        const serviceNodeId = `${groupData.service.id}-${groupData.service.version}`;

        // Calculate expanded container dimensions based on message count
        const childCount = groupData.messages?.length || 0;
        const containerWidth = 380;
        const containerHeight = childCount * 190 + 100; // 190px per child + header + padding

        // Capture the node, its edges, and the set of node ids as they are
        // right now so collapse can (a) restore the pre-expansion node/edges
        // verbatim even for wrappers created mid-session, and (b) identify
        // which downstream nodes were newly introduced by this expansion.
        const preExpansionEdges = edgesRef.current.filter(
          (e) => e.source === groupNodeId || e.target === groupNodeId,
        );
        const preExpansionNodeIds = nodesRef.current.map((n) => n.id);
        const preExpansionNodePositions = Object.fromEntries(
          nodesRef.current.map((n) => [n.id, { ...n.position }]),
        );

        const expandedContainerNode: Node = {
          id: groupNodeId,
          type: "messageGroupExpanded",
          position: node.position,
          data: {
            groupName: groupData.groupName,
            direction: groupData.direction,
            messageCount: childCount,
            onCollapse: groupNodeId,
            __preExpansion: {
              node,
              edges: preExpansionEdges,
              nodeIds: preExpansionNodeIds,
              nodePositions: preExpansionNodePositions,
            },
          },
          style: {
            width: containerWidth,
            height: containerHeight,
          },
        };

        // Build child message nodes (operation fields are pre-computed server-side)
        const childNodes: Node[] = (groupData.messages || []).map(
          (item: any, index: number) => {
            const msg = item.message;
            const msgId = `${msg.data.id}-${msg.data.version}`;
            return {
              id: `${groupNodeId}__${msgId}`,
              type: msg.collection,
              parentId: groupNodeId,
              extent: "parent" as const,
              position: { x: 70, y: 70 + index * 190 },
              data: {
                mode: groupData.mode || "simple",
                message: { ...msg.data },
              },
            } as Node;
          },
        );

        // Map original message IDs → child node IDs (used for edge remapping)
        const msgIdToChildId = new Map<string, string>();
        for (const item of groupData.messages || []) {
          const msg = item.message;
          const msgId = `${msg.data.id}-${msg.data.version}`;
          msgIdToChildId.set(msgId, `${groupNodeId}__${msgId}`);
        }

        // Build service↔child edges.
        // For sends: always create service → child (we stripped this edge server-side).
        // For receives: only create child → service when no channel path already
        //   connects this message to the service through downstream edges.
        const childEdges = buildChildEdges(
          groupData,
          groupNodeId,
          serviceNodeId,
          msgIdToChildId,
        );

        // Downstream nodes/edges: pre-computed server-side (channels, consumers, producers).
        // Remap edge endpoints from original message IDs to child node IDs.
        // Deduplicate by ID — multiple grouped messages may share the same downstream path.
        // When channels are hidden, filter out channel nodes and their edges.
        const channelsHidden = hideChannelsRef.current;
        const channelNodeIds = channelsHidden
          ? new Set(
              (groupData.expandedNodes || [])
                .filter((n: any) => n.type === "channels")
                .map((n: any) => n.id),
            )
          : new Set<string>();

        const downstreamNodes: Node[] = (groupData.expandedNodes || []).filter(
          (n: any) => !channelNodeIds.has(n.id),
        );

        const seenEdgeIds = new Set<string>();
        const downstreamEdges: Edge[] = (groupData.expandedEdges || [])
          .map((e: any) => ({
            ...e,
            type: "animated",
            source: msgIdToChildId.get(e.source) || e.source,
            target: msgIdToChildId.get(e.target) || e.target,
            id: `${groupNodeId}__${e.id}`,
          }))
          .filter((e: Edge) => {
            if (seenEdgeIds.has(e.id)) return false;
            seenEdgeIds.add(e.id);
            // Drop edges that touch a hidden channel node
            if (channelNodeIds.has(e.source) || channelNodeIds.has(e.target))
              return false;
            return true;
          });

        // Animate the layout transition
        animateLayout();

        // Swap: remove compact node + its edge, add expanded container + children + downstream + edges
        setNodes((prev) => {
          const downstreamX =
            groupData.direction === "sends"
              ? node.position.x + containerWidth + 260
              : node.position.x - 420;
          const downstreamY = node.position.y + 40;
          return buildMessageGroupExpansionNodes({
            currentNodes: prev,
            groupNodeId,
            expandedContainerNode,
            childNodes,
            downstreamNodes,
            getDownstreamPosition: (_downstreamNode, index) => ({
              x: downstreamX,
              y: downstreamY + index * 190,
            }),
          }) as Node[];
        });
        setEdges((prev) => {
          const without = prev.filter(
            (e) => e.source !== groupNodeId && e.target !== groupNodeId,
          );
          // Animated (or not) like the rest, as Simulate messages is set
          return [
            ...without,
            ...prepareEdges([...childEdges, ...downstreamEdges]),
          ];
        });

        // After React renders the new nodes, measure actual sizes, resize container, and distribute evenly
        requestAnimationFrame(() => {
          let actualContainerBounds = {
            x: node.position.x,
            y: node.position.y,
            width: containerWidth,
            height: containerHeight,
          };

          setNodes((prev) => {
            const children = prev.filter((n) => n.parentId === groupNodeId);
            if (children.length === 0) return prev;

            // Measure actual rendered dimensions
            const measurements = children.map((n) => {
              const el = document.querySelector(
                `[data-id="${n.id}"]`,
              ) as HTMLElement | null;
              return {
                id: n.id,
                w: el?.offsetWidth ?? 240,
                h: el?.offsetHeight ?? 120,
              };
            });

            const padding = 30;
            const headerH = 50;
            const gap = 25;
            const totalChildH =
              measurements.reduce((sum, m) => sum + m.h, 0) +
              gap * (measurements.length - 1);
            const actualContainerH = headerH + totalChildH + padding * 2;

            let currentY = headerH + padding;
            actualContainerBounds = {
              x: node.position.x,
              y: node.position.y,
              width: containerWidth,
              height: actualContainerH,
            };

            return prev.map((n) => {
              // Resize the container to fit actual content
              if (n.id === groupNodeId) {
                actualContainerBounds = {
                  x: n.position.x,
                  y: n.position.y,
                  width: containerWidth,
                  height: actualContainerH,
                };
                return {
                  ...n,
                  style: {
                    ...n.style,
                    height: actualContainerH,
                  },
                };
              }
              if (n.parentId !== groupNodeId) return n;
              const m = measurements.find((m) => m.id === n.id);
              if (!m) return n;
              const x = Math.max(0, (containerWidth - m.w) / 2);
              const y = currentY;
              currentY += m.h + gap;
              return { ...n, position: { x, y } };
            });
          });

          requestAnimationFrame(() => {
            const groupNode = getNodes().find((n) => n.id === groupNodeId);
            const measured = (groupNode as any)?.measured;
            const width =
              measured?.width ??
              (groupNode?.style?.width as number | undefined) ??
              containerWidth;
            const height =
              measured?.height ??
              (groupNode?.style?.height as number | undefined) ??
              actualContainerBounds.height;
            const bounds = {
              x: groupNode?.position.x ?? actualContainerBounds.x,
              y: groupNode?.position.y ?? actualContainerBounds.y,
              width,
              height,
            };

            makeRoomForRenderedExpandedGroup(groupNodeId, bounds);
            setCenter(bounds.x + width / 2, bounds.y + height / 2, {
              duration: 450,
              zoom: Math.min(Math.max(getZoom(), 0.55), 1),
            });
          });
        });

        return;
      }

      // Handle flow-reference click — inline-expand the sub-flow
      if (isExpandableFlow) {
        const flowData = node.data as any;
        const flowNodeId = node.id;
        const subFlowNodes: any[] = flowData.expandedNodes || [];
        const subFlowEdges: any[] = flowData.expandedEdges || [];

        const childNodes: Node[] = subFlowNodes.map((child) => ({
          ...child,
          parentId: flowNodeId,
          extent: "parent" as const,
          position: { x: 0, y: 0 },
        }));

        // Capture the node, its edges, and the set of node ids as they are
        // right now so collapse can (a) restore the pre-expansion node/edges
        // verbatim even for wrappers created mid-session, and (b) identify
        // which downstream nodes were newly introduced by this expansion.
        const preExpansionEdges = edgesRef.current.filter(
          (e) => e.source === flowNodeId || e.target === flowNodeId,
        );
        const preExpansionNodeIds = nodesRef.current.map((n) => n.id);
        // Where everything was, so collapsing puts the graph back as it was
        const preExpansionPositions = Object.fromEntries(
          nodesRef.current
            .filter((n) => !n.parentId)
            .map((n) => [n.id, n.position]),
        );
        const preExpansionRoutes = Object.fromEntries(
          edgesRef.current
            .filter((e) => e.data?.route)
            .map((e) => [e.id, e.data!.route as EdgeRoute]),
        );

        const expandedContainerNode: Node = {
          id: flowNodeId,
          type: "flowExpanded",
          position: node.position,
          data: {
            flowName: flowData.flow?.name || flowData.flow?.data?.name,
            version: flowData.flow?.version || flowData.flow?.data?.version,
            // Still in the annotations the step was in, so their boxes go around the expanded sub-flow
            ...(flowData.annotations
              ? { annotations: flowData.annotations }
              : {}),
            __preExpansion: {
              node,
              edges: preExpansionEdges,
              nodeIds: preExpansionNodeIds,
              nodePositions: preExpansionPositions,
              edgeRoutes: preExpansionRoutes,
            },
          },
          // Sized to fit its children when the graph is laid out
          style: {
            background: "transparent",
            border: "none",
            padding: 0,
            overflow: "visible",
          },
        };

        const childIds = new Set(childNodes.map((n) => n.id));
        const hasIncoming = new Set<string>();
        const hasOutgoing = new Set<string>();
        for (const e of subFlowEdges) {
          if (childIds.has(e.target)) hasIncoming.add(e.target);
          if (childIds.has(e.source)) hasOutgoing.add(e.source);
        }
        const entryChildIds = childNodes
          .map((n) => n.id)
          .filter((id) => !hasIncoming.has(id));
        const terminalChildIds = childNodes
          .map((n) => n.id)
          .filter((id) => !hasOutgoing.has(id));

        // Reroute the parent graph's edges across the sub-flow's boundary:
        // each predecessor now targets every entry child; each successor
        // sources from every terminal child.
        const currentEdges = edgesRef.current;
        const predecessorEdges = currentEdges.filter(
          (e: Edge) => e.target === flowNodeId,
        );
        const successorEdges = currentEdges.filter(
          (e: Edge) => e.source === flowNodeId,
        );

        const stitchedPredecessors: Edge[] = [];
        for (const e of predecessorEdges) {
          for (const entryId of entryChildIds.length > 0
            ? entryChildIds
            : [flowNodeId]) {
            stitchedPredecessors.push({
              ...e,
              id: `${e.id}__to__${entryId}`,
              target: entryId,
            });
          }
        }
        const stitchedSuccessors: Edge[] = [];
        for (const e of successorEdges) {
          for (const terminalId of terminalChildIds.length > 0
            ? terminalChildIds
            : [flowNodeId]) {
            stitchedSuccessors.push({
              ...e,
              id: `${e.id}__from__${terminalId}`,
              source: terminalId,
            });
          }
        }

        // Lay the graph out again with the sub-flow expanded in place (only
        // the latest layout is applied)
        const run = ++subFlowLayoutRun.current;
        const currentNodes = nodesRef.current;
        layoutWithElk({
          nodes: [
            ...currentNodes.filter((n) => n.id !== flowNodeId),
            expandedContainerNode,
            ...childNodes,
          ],
          edges: [
            ...currentEdges.filter(
              (e) => e.source !== flowNodeId && e.target !== flowNodeId,
            ),
            ...subFlowEdges,
            ...stitchedPredecessors,
            ...stitchedSuccessors,
          ],
        }).then((expanded) => {
          if (run !== subFlowLayoutRun.current) return;
          animateLayout();
          setNodes(expanded.nodes);
          setEdges(expanded.edges);
          // Called straight after setNodes so React Flow fits once they're measured
          fitView({ duration: 400, padding: 0.2 });
        });

        return;
      }

      if (showsCard(node)) showNode();
    },
    [
      onNodeClick,
      getNodeDiagramUrl,
      showCard,
      showsCard,
      fitView,
      makeRoomForRenderedExpandedGroup,
      getNodes,
      getZoom,
      setCenter,
      setNodes,
      prepareEdges,
    ],
  );

  const toggleAnimateMessages = useCallback(() => {
    setAnimateMessages((prev) => {
      const next = !prev;
      localStorage.setItem(ANIMATE_MESSAGES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // Handle fit to view
  const handleFitView = useCallback(() => {
    fitView({ ...DIAGRAM_FIT_VIEW_OPTIONS, duration: 400 });
  }, [fitView]);

  // animate messages, between views (see shouldAnimateMessages)
  useEffect(() => {
    setAnimateMessages(
      shouldAnimateMessages({
        disabled: disableMessageAnimation,
        animated,
        nodeCount: initialNodes.length,
      }),
    );
  }, [animated, disableMessageAnimation, initialNodes.length]);

  // Toggled (the edges start as it was decided)
  const animatedEdgesFor = useRef(animateMessages);
  useEffect(() => {
    if (animatedEdgesFor.current === animateMessages) return;
    animatedEdgesFor.current = animateMessages;
    setEdges((eds) => applyMessageAnimation(eds, animateMessages));
  }, [animateMessages]);

  useEffect(() => {
    // The switch animation fits the view after switching graphs
    if (transitionFrom) return;
    setTimeout(() => {
      fitView({ maxZoom: 1, duration: 800 });
    }, 150);
  }, []);

  // Leaving the Mermaid view mounts the diagram again. It may be at another
  // level now, reached without the animation that fits it (see
  // disableAnimation), so fit it once its nodes are measured
  const wasMermaidView = useRef(isMermaidView);
  useEffect(() => {
    if (wasMermaidView.current && !isMermaidView) {
      fitView(INITIAL_FIT_VIEW_OPTIONS);
    }
    wasMermaidView.current = isMermaidView;
  }, [isMermaidView, fitView]);

  // Generate mermaid code lazily (only when needed for copy)
  const generateMermaidCode = useCallback(() => {
    try {
      return convertToMermaid(nodesRef.current, edgesRef.current, {
        includeStyles: true,
        direction: "LR",
      });
    } catch (error) {
      console.error("Error generating mermaid code:", error);
      return "";
    }
  }, []);

  // Handle scroll wheel events to forward to page when no modifier keys are pressed
  // Only when zoomOnScroll is disabled
  // This is a fix for when we embed node graphs into pages, and users are scrolling the documentation pages
  // We dont want REACT FLOW to swallow the scroll events, so we forward them to the parent page
  useEffect(() => {
    // Skip scroll handling if zoomOnScroll is enabled
    if (zoomOnScroll) return;

    // Cache the scrollable container on mount (expensive operation done once)
    const findScrollableContainer = (): HTMLElement | null => {
      // Try specific known selectors first (fast)
      const selectors = [
        ".docs-layout .overflow-y-auto",
        ".overflow-y-auto",
        '[style*="overflow-y:auto"]',
        '[style*="overflow-y: auto"]',
      ];

      for (const selector of selectors) {
        const element = document.querySelector(selector) as HTMLElement;
        if (element) return element;
      }

      return null;
    };

    // Find and cache the scrollable container once
    if (!scrollableContainerRef.current) {
      scrollableContainerRef.current = findScrollableContainer();
    }

    const handleWheel = (event: WheelEvent) => {
      // A node's card scrolls itself (its list of connections)
      if ((event.target as Element | null)?.closest?.(".ec-doc-card")) return;
      // Only forward scroll if no modifier keys are pressed
      if (!event.ctrlKey && !event.shiftKey && !event.metaKey) {
        event.preventDefault();

        const scrollableContainer = scrollableContainerRef.current;

        if (scrollableContainer) {
          scrollableContainer.scrollBy({
            top: event.deltaY,
            left: event.deltaX,
            behavior: "instant",
          });
        } else {
          // Fallback to window scroll
          window.scrollBy({
            top: event.deltaY,
            left: event.deltaX,
            behavior: "instant",
          });
        }
      }
    };

    const wrapper = reactFlowWrapperRef.current;
    if (wrapper) {
      wrapper.addEventListener("wheel", handleWheel, { passive: false });
      return () => {
        wrapper.removeEventListener("wheel", handleWheel);
      };
    }
  }, [zoomOnScroll]);

  const handlePaneClick = useCallback(() => {
    searchRef.current?.hideSuggestions();
    resetNodesAndEdges();
  }, [resetNodesAndEdges]);

  const handleNodeSelect = useCallback(
    (node: Node) => {
      handleNodeClick(null, node);
    },
    [handleNodeClick],
  );

  const handleSearchClear = useCallback(() => {
    resetNodesAndEdges();
    fitView({ maxZoom: 1, duration: 800 });
  }, [resetNodesAndEdges, fitView]);

  const downloadImage = useCallback((dataUrl: string, filename?: string) => {
    const a = document.createElement("a");
    a.setAttribute("download", `${filename || "eventcatalog"}.png`);
    a.setAttribute("href", dataUrl);
    a.click();
  }, []);

  const openChat = useCallback(() => {
    window.dispatchEvent(new CustomEvent("eventcatalog:open-chat"));
  }, []);

  // With messages hidden (L2) on a diagram that has more at L3, the nodes on show aren't the whole diagram. A saved
  // layout must place every node to be used (applyLayoutToNodes), so saving here would write a file that's never
  // applied. Diagrams with nothing more at L3 show every node at L2, so they can still be saved.
  const showsPartialGraph = hideMessages && hasLevel3Detail && !isOverview;

  // Layout persistence handlers (dev mode only)
  const handleSaveLayout = useCallback(async (): Promise<boolean> => {
    if (!resourceKey || !onSaveLayout) return false;
    // Grouping is only a way of looking at the graph: grouped, nodes are
    // placed inside their groups, which a saved layout can't show
    if (swimlanesRef.current) return false;
    if (showsPartialGraph) return false;

    const positions: Record<string, { x: number; y: number }> = {};
    nodesRef.current.forEach((node) => {
      if (isSwimlaneNode(node)) return;
      positions[node.id] = {
        x: node.position.x,
        y: node.position.y,
      };
    });

    return await onSaveLayout(resourceKey, positions);
  }, [resourceKey, onSaveLayout, showsPartialGraph]);

  // What the diagram shows, for Studio to start a canvas from: the full graph (Studio shows the other levels itself),
  // the levels as the diagram draws them, and the level shown, for it to open at. Taken when Studio asks for it
  // (once the canvas is named), not as the menu item is chosen.
  const getStudioSnapshot =
    useCallback(async (): Promise<VisualiserSnapshot> => {
      const { detail, overview, hiddenMessages } = studioGraphs!;
      const level = (levels.findIndex((entry) => entry.active) + 1 || 3) as
        | 1
        | 2
        | 3;
      // The level shown, as on screen (with anything moved); the others as laid out
      const shown: LevelGraph = {
        nodes: getNodes().filter((node) => !node.hidden),
        edges: getEdges().filter((edge) => !edge.hidden),
      };
      const detailNodes = new Map(detail.nodes.map((node) => [node.id, node]));
      const graph =
        level === 3
          ? toSnapshot(shown.nodes, shown.edges, (node) => {
              const internal = getInternalNode(node.id);
              return {
                position: internal?.internals.positionAbsolute ?? node.position,
                width: internal?.measured.width ?? node.width ?? 0,
                height: internal?.measured.height ?? node.height ?? 0,
              };
            })
          : toSnapshot(detail.nodes, detail.edges, (node) => {
              const position = { ...node.position };
              for (
                let parent = node.parentId && detailNodes.get(node.parentId);
                parent;
                parent = parent.parentId && detailNodes.get(parent.parentId)
              ) {
                position.x += parent.position.x;
                position.y += parent.position.y;
              }
              return { position, ...laidOutSize(node) };
            });
      // A level not shown, with its edges as they're drawn (shown ones already are)
      const asDrawn = ({ nodes, edges }: LevelGraph): LevelGraph => ({
        nodes,
        edges: prepareEdges(edges),
      });
      // Level 2 as the diagram lays it out: the one it was given, or the full graph without its messages,
      // channels and agents' tools (the full graph itself when it has none)
      const levelTwo = async (): Promise<LevelGraph> => {
        if (level === 2) return shown;
        if (hiddenMessages) return asDrawn(hiddenMessages);
        const full = level === 3 ? shown : detail;
        if (!full.nodes.some(isLevel3Detail)) return asDrawn(full);
        return asDrawn(
          await layoutWithElk(hideMessageNodes(full.nodes, full.edges)),
        );
      };
      return {
        title,
        level,
        ...graph,
        levels: {
          // Level 1 as shown, or the overview the diagram has (a context diagram is only level 1)
          ...((level === 1 || overview) && {
            1: level === 1 ? shown : asDrawn(overview!),
          }),
          2: await levelTwo(),
        },
        unavailableLevels: {
          ...(levels[0]?.disabledReason && { 1: levels[0].disabledReason }),
          ...(levels[1]?.disabledReason && { 2: levels[1].disabledReason }),
        },
      };
    }, [
      title,
      levels,
      studioGraphs,
      prepareEdges,
      getNodes,
      getEdges,
      getInternalNode,
    ]);
  const handleOpenInStudio = useCallback(() => {
    if (onOpenInStudio && studioGraphs)
      onOpenInStudio({ title, getSnapshot: getStudioSnapshot });
  }, [onOpenInStudio, studioGraphs, title, getStudioSnapshot]);

  const handleResetLayout = useCallback(async (): Promise<boolean> => {
    if (!resourceKey || !onResetLayout) return false;
    return await onResetLayout(resourceKey);
  }, [resourceKey, onResetLayout]);

  // Quick save handler for the change detection UI
  const handleQuickSaveLayout = useCallback(async () => {
    setIsSavingLayout(true);
    const success = await handleSaveLayout();
    setIsSavingLayout(false);
    if (success) {
      // Update initial positions to current positions after save
      const positions: Record<string, { x: number; y: number }> = {};
      nodesRef.current.forEach((node) => {
        positions[node.id] = { x: node.position.x, y: node.position.y };
      });
      initialPositionsRef.current = positions;
      setHasLayoutChanges(false);
    }
  }, [handleSaveLayout]);

  const handleCopyArchitectureCode = useCallback(async () => {
    const code = generateMermaidCode();
    await copyToClipboard(code);
  }, [generateMermaidCode]);

  const handleCopyShareUrl = useCallback(async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    await copyToClipboard(url);
    setShareUrlCopySuccess(true);
    setTimeout(() => setShareUrlCopySuccess(false), 2000);
  }, []);

  const toggleFullScreen = useCallback(() => {
    if (!document.fullscreenElement) {
      reactFlowWrapperRef.current?.requestFullscreen().catch((err) => {
        console.error(
          `Error attempting to enable full-screen mode: ${err.message} (${err.name})`,
        );
      });
    } else {
      document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      _setIsFullscreen(!!document.fullscreenElement);
      setTimeout(() => {
        fitView({ duration: 800 });
      }, 100);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [fitView]);

  const handleExportVisual = useCallback(() => {
    // nodeLookup resolves child node positions (relative to their parent
    // group) to absolute coordinates — without it grouped graphs get cropped
    const nodesBounds = getNodesBounds(getNodes(), {
      nodeLookup: storeApi.getState().nodeLookup,
    });
    const { width, height, viewport } = getExportImageDimensions(nodesBounds);

    // Hide controls during export
    const controls = document.querySelector(
      ".react-flow__controls",
    ) as HTMLElement;
    if (controls) controls.style.display = "none";

    const viewportElement = document.querySelector(
      ".react-flow__viewport",
    ) as HTMLElement;
    const removeExportStyles = injectExportStyles(viewportElement);

    toPng(viewportElement, {
      backgroundColor: "#f1f1f1",
      width,
      height,
      pixelRatio: EXPORT_PIXEL_RATIO,
      style: {
        width: `${width}px`,
        height: `${height}px`,
        transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
      },
    })
      .then((dataUrl: string) => addExportBranding(dataUrl, EXPORT_PIXEL_RATIO))
      .then((dataUrl: string) => {
        downloadImage(dataUrl, title);
      })
      .finally(() => {
        removeExportStyles();
        if (controls) controls.style.display = "block";
      });
  }, [getNodes, storeApi, downloadImage, title]);

  // In the Mermaid view, the image is of the Mermaid diagram, at its own size
  // (not zoomed or panned) on the diagram's background
  const handleExportMermaidImage = useCallback(() => {
    const svg = reactFlowWrapperRef.current?.querySelector<SVGSVGElement>(
      'svg[id^="mermaid-view"]',
    );
    if (!svg) return;
    const background = getComputedStyle(
      reactFlowWrapperRef.current!,
    ).backgroundColor;
    toPng(svg as unknown as HTMLElement, {
      backgroundColor: background,
      pixelRatio: EXPORT_PIXEL_RATIO,
    })
      // Cropped to the diagram, so with the same space around it as the diagram's image
      .then((dataUrl: string) =>
        addExportBranding(dataUrl, EXPORT_PIXEL_RATIO, {
          padding: EXPORT_PADDING,
          background,
        }),
      )
      .then((dataUrl: string) => downloadImage(dataUrl, title));
  }, [downloadImage, title]);

  const handleExportMermaidFile = useCallback(() => {
    const code = generateMermaidCode();
    if (!code) return;
    const url = URL.createObjectURL(
      new Blob([code], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.setAttribute("download", `${title || "eventcatalog"}.mmd`);
    a.setAttribute("href", url);
    a.click();
    URL.revokeObjectURL(url);
  }, [generateMermaidCode, title]);

  // Legend only depends on node types and groups, not positions.
  // Use a ref to avoid recomputing the key string on every drag tick.
  const legendKeyRef = useRef("");
  const computedLegendKey = nodes
    .map((n: Node<any>) => `${n.id}:${n.type}:${n.data.group?.id || ""}`)
    .join(",");
  if (computedLegendKey !== legendKeyRef.current) {
    legendKeyRef.current = computedLegendKey;
  }
  const legendKey = legendKeyRef.current;

  const graphLegend = useMemo(() => getLegend(nodes), [legendKey]);
  // Hidden entries stay listed (their nodes are no longer in the graph), in the
  // order entries were first listed
  // Starting with the whole graph's, for entries already hidden
  const legendEntries = useRef<Record<string, LegendEntry> | null>(null);
  const legend = useMemo(() => {
    legendEntries.current ??= getLegend(initialNodes);
    Object.assign(legendEntries.current, graphLegend);
    return Object.fromEntries(
      Object.entries(legendEntries.current).filter(
        ([key]) => key in graphLegend || hiddenLegendKeys.includes(key),
      ),
    );
  }, [graphLegend, hiddenLegendKeys]);
  legendRef.current = legend;

  // Stable key derived from node IDs — only changes when nodes are added/removed,
  // not when positions change during drag. Used by search, legend, and notes.
  const nodeIdsKeyRef = useRef("");
  const computedNodeIdsKey = nodes.map((n) => n.id).join(",");
  if (computedNodeIdsKey !== nodeIdsKeyRef.current) {
    nodeIdsKeyRef.current = computedNodeIdsKey;
  }
  const nodeIdsKey = nodeIdsKeyRef.current;
  // A card for a node that's gone (another level, a group collapsed) goes too
  useEffect(() => {
    if (card && !nodesRef.current.some((n) => n.id === card.node.id))
      setCard(null);
  }, [nodeIdsKey, card]);

  const searchNodes = useMemo(
    () => nodes.filter((node) => !isSwimlaneNode(node)),
    [nodeIdsKey],
  );

  // Notes an author pinned to some of a flow's steps, drawn as boxes around
  // them. They only change when nodes are added or removed (a sub-flow expanded).
  const flowAnnotationGroups = useMemo(
    () => getFlowAnnotationGroups(nodes),
    [nodeIdsKey],
  );

  // Collect notes across all nodes for the dropdown menu item.
  // Notes don't change during drag — use nodeIdsKey for stability.
  const allNoteGroups = useMemo(() => {
    const groups: {
      nodeId: string;
      name: string;
      notes: any[];
      nodeType: string;
    }[] = [];
    for (const node of nodes) {
      const result = getNotesFromNode(node);
      if (result) {
        groups.push({
          nodeId: node.id,
          name: result.name,
          notes: result.notes,
          nodeType: result.nodeType,
        });
      }
    }
    return groups;
  }, [nodeIdsKey]);

  const totalNotesCount = useMemo(
    () => allNoteGroups.reduce((sum, g) => sum + g.notes.length, 0),
    [allNoteGroups],
  );

  // The steps walked so far in the flow walkthrough, numbered on the canvas
  const [walkthroughTrail, setWalkthroughTrail] = useState<string[]>([]);
  // The same, for handlers that run after the graph changes (e.g. regrouping)
  const walkthroughTrailRef = useRef<string[]>([]);
  // A walkthrough step: the way taken to it stays lit (numbered, its edges
  // solid), the ways on from it are lit and moving, and the rest fades back.
  // The view fits the step and the steps it can go on to.
  const handleStepChange = useCallback(
    (
      nodeId: string | null,
      shouldZoomOut?: boolean,
      trail: string[] = nodeId ? [nodeId] : [],
    ) => {
      if (nodeId === null) {
        resetNodesAndEdges();
        setWalkthroughTrail([]);
        walkthroughTrailRef.current = [];
        _setActiveStepIndex(null);
        if (shouldZoomOut) {
          setTimeout(() => {
            fitView({ duration: 800, padding: 0.1 });
          }, 100);
        }
        return;
      }

      // Read through refs, so the handler stays the same while nodes move
      const nodes = nodesRef.current;
      const edges = edgesRef.current;
      const activeNode = nodes.find((node: Node) => node.id === nodeId);
      if (!activeNode) return;

      const walked = new Set(trail);
      const walkedEdges = new Set<string>();
      trail.slice(1).forEach((target, index) => {
        const source = trail[index];
        edges.forEach((edge: Edge) => {
          if (edge.source === source && edge.target === target)
            walkedEdges.add(edge.id);
        });
      });
      const nextEdges = edges.filter((edge: Edge) => edge.source === nodeId);
      const nextNodeIds = new Set(nextEdges.map((edge) => edge.target));

      const opacityOf = (node: Node) =>
        walked.has(node.id) || isSwimlaneNode(node)
          ? 1
          : nextNodeIds.has(node.id)
            ? 0.75
            : 0.15;
      setNodes(
        nodes.map((node: Node) => ({
          ...node,
          className: withWalkthroughCurrent(node, node.id === nodeId),
          style: { ...node.style, opacity: opacityOf(node) },
        })),
      );
      setEdges(
        edges.map((edge: Edge) => {
          const isNext = edge.source === nodeId;
          const lit = isNext || walkedEdges.has(edge.id);
          return {
            ...edge,
            data: { ...edge.data, opacity: lit ? 1 : 0.15, animated: isNext },
            style: {
              ...edge.style,
              opacity: lit ? 1 : 0.15,
              strokeWidth: lit ? 3 : 2,
            },
            labelStyle: { ...edge.labelStyle, opacity: lit ? 1 : 0.15 },
            animated: isNext,
          };
        }),
      );
      setWalkthroughTrail(trail);
      walkthroughTrailRef.current = trail;

      // The step and where it can go next, not zoomed in so far the flow is
      // lost, in the canvas above the walkthrough card
      const canvas = reactFlowWrapperRef.current?.getBoundingClientRect();
      if (!canvas) return;
      const bounds = getNodesBounds([nodeId, ...nextNodeIds], {
        nodeLookup: storeApi.getState().nodeLookup,
      });
      const cardSpace = Math.min(WALKTHROUGH_CARD_SPACE, canvas.height * 0.35);
      setViewport(
        getViewportForBounds(
          bounds,
          canvas.width,
          canvas.height - cardSpace,
          0.1,
          0.9,
          0.15,
        ),
        { duration: 700 },
      );
    },
    [setNodes, setEdges, resetNodesAndEdges, setViewport, storeApi],
  );

  // Swimlanes: a flow's steps grouped into lanes by domain, system or team.
  // The graph without lanes is kept to lay out again from, and to go back to.
  // Entity maps can be grouped the same way, by what owns each entity
  const isEntityGraph = useMemo(
    () => initialNodes.some((node: Node) => node.type === "entities"),
    [initialNodes],
  );
  const swimlaneOptions = useMemo(
    () =>
      isFlowGraph || isEntityGraph
        ? FLOW_GROUP_BYS.filter((groupBy) =>
            hasSwimlanes(initialNodes, groupBy),
          )
        : [],
    [isFlowGraph, isEntityGraph, initialNodes],
  );
  const swimlaneCounts = useMemo(
    () =>
      Object.fromEntries(
        swimlaneOptions.map((groupBy) => [
          groupBy,
          countGroups(initialNodes, groupBy),
        ]),
      ),
    [swimlaneOptions, initialNodes],
  );
  // Each time the graph is shown grouped another way (see below)
  const [groupingShown, setGroupingShown] = useState(0);
  // Grouping into boxes is laid out (async), so only the latest is shown
  const groupingRun = useRef(0);
  const handleSwimlanesChange = useCallback(
    (
      requested: FlowGroupBy | null,
      style: FlowGroupStyle = swimlaneStyleRef.current,
    ) => {
      // Lanes don't nest, so domains with their systems become domains
      const groupBy =
        style === "lanes" && requested === "domain-system"
          ? "domain"
          : requested;
      if (
        groupBy === swimlanesRef.current &&
        style === swimlaneStyleRef.current
      )
        return;
      const unlaned = unlanedGraphRef.current ?? {
        nodes: nodesRef.current,
        edges: edgesRef.current,
      };
      unlanedGraphRef.current = groupBy ? unlaned : null;
      swimlanesRef.current = groupBy;
      swimlaneStyleRef.current = style;
      setSwimlanes(groupBy);
      setSwimlaneStyle(style);

      const run = ++groupingRun.current;
      const show = (next: { nodes: Node[]; edges: Edge[] }) => {
        if (run !== groupingRun.current) return;
        animateLayout();
        setNodes(next.nodes);
        setEdges(next.edges);
        // Once shown, the walkthrough picks up where it was (see below)
        setGroupingShown((count) => count + 1);
      };
      if (!groupBy) show(unlaned);
      else if (style === "lanes" && groupBy !== "domain-system")
        show(layoutSwimlanes(unlaned, groupBy, { sizeOf: renderedSizeOf }));
      else
        groupIntoBoxes(unlaned, groupBy, { sizeOf: renderedSizeOf }).then(show);

      setGroupInUrl(groupBy, style, { startsGrouped: !!initialSwimlanes });
    },
    [animateLayout, setNodes, setEdges, renderedSizeOf, initialSwimlanes],
  );
  // Each time the graph is shown grouped another way: a walkthrough carries
  // on from the step it was on (lit, numbered and in view in the new layout),
  // otherwise the whole graph is shown, without any walkthrough styling the
  // graph had when it was last shown this way. Only when the graph has been
  // grouped another way.
  useEffect(() => {
    if (groupingShown === 0) return;
    const trail = walkthroughTrailRef.current;
    if (trail.length > 0) {
      handleStepChange(trail[trail.length - 1], false, trail);
    } else {
      resetNodesAndEdges();
      fitView({ duration: 400, padding: 0.1 });
    }
  }, [groupingShown]);

  // Start grouped when the URL (or the page) asks for it, once the nodes
  // have rendered (so groups fit them)
  const nodesInitialized = useNodesInitialized();
  const groupedOnLoad = useRef(false);
  useEffect(() => {
    if (!nodesInitialized || groupedOnLoad.current) return;
    groupedOnLoad.current = true;
    // The URL's grouping wins over the page's, including grouping by nothing
    // ("none" isn't a way of grouping, so nothing is grouped)
    const fromUrl = readGroupFromUrl();
    const groupBy = fromUrl.groupBy ?? initialSwimlanes;
    const style = fromUrl.style ?? "boxes";
    if (
      isFlowGroupBy(groupBy) &&
      hasSwimlanes(initialNodes, groupBy) &&
      isFlowGroupStyle(style)
    ) {
      handleSwimlanesChange(groupBy, style);
    }
    // Only when the graph is first shown
  }, [nodesInitialized]);
  const isCompactMenuButton = !title;
  const menuButtonClassName = isCompactMenuButton
    ? DIAGRAM_MENU_BUTTON_COMPACT
    : DIAGRAM_MENU_BUTTON;
  const menuIconClassName = isCompactMenuButton
    ? DIAGRAM_MENU_BUTTON_ICON_COMPACT
    : DIAGRAM_MENU_BUTTON_ICON;

  // The title, menu and search over the diagram, and over its Mermaid view
  const diagramHeader = (
    <>
      <div className="flex space-x-2 justify-between items-center pointer-events-auto">
        <div className="flex space-x-2 ml-4">
          {/* Settings Dropdown Menu */}
          {showMenu && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className={menuButtonClassName} aria-label="Open menu">
                  {title && <span className={DIAGRAM_MENU_TITLE}>{title}</span>}
                  <MoreVertical className={menuIconClassName} />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal container={reactFlowWrapperRef.current}>
                <DropdownMenu.Content
                  className={DIAGRAM_MENU}
                  sideOffset={0}
                  align="end"
                  alignOffset={-180}
                >
                  <DropdownMenu.Arrow className="fill-[rgb(var(--ec-page-bg))] stroke-[rgb(var(--ec-page-border))] stroke-1" />
                  <VisualizerDropdownContent
                    isMermaidView={isMermaidView}
                    setIsMermaidView={setIsMermaidView}
                    animateMessages={animateMessages}
                    toggleAnimateMessages={toggleAnimateMessages}
                    hideAnimateMessages={disableMessageAnimation}
                    hideChannels={hideChannels}
                    toggleChannelsVisibility={toggleChannelsVisibility}
                    hasChannels={hasChannels}
                    hideMessages={hideMessages}
                    toggleMessagesVisibility={toggleMessagesVisibility}
                    hasMessages={hasMessages}
                    showMinimap={showMinimap}
                    setShowMinimap={setShowMinimap}
                    handleFitView={handleFitView}
                    searchRef={searchRef}
                    isChatEnabled={isChatEnabled}
                    openChat={openChat}
                    handleCopyArchitectureCode={handleCopyArchitectureCode}
                    onOpenExport={openExportModal}
                    setIsShareModalOpen={setIsShareModalOpen}
                    toggleFullScreen={toggleFullScreen}
                    isDevMode={isDevMode}
                    onSaveLayout={
                      swimlanes || showsPartialGraph
                        ? undefined
                        : handleSaveLayout
                    }
                    onResetLayout={handleResetLayout}
                    notesCount={totalNotesCount}
                    onOpenNotes={openNotesModal}
                    onOpenInStudio={
                      onOpenInStudio ? handleOpenInStudio : undefined
                    }
                  />
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
        {mode === "full" && showSearch && (
          <div className="flex justify-end items-center gap-2">
            {!isMermaidView && (
              <div className={compactSearch ? "w-60" : "w-96"}>
                <VisualiserSearch
                  ref={searchRef}
                  nodes={searchNodes}
                  onNodeSelect={handleNodeSelect}
                  onClear={handleSearchClear}
                />
              </div>
            )}
          </div>
        )}
      </div>
      {links.length > 0 && (
        <div className="flex justify-end mt-3">
          <div className="relative flex items-center -mt-1">
            <span className="absolute left-2 pointer-events-none flex items-center h-full">
              <HistoryIcon className="h-4 w-4 text-[rgb(var(--ec-page-text-muted))]" />
            </span>
            <select
              value={
                links.find((link) => window.location.href.includes(link.url))
                  ?.url || links[0].url
              }
              onChange={(e) => {
                // Goes to one of the links given, never to whatever the option's value was changed to
                const link = links.find(
                  (link) => link.url === e.target.value,
                )?.url;
                if (!link) return;
                // Another version opens in the Mermaid view too, when the URL keeps it
                const url =
                  isMermaidView && isMermaidInUrl()
                    ? withMermaidInUrl(link)
                    : link;
                if (onNavigate) {
                  onNavigate(url);
                } else {
                  window.location.href = url;
                }
              }}
              className="appearance-none pl-7 pr-6 py-0 text-[14px] bg-[rgb(var(--ec-card-bg))] text-[rgb(var(--ec-page-text))] rounded-md border border-[rgb(var(--ec-page-border))] hover:bg-[rgb(var(--ec-page-border)/0.5)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[rgb(var(--ec-accent))]"
              style={{ minWidth: 120, height: "26px" }}
            >
              {links.map((link) => (
                <option key={link.url} value={link.url}>
                  {link.label}
                </option>
              ))}
            </select>
            <span className="absolute right-2 pointer-events-none">
              <svg
                className="w-4 h-4 text-[rgb(var(--ec-page-text-muted))]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </span>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div
      ref={reactFlowWrapperRef}
      onClick={handleCollapseGroup}
      className="relative w-full h-full bg-[rgb(var(--ec-page-bg))] flex flex-col eventcatalog-visualizer"
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <PortalContainerProvider value={reactFlowWrapperRef.current}>
        {isMermaidView ? (
          // The same title, menu and toolbar as the diagram, over the Mermaid
          // version of it, so the two look like one tool
          <div className="flex-1 overflow-hidden relative">
            <MermaidView
              nodes={nodes}
              edges={edges}
              maxTextSize={maxTextSize}
              levels={mode === "full" ? levels : []}
              zoomOnScroll={zoomOnScroll}
              onShowDiagram={
                mode === "full" ? () => setIsMermaidView(false) : undefined
              }
            />
            <Panel
              position="top-center"
              className="w-full pr-6 pointer-events-none"
              style={HEADER_PANEL_STYLE}
            >
              {diagramHeader}
            </Panel>
          </div>
        ) : (
          <ReactFlow
            nodeTypes={nodeTypes}
            proOptions={hideAttribution ? HIDE_ATTRIBUTION : undefined}
            edgeTypes={edgeTypes}
            minZoom={0.07}
            nodes={nodes}
            edges={edges}
            // After switching graphs, start where the last one was and let the
            // switch animation fit the view
            fitView={!transitionFrom}
            fitViewOptions={INITIAL_FIT_VIEW_OPTIONS}
            defaultViewport={transitionFrom?.viewport}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onEdgeMouseEnter={handleEdgeMouseEnter}
            onEdgeMouseLeave={handleEdgeMouseLeave}
            connectionLineType={ConnectionLineType.SmoothStep}
            nodeOrigin={NODE_ORIGIN}
            // Selected nodes aren't raised, as their edges would be raised with
            // them and drawn over other nodes
            elevateNodesOnSelect={false}
            onNodeClick={handleNodeClick}
            onNodeMouseEnter={handleNodeMouseEnter}
            onNodeMouseLeave={handleNodeMouseLeave}
            onPaneClick={handlePaneClick}
            onMoveStart={startInteraction}
            onMoveEnd={endInteraction}
            onNodeDragStart={startInteraction}
            onNodeDragStop={endInteraction}
            zoomOnScroll={zoomOnScroll}
            className={`relative${isLayingOut ? " ec-laying-out" : ""}${
              hasOtherDomains && highlightCrossDomain
                ? " ec-highlight-cross-domain"
                : ""
            }`}
          >
            <Panel
              position="top-center"
              className="w-full pr-6 pointer-events-none"
              style={HEADER_PANEL_STYLE}
            >
              {diagramHeader}
            </Panel>

            {includeBackground && <DiagramBackground />}
            {includeBackground && <Controls />}
            {mode === "full" && (
              <CanvasToolbar
                levels={levels}
                tools={canvasTools}
                onShowMermaid={showMermaidView}
                animateMessages={animateMessages}
                toggleAnimateMessages={toggleAnimateMessages}
                // Nothing to simulate without edges
                hideAnimateMessages={
                  disableMessageAnimation || edges.length === 0
                }
                showMinimap={showMinimap}
                setShowMinimap={setShowMinimap}
                handleFitView={handleFitView}
              />
            )}
            {showMinimap && <DiagramMiniMap />}
            {swimlaneOptions.length > 0 && (
              <Panel
                position="top-right"
                // Under the search box when it's shown
                style={
                  mode === "full" && showSearch
                    ? SWIMLANE_PICKER_PANEL_STYLE_UNDER_SEARCH
                    : undefined
                }
              >
                <SwimlanePicker
                  options={swimlaneOptions}
                  counts={swimlaneCounts}
                  value={swimlanes}
                  style={swimlaneStyle}
                  onChange={handleSwimlanesChange}
                  noun={isEntityGraph ? "entities" : "steps"}
                />
              </Panel>
            )}
            <FlowAnnotations
              groups={flowAnnotationGroups}
              onDragStart={startInteraction}
              onDragEnd={endInteraction}
            />
            {isFlowGraph && showFlowWalkthrough && (
              <WalkthroughBadges trail={walkthroughTrail} />
            )}
            {isFlowGraph && showFlowWalkthrough && (
              <Panel position="bottom-left">
                <StepWalkthrough
                  nodes={walkthroughNodes}
                  edges={walkthroughEdges}
                  isFlowVisualization={isFlowGraph}
                  onStepChange={handleStepChange}
                  mode={mode}
                />
              </Panel>
            )}
            {/* Dev Mode: Layout change indicator */}
            {/* Not at L2: a layout saved with messages hidden is never applied (see handleSaveLayout) */}
            {isDevMode &&
              hasLayoutChanges &&
              !swimlanes &&
              !showsPartialGraph && (
                <Panel
                  position="bottom-left"
                  style={
                    isFlowGraph && showFlowWalkthrough
                      ? LAYOUT_CHANGE_PANEL_STYLE_WITH_WALKTHROUGH
                      : LAYOUT_CHANGE_PANEL_STYLE_DEFAULT
                  }
                >
                  <div className="bg-[rgb(var(--ec-card-bg))] border border-[rgb(var(--ec-page-border))] rounded-lg shadow-md px-3 py-2 flex items-center gap-3">
                    <span className="text-xs text-[rgb(var(--ec-page-text-muted))]">
                      Layout changed
                    </span>
                    <button
                      onClick={handleQuickSaveLayout}
                      disabled={isSavingLayout}
                      className="text-xs font-medium text-white bg-[rgb(var(--ec-accent))] hover:bg-[rgb(var(--ec-accent-hover))] px-2 py-1 rounded transition-colors disabled:opacity-50"
                    >
                      {isSavingLayout ? "Saving..." : "Save"}
                    </button>
                  </div>
                </Panel>
              )}
            {includeKey && (
              <LegendPanel
                legend={legend}
                hiddenKeys={hiddenLegendKeys}
                showMinimap={showMinimap}
                onLegendClick={toggleLegendKey}
              />
            )}
          </ReactFlow>
        )}
        {card && (
          <NodeInfoCard
            key={card.node.id}
            {...card}
            onOpenDiagram={navigateTo}
            onOpenNode={openNeighbour}
            containerRef={reactFlowWrapperRef}
            onClose={closeCard}
          />
        )}
        <AllNotesModal
          noteGroups={allNoteGroups}
          isOpen={isNotesModalOpen}
          onClose={() => setIsNotesModalOpen(false)}
          nodes={nodes}
        />

        {isExportModalOpen && (
          <ExportModal
            onClose={closeExportModal}
            onExportImage={
              isMermaidView ? handleExportMermaidImage : handleExportVisual
            }
            onExportMermaid={handleExportMermaidFile}
          />
        )}

        {/* Share Link Modal */}
        {isShareModalOpen && (
          <>
            <div
              className="absolute inset-0 bg-black/20 z-40"
              onClick={() => setIsShareModalOpen(false)}
              style={{ animation: "fadeIn 150ms ease-out" }}
            />
            <div
              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-[rgb(var(--ec-page-bg))] rounded-lg shadow-xl z-50 w-[calc(100%-2rem)] max-w-md p-6 border border-[rgb(var(--ec-page-border))]"
              style={{ animation: "slideInCenter 250ms ease-out" }}
            >
              <style>{`
              @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
              @keyframes slideInCenter {
                from { opacity: 0; transform: translateY(8px); }
                to { opacity: 1; transform: none; }
              }
            `}</style>

              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-[rgb(var(--ec-page-text))]">
                  Share Link
                </h3>
                <button
                  onClick={() => setIsShareModalOpen(false)}
                  className="text-[rgb(var(--ec-page-text-muted))] hover:text-[rgb(var(--ec-page-text))] transition-colors"
                  aria-label="Close modal"
                >
                  <ExternalLink className="w-5 h-5 rotate-180" />
                </button>
              </div>

              <p className="text-sm text-[rgb(var(--ec-page-text-muted))] mb-4">
                Share this link with your team to let them view this
                visualization.
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={
                    typeof window !== "undefined" ? window.location.href : ""
                  }
                  className="flex-1 px-3 py-2.5 bg-[rgb(var(--ec-input-bg))] border border-[rgb(var(--ec-input-border))] rounded-md text-[rgb(var(--ec-input-text))] text-sm focus:outline-none focus:ring-2 focus:ring-[rgb(var(--ec-accent))]"
                />
                <button
                  onClick={handleCopyShareUrl}
                  className={`px-4 py-2.5 rounded-md font-medium transition-all duration-200 flex items-center gap-2 ${
                    shareUrlCopySuccess
                      ? "bg-green-500 text-white"
                      : "bg-[rgb(var(--ec-accent))] text-white hover:opacity-90"
                  }`}
                  aria-label={shareUrlCopySuccess ? "Copied!" : "Copy link"}
                >
                  {shareUrlCopySuccess ? (
                    <CheckIcon className="w-4 h-4" />
                  ) : (
                    <ClipboardIcon className="w-4 h-4" />
                  )}
                  <span>{shareUrlCopySuccess ? "Copied!" : "Copy"}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </PortalContainerProvider>
    </div>
  );
};

interface NodeGraphProps {
  id: string;
  /**
   * Keeps the Mermaid view in the page's URL (`?render=mermaid`), so links open
   * in it. Only for the visualiser's own pages: not diagrams embedded in docs
   * or other apps, which can share a page (or an iframe) with others.
   */
  syncRenderModeWithUrl?: boolean;
  /**
   * The level of detail to open at (1, 2 or 3), rather than the URL's or the
   * saved one, e.g. the level an MCP client asked for
   */
  initialLevel?: 1 | 2 | 3;
  title?: string;
  href?: string;
  hrefLabel?: string;
  nodes?: Node[];
  edges?: Edge[];
  graph?: DslGraph;
  linkTo?: "docs" | "visualiser";
  includeKey?: boolean;
  footerLabel?: string;
  /** @deprecated Does nothing: nodes open their diagram when `getNodeDiagramUrl` gives one */
  linksToVisualiser?: boolean;
  links?: { label: string; url: string }[];
  mode?: "full" | "simple";
  portalId?: string;
  /**
   * Start with the minimap as the person last left it on another diagram, and remember their choice. Defaults to
   * true. Turn it off for diagrams embedded in a page (e.g. docs), whose minimap starts hidden and is shown only
   * while they're there.
   */
  rememberMinimap?: boolean;
  showFlowWalkthrough?: boolean;
  showSearch?: boolean;
  /** Show the settings menu (top left). Defaults to true. */
  showMenu?: boolean;
  /** Use a narrower search box, for small spaces. */
  compactSearch?: boolean;
  /** Hide the React Flow attribution (bottom right). */
  hideAttribution?: boolean;
  zoomOnScroll?: boolean;
  designId?: string;
  isChatEnabled?: boolean;
  maxTextSize?: number;
  isDevMode?: boolean;
  resourceKey?: string;
  /** Controls whether message flow animation is enabled. When set, overrides URL params and localStorage. */
  animated?: boolean;
  /**
   * When true, message-flow animation is unsupported for this graph: it is forced
   * off (ignoring the `animated` prop, URL params and localStorage) and the
   * "Simulate Messages" toggle is hidden. Used by graphs that aren't message
   * flows, e.g. the System Diagram.
   */
  disableMessageAnimation?: boolean;
  /**
   * A simpler graph shown as level 1 in the toolbar (e.g. a system's context
   * diagram), before this graph's detail levels.
   */
  overviewGraph?: {
    nodes: Node[];
    edges: Edge[];
    /** Describes the level, e.g. "system context" */
    label: string;
    resourceKey?: string;
  };
  /**
   * This graph laid out with its messages and channels hidden (level 2). Used
   * instead of hiding them and laying the graph out again in the browser.
   */
  hiddenMessagesGraph?: { nodes: Node[]; edges: Edge[] };
  /** The kind of diagram (e.g. "services"), so the level is remembered for each kind */
  preferenceScope?: string;
  /** Group a flow's steps to start with (the `group` URL parameter wins) */
  swimlanes?: FlowGroupBy;
  /** When set, the graph will zoom to this node id. */
  focusNodeId?: string;
  /** Optional token to force repeated focus for the same node id. */
  focusRequestId?: number;
  /** Optional token to trigger fit-to-screen behavior. */
  fitRequestId?: number;

  // Callback API for framework integration
  onNodeClick?: (node: Node) => void;
  onBuildUrl?: (path: string) => string;
  onNavigate?: (url: string) => void;
  getNodeDiagramUrl?: (node: Node) => string | undefined;
  onSaveLayout?: (
    resourceKey: string,
    positions: Record<string, { x: number; y: number }>,
  ) => Promise<boolean>;
  onResetLayout?: (resourceKey: string) => Promise<boolean>;
  /** Starts a Studio canvas from what the diagram shows (the menu has "Open in Studio" when set) */
  onOpenInStudio?: (request: OpenInStudioRequest) => void;
}

const NodeGraph = ({
  id,
  nodes: nodesProp,
  edges: edgesProp,
  graph,
  title: titleProp,
  href,
  linkTo = "docs",
  hrefLabel = "Open in visualizer",
  includeKey: includeKeyProp,
  footerLabel,
  links = [],
  syncRenderModeWithUrl = false,
  initialLevel,
  mode = "full",
  portalId,
  rememberMinimap,
  showFlowWalkthrough = true,
  showSearch: showSearchProp,
  showMenu,
  compactSearch,
  hideAttribution,
  zoomOnScroll = false,
  designId,
  isChatEnabled = false,
  maxTextSize,
  isDevMode = false,
  resourceKey,
  animated: animatedProp,
  disableMessageAnimation,
  overviewGraph,
  hiddenMessagesGraph,
  preferenceScope,
  swimlanes,
  focusNodeId,
  focusRequestId,
  fitRequestId,
  onNodeClick,
  onBuildUrl,
  onNavigate,
  getNodeDiagramUrl,
  onSaveLayout,
  onResetLayout,
  onOpenInStudio,
}: NodeGraphProps) => {
  // When a DslGraph is provided, lay it out here (rendered once laid out)
  const [graphLayout, setGraphLayout] = useState<{
    nodes: Node[];
    edges: Edge[];
  } | null>(null);
  useEffect(() => {
    if (!graph) return setGraphLayout(null);
    let current = true;
    layoutGraph(graph.nodes, graph.edges, {
      style: graph.options?.style,
    }).then((layout) => {
      if (current) setGraphLayout(layout);
    });
    return () => {
      current = false;
    };
  }, [graph]);
  const nodes = graphLayout?.nodes ?? nodesProp ?? NO_NODES;
  const edges = graphLayout?.edges ?? edgesProp ?? NO_EDGES;
  // The graphs shown at each level, for Studio
  const studioGraphs = useMemo(
    () => ({
      detail: { nodes, edges },
      overview: overviewGraph,
      hiddenMessages: hiddenMessagesGraph,
    }),
    [nodes, edges, overviewGraph, hiddenMessagesGraph],
  );

  // Derive props from graph.options when graph is provided
  const title = titleProp ?? graph?.title;
  const includeKey =
    includeKeyProp !== undefined
      ? includeKeyProp
      : graph?.options?.legend !== false;
  const showSearch =
    showSearchProp !== undefined
      ? showSearchProp
      : graph?.options?.search !== false;
  const animated = animatedProp ?? graph?.options?.animated;
  const [elem, setElem] = useState(null);
  const [showFooter, setShowFooter] = useState(true);
  const containerToRenderInto = portalId || `${id}-portal`;

  // Level 1 shows the overview graph when there is one. A diagram with one
  // opens at it, unless the URL asks for another level (`?level=2|3`).
  const [showOverview, setShowOverview] = useState(() => {
    if (!overviewGraph) return false;
    if (initialLevel) return initialLevel === 1;
    const level = new URLSearchParams(window.location.search).get("level");
    return level === null || level === "1";
  });
  // The graph being switched away from, for the next one to animate from
  const [transitionFrom, setTransitionFrom] = useState<GraphTransition>();
  const handleShowOverview = useCallback(
    (show: boolean, from: GraphTransition) => {
      setTransitionFrom(from);
      setShowOverview(show);
      if (show) setLevelInUrl(1);
    },
    [],
  );
  const overview = showOverview ? overviewGraph : undefined;
  // Legend entries hidden, kept when switching between the graphs
  const hiddenLegendKeys = useRef<string[]>([]);
  const handleHiddenLegendKeysChange = useCallback((keys: string[]) => {
    hiddenLegendKeys.current = keys;
  }, []);
  // The Mermaid view, kept when switching between the graphs. On the
  // visualiser's own pages it's in the URL too (`?render=mermaid`), so links
  // open in it, as they open at their level
  const isMermaidView = useRef<boolean | null>(null);
  if (isMermaidView.current === null) {
    isMermaidView.current = syncRenderModeWithUrl && isMermaidInUrl();
  }
  const handleMermaidViewChange = useCallback(
    (value: boolean) => {
      isMermaidView.current = value;
      if (syncRenderModeWithUrl) setMermaidInUrl(value);
    },
    [syncRenderModeWithUrl],
  );

  useEffect(() => {
    // @ts-ignore
    setElem(document.getElementById(containerToRenderInto));
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const embed = urlParams.get("embed");
    if (embed === "true") {
      setShowFooter(false);
    }
  }, []);

  if (!elem || (graph && !graphLayout)) return null;

  return (
    <div>
      {createPortal(
        // Remount when switching graphs so each starts from a clean state
        <ReactFlowProvider key={overview ? "overview" : "graph"}>
          <NodeGraphBuilder
            edges={overview?.edges ?? edges}
            nodes={overview?.nodes ?? nodes}
            title={title}
            linkTo={linkTo}
            includeKey={includeKey}
            links={links}
            mode={mode}
            showFlowWalkthrough={showFlowWalkthrough}
            rememberMinimap={rememberMinimap}
            showSearch={showSearch}
            showMenu={showMenu}
            compactSearch={compactSearch}
            hideAttribution={hideAttribution}
            zoomOnScroll={zoomOnScroll}
            designId={designId || id}
            isChatEnabled={isChatEnabled}
            maxTextSize={maxTextSize}
            isDevMode={isDevMode}
            resourceKey={overview ? overview.resourceKey : resourceKey}
            animated={animated}
            disableMessageAnimation={disableMessageAnimation || !!overview}
            overviewLabel={overviewGraph?.label}
            isOverview={!!overview}
            onShowOverview={handleShowOverview}
            transitionFrom={transitionFrom}
            hiddenMessagesGraph={overview ? undefined : hiddenMessagesGraph}
            initialHiddenLegendKeys={hiddenLegendKeys.current}
            preferenceScope={preferenceScope}
            swimlanes={overview ? undefined : swimlanes}
            onHiddenLegendKeysChange={handleHiddenLegendKeysChange}
            initialMermaidView={isMermaidView.current ?? false}
            initialLevel={initialLevel === 1 ? undefined : initialLevel}
            onMermaidViewChange={handleMermaidViewChange}
            focusNodeId={focusNodeId}
            focusRequestId={focusRequestId}
            fitRequestId={fitRequestId}
            onNodeClick={onNodeClick}
            onBuildUrl={onBuildUrl}
            onNavigate={onNavigate}
            getNodeDiagramUrl={getNodeDiagramUrl}
            onSaveLayout={onSaveLayout}
            onResetLayout={onResetLayout}
            onOpenInStudio={onOpenInStudio}
            studioGraphs={studioGraphs}
          />

          {showFooter && (
            <div className="flex justify-between" id="visualiser-footer">
              {footerLabel && (
                <div className="py-2 w-full text-left ">
                  <span className=" text-sm no-underline py-2 text-[rgb(var(--ec-page-text-muted))]">
                    {footerLabel}
                  </span>
                </div>
              )}

              {href && (
                <div className="py-2 w-full text-right flex justify-between">
                  {/* Studio link temporarily hidden */}
                  <span />
                  <a
                    className=" text-sm underline text-[rgb(var(--ec-page-text))] hover:text-[rgb(var(--ec-accent))]"
                    href={href}
                  >
                    {hrefLabel} &rarr;
                  </a>
                </div>
              )}
            </div>
          )}
        </ReactFlowProvider>,
        elem,
      )}
    </div>
  );
};

export type { NodeGraphProps };
export default NodeGraph;
